import { ImapFlow } from "imapflow";
import { getImapConfig, WATCHER_UPI_CONFIG } from "./watcher-config";
import { parseMimeEmail, type RawEmailInput } from "./axis-parser";
import { verifyRawEmailAuthentication } from "./email-auth";

export interface ImapHealthCheckResult {
  ok: boolean;
  message: string;
  host: string;
  port: number;
  username: string;
  mailboxSelected?: string;
  totalMessages?: number;
  uidNext?: number;
  uidValidity?: number;
  backlogEstimate?: number;
  error?: string;
}

export interface FetchBankAlertsOptions {
  limit?: number;
  chunkSize?: number;
  maxMessages?: number;
  lastUid?: number;
  expectedUidValidity?: number | bigint;
  timeLimitMs?: number;
}

export interface FetchBankAlertsResult {
  messages: RawEmailInput[];
  highestUid: number;
  uidValidity: number;
  mailboxName: string;
  hasMore?: boolean;
}

function createClient(username: string, password: string, host: string, port: number) {
  return new ImapFlow({
    host,
    port,
    secure: true,
    auth: { user: username, pass: password },
    logger: false,
    tls: { rejectUnauthorized: true },
    emitLogs: false,
  });
}

async function connectWithFallback(onClient: (client: ImapFlow) => Promise<void>) {
  const config = getImapConfig();
  if (!config.isConfigured) {
    throw new Error("iCloud IMAP credentials are not configured (ICLOUD_IMAP_APP_PASSWORD required)");
  }

  let client = createClient(config.username, config.password, config.host, config.port);
  try {
    await client.connect();
    try {
      await onClient(client);
    } finally {
      await client.logout().catch(() => {});
    }
    return;
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    if (/authentication|login|credential/i.test(errorMsg) && config.username.includes("@")) {
      const localPart = config.username.split("@")[0];
      client = createClient(localPart, config.password, config.host, config.port);
      await client.connect();
      try {
        await onClient(client);
      } finally {
        await client.logout().catch(() => {});
      }
      return;
    }
    throw err instanceof Error ? err : new Error(errorMsg);
  }
}

export async function checkImapConnection(options: { lastUid?: number; uidValidity?: number } = {}): Promise<ImapHealthCheckResult> {
  const config = getImapConfig();
  if (!config.isConfigured) {
    return {
      ok: false,
      message: "iCloud IMAP password not configured. Set ICLOUD_IMAP_APP_PASSWORD in environment.",
      host: config.host,
      port: config.port,
      username: config.username,
      error: "MISSING_CREDENTIALS",
    };
  }

  let mailboxSelected = "INBOX";
  let totalMessages = 0;
  let uidValidity = 0;
  let uidNext = 0;
  let backlogEstimate = 0;

  try {
    await connectWithFallback(async (client) => {
      const lock = await client.getMailboxLock("INBOX", { readOnly: true });
      try {
        mailboxSelected = client.mailbox ? client.mailbox.path : "INBOX";
        totalMessages = typeof client.mailbox === "object" && client.mailbox ? client.mailbox.exists : 0;
        const rawValidity = client.mailbox ? client.mailbox.uidValidity : 0;
        uidValidity = typeof rawValidity === "bigint" ? Number(rawValidity) : Number(rawValidity ?? 0);
        uidNext = client.mailbox ? client.mailbox.uidNext : 0;

        if (options.lastUid !== undefined && totalMessages > 0) {
          const lastUid = options.lastUid;
          try {
            const found = await client.search(
              { from: WATCHER_UPI_CONFIG.BANK_ALERT_SENDER, ...(lastUid > 0 ? { uid: `${lastUid + 1}:*` } : {}) },
              { uid: true }
            );
            if (Array.isArray(found)) {
              backlogEstimate = found.filter((uid) => typeof uid === "number" && uid > lastUid).length;
            }
          } catch {
            if (uidNext > 0 && lastUid > 0) backlogEstimate = Math.max(0, uidNext - 1 - lastUid);
          }
        }
      } finally {
        lock.release();
      }
    });

    return {
      ok: true,
      message: "Connected to iCloud IMAP over TLS in read-only mode.",
      host: config.host,
      port: config.port,
      username: config.username,
      mailboxSelected,
      totalMessages,
      uidNext,
      uidValidity,
      backlogEstimate,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      message: "IMAP health check failed.",
      host: config.host,
      port: config.port,
      username: config.username,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function fetchRecentBankAlerts(options: FetchBankAlertsOptions = {}): Promise<FetchBankAlertsResult> {
  const chunkSize = Math.max(1, Math.min(options.chunkSize ?? (options.limit && options.limit <= 25 ? options.limit : 25), 50));
  const maxMessages = Math.max(1, options.maxMessages ?? (options.limit && options.limit > 25 ? options.limit : 100));
  const timeLimitMs = options.timeLimitMs ?? 20_000;
  const startTime = Date.now();

  let lastUid = options.lastUid ?? 0;
  let highestUid = lastUid;
  let uidValidity = 0;
  let mailboxName = "INBOX";
  const rawEmails: RawEmailInput[] = [];
  let hasMore = false;

  await connectWithFallback(async (client) => {
    const lock = await client.getMailboxLock("INBOX", { readOnly: true });
    try {
      if (!client.mailbox) return;
      mailboxName = client.mailbox.path || "INBOX";
      const rawValidity = client.mailbox.uidValidity;
      uidValidity = typeof rawValidity === "bigint" ? Number(rawValidity) : Number(rawValidity ?? 0);

      if (options.expectedUidValidity && Number(options.expectedUidValidity) > 0 && Number(options.expectedUidValidity) !== uidValidity) {
        lastUid = 0;
        highestUid = 0;
      }

      if (client.mailbox.exists === 0) return;

      let uids: number[] = [];
      try {
        const found = await client.search(
          { from: WATCHER_UPI_CONFIG.BANK_ALERT_SENDER, ...(lastUid > 0 ? { uid: `${lastUid + 1}:*` } : {}) },
          { uid: true }
        );
        uids = Array.isArray(found) ? (found as number[]) : [];
      } catch {
        const fallback = await client.search({ from: WATCHER_UPI_CONFIG.BANK_ALERT_SENDER }, { uid: true }).catch(() => []);
        uids = Array.isArray(fallback) ? (fallback as number[]) : [];
      }

      const sortedUids = uids.filter((uid) => typeof uid === "number" && uid > lastUid).sort((a, b) => a - b);
      if (sortedUids.length === 0) return;
      if (sortedUids.length > maxMessages) hasMore = true;

      const uidsToProcess = sortedUids.slice(0, maxMessages);
      for (let i = 0; i < uidsToProcess.length; i += chunkSize) {
        if (Date.now() - startTime >= timeLimitMs && rawEmails.length > 0) {
          hasMore = true;
          break;
        }
        const chunk = uidsToProcess.slice(i, i + chunkSize);
        if (chunk.length === 0) break;

        const messages = await client.fetchAll(chunk, { envelope: true, bodyStructure: true, source: true }, { uid: true });
        for (const msg of messages) {
          if (msg.uid > highestUid) highestUid = msg.uid;
          if (!msg.source) continue;
          const emailInput = await parseMimeEmail(msg.source);
          emailInput.cryptographicAuth = await verifyRawEmailAuthentication(msg.source);
          emailInput.imapUid = msg.uid;
          emailInput.imapUidValidity = uidValidity;
          emailInput.imapMailbox = mailboxName;
          if (msg.envelope?.messageId) emailInput.messageId = msg.envelope.messageId;
          if (msg.envelope?.date) emailInput.date = msg.envelope.date;
          if (msg.envelope?.subject && !emailInput.subject) emailInput.subject = msg.envelope.subject;
          if (msg.envelope?.from?.[0]?.address && !emailInput.from) emailInput.from = msg.envelope.from[0].address;
          rawEmails.push(emailInput);
        }
      }
    } finally {
      lock.release();
    }
  });

  return { messages: rawEmails, highestUid, uidValidity, mailboxName, hasMore };
}

export async function fetchMessagesById(
  messageIds: string[],
  options: { timeLimitMs?: number; maxMessages?: number } = {}
): Promise<{ messages: RawEmailInput[]; errors: string[] }> {
  const ids = [...new Set(messageIds.filter(Boolean))].slice(0, Math.max(1, options.maxMessages ?? 20));
  const timeLimitMs = options.timeLimitMs ?? 20_000;
  const startTime = Date.now();
  const messages: RawEmailInput[] = [];
  const errors: string[] = [];
  if (ids.length === 0) return { messages, errors };

  await connectWithFallback(async (client) => {
    const lock = await client.getMailboxLock("INBOX", { readOnly: true });
    try {
      if (!client.mailbox) return;
      const mailboxName = client.mailbox.path || "INBOX";
      const rawValidity = client.mailbox.uidValidity;
      const uidValidity = typeof rawValidity === "bigint" ? Number(rawValidity) : Number(rawValidity ?? 0);

      for (const id of ids) {
        if (Date.now() - startTime >= timeLimitMs && messages.length > 0) break;
        try {
          const found = await client.search({ header: { "message-id": id } }, { uid: true });
          const uids = (Array.isArray(found) ? found : []).filter((u): u is number => typeof u === "number");
          if (uids.length === 0) {
            errors.push(`Message not found: ${id}`);
            continue;
          }
          const fetched = await client.fetchAll(uids.slice(0, 3), { envelope: true, source: true }, { uid: true });
          for (const msg of fetched) {
            if (!msg.source) continue;
            const emailInput = await parseMimeEmail(msg.source);
            emailInput.cryptographicAuth = await verifyRawEmailAuthentication(msg.source);
            emailInput.imapUid = msg.uid;
            emailInput.imapUidValidity = uidValidity;
            emailInput.imapMailbox = mailboxName;
            messages.push(emailInput);
          }
        } catch (err) {
          errors.push(err instanceof Error ? err.message : String(err));
        }
      }
    } finally {
      lock.release();
    }
  });

  return { messages, errors };
}

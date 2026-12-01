import { TextDecoder } from "node:util";
import PostalMime from "postal-mime";
import { WATCHER_UPI_CONFIG } from "./watcher-config";
import { verifyEmailAuthentication, type EmailAuthResult, type EmailAuthStatus } from "./email-auth";

export interface ParsedAxisAlert {
  bank: "AXIS_BANK";
  direction: "CREDIT" | "DEBIT";
  currency: "INR";
  amountPaise: number;
  receivingAccountSuffix: string;
  transactionTime: string;
  transactionChannel: "UPI" | "IMPS" | "NEFT" | "OTHER";
  utr: string;
  payerName?: string;
  sourceBank?: string;
  orderReference?: string;
  transactionInfoRaw: string;
  sender: string;
  subject: string;
  messageId: string;
  auth: EmailAuthResult;
  authStatus: EmailAuthStatus;
  isEligibleForAutoReconcile: boolean;
  rejectionReason?: string;
}

export interface RawEmailInput {
  messageId?: string;
  subject?: string;
  from?: string;
  sender?: string;
  headers: Record<string, string | string[] | undefined>;
  rawHeaders?: Array<{ key: string; value: string }>;
  text?: string;
  html?: string;
  body?: string;
  date?: Date | string;
  cryptographicAuth?: EmailAuthResult;
  imapUid?: number;
  imapUidValidity?: number;
  imapMailbox?: string;
}

export interface ParsedTransactionInfo {
  utr: string;
  payerName: string;
  sourceBank: string;
  channel: "UPI" | "IMPS" | "NEFT" | "OTHER";
  orderReference?: string;
  raw: string;
}

export function stripHtml(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeRfc2047(header: string): string {
  if (!header || !header.includes("=?")) return header;
  const collapsed = header.replace(/(=\?[^?]+\?[bqBQ]\?[^?]+\?=)\s+(?==\?[^?]+\?[bqBQ]\?[^?]+\?=)/g, "$1");
  return collapsed.replace(/=\?([a-zA-Z0-9_-]+)\?([bqBQ])\?([^?]+)\?=/g, (match, charset, enc, text) => {
    try {
      const buf =
        enc.toUpperCase() === "B"
          ? Buffer.from(text, "base64")
          : Buffer.from(text.replace(/_/g, " ").replace(/=([0-9A-Fa-f]{2})/g, (_: string, h: string) => String.fromCharCode(parseInt(h, 16))), "binary");
      return new TextDecoder(charset || "utf-8", { fatal: false }).decode(buf);
    } catch {
      return match;
    }
  });
}

export async function parseMimeEmail(rawMime: string | Buffer | Uint8Array): Promise<RawEmailInput> {
  const email = await new PostalMime().parse(rawMime ?? "");
  const headers: Record<string, string | string[]> = {};
  const rawHeaders: Array<{ key: string; value: string }> = [];

  for (const h of email.headers || []) {
    const key = h.key.toLowerCase();
    const val = decodeRfc2047(h.value);
    rawHeaders.push({ key, value: val });
    const existing = headers[key];
    if (existing === undefined) headers[key] = val;
    else if (Array.isArray(existing)) existing.push(val);
    else headers[key] = [existing, val];
  }

  const from = (Array.isArray(headers["from"]) ? headers["from"][0] : headers["from"]) || email.from?.address || "";
  const sender = (Array.isArray(headers["sender"]) ? headers["sender"][0] : headers["sender"]) || email.sender?.address;
  const subject = email.subject || (typeof headers["subject"] === "string" ? headers["subject"] : "") || "";
  const messageId = email.messageId || (typeof headers["message-id"] === "string" ? headers["message-id"] : "") || `<generated-${Date.now()}@axis.bank.in>`;
  const date = email.date || (typeof headers["date"] === "string" ? headers["date"] : undefined);
  const textVal = email.text ?? (email.html ? stripHtml(email.html) : "");

  return {
    messageId,
    subject,
    from,
    sender,
    date,
    headers,
    rawHeaders,
    text: textVal,
    html: email.html || undefined,
    body: textVal,
  };
}

const MONTH_NAMES: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

export function parseAxisTimestamp(dateStr: string): string | null {
  if (!dateStr) return null;
  const match = dateStr.trim().match(
    /(\d{1,2})[-/]([0-9]{2}|[a-zA-Z]{3})[-/](\d{2,4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?\s*(?:IST)?/i
  );
  if (!match) return null;

  const [, rawDay, rawMonth, rawYear, rawHour, mm, rawSec, ampm] = match;
  const d = rawDay.padStart(2, "0");
  let m = rawMonth;
  if (/^[a-zA-Z]{3}$/.test(rawMonth)) {
    const num = MONTH_NAMES[rawMonth.toLowerCase()];
    if (!num) return null;
    m = num;
  } else {
    m = rawMonth.padStart(2, "0");
  }

  const year = rawYear.length === 2 ? 2000 + parseInt(rawYear, 10) : parseInt(rawYear, 10);
  let hhNum = parseInt(rawHour, 10);
  if (ampm) {
    if (ampm.toLowerCase() === "pm" && hhNum < 12) hhNum += 12;
    if (ampm.toLowerCase() === "am" && hhNum === 12) hhNum = 0;
  }
  const hh = String(hhNum).padStart(2, "0");
  const ss = (rawSec || "00").padStart(2, "0");

  const date = new Date(`${year}-${m}-${d}T${hh}:${mm}:${ss}+05:30`);
  return isNaN(date.getTime()) ? null : date.toISOString();
}

export function parseInrToPaise(amountStr: string): number | null {
  if (!amountStr) return null;
  const cleaned = amountStr.replace(/,/g, "").trim();
  const match = cleaned.match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return null;
  const rupees = parseInt(match[1], 10);
  const paise = parseInt((match[2] ? match[2].padEnd(2, "0").slice(0, 2) : "00"), 10);
  const totalPaise = rupees * 100 + paise;
  return totalPaise > 0 ? totalPaise : null;
}

export function parseTransactionInfo(raw: string): ParsedTransactionInfo {
  const cleaned = raw.replace(/[.\s]+$/, "").trim();
  const parts = cleaned.split("/").map((s) => s.trim()).filter(Boolean);

  let utr = "";
  let payerName = "";
  let sourceBank = "";
  let orderReference: string | undefined;
  let channel: "UPI" | "IMPS" | "NEFT" | "OTHER" = "UPI";

  const upperRaw = cleaned.toUpperCase();
  if (upperRaw.includes("IMPS")) channel = "IMPS";
  else if (upperRaw.includes("NEFT")) channel = "NEFT";
  else if (upperRaw.includes("RTGS")) channel = "OTHER";

  const orderRefPart = parts.find((p) => /^(?:LIT|CSC|MNT)-[A-Z0-9-]+$/i.test(p));
  if (orderRefPart) orderReference = orderRefPart;

  let utrIndex = parts.findIndex((p) => /^\d{12}$/.test(p));
  const keywords = new Set(["UPI", "IMPS", "NEFT", "RTGS", "CR", "DR", "P2A", "P2P", "P2M"]);

  if (utrIndex === -1 && parts[0]?.toUpperCase() === "UPI") {
    if ((parts[1]?.toUpperCase() === "P2A" || parts[1]?.toUpperCase() === "P2P") && parts[2] && !keywords.has(parts[2].toUpperCase())) {
      utrIndex = 2;
    } else if (parts[1]?.toUpperCase() === "CR" && parts.length > 3 && parts[3] && !keywords.has(parts[3].toUpperCase()) && parts[3] !== orderReference) {
      utrIndex = 3;
    }
  }

  if (utrIndex !== -1) {
    utr = parts[utrIndex];
    const candidates = parts.filter((p, idx) => idx !== utrIndex && !keywords.has(p.toUpperCase()) && p !== orderReference && !/^\d{12}$/.test(p));
    if (utrIndex === 2 && parts.length > 3) {
      payerName = !keywords.has(parts[3].toUpperCase()) ? parts[3] : "";
      sourceBank = parts[4] && !keywords.has(parts[4].toUpperCase()) ? parts[4] : "";
    } else if (candidates.length > 0) {
      payerName = candidates[0];
      sourceBank = candidates.length > 1 ? candidates[1] : "";
    }
  } else {
    const match12 = cleaned.match(/\b\d{12}\b/);
    if (match12) utr = match12[0];
  }

  return {
    utr,
    payerName: payerName.replace(/[./]+$/, "").trim(),
    sourceBank: sourceBank.replace(/[./]+$/, "").trim(),
    channel,
    orderReference,
    raw: cleaned,
  };
}

export function extractReceivingAccountSuffix(content: string, subject = ""): string | null {
  const patterns = [
    /Account\s*Number\s*:?\s*(?:[xX*]+|ending\s+in\s+)?(\d{4})\b/i,
    /A\/c\s*(?:no\.?)?\s*:?\s*(?:[xX*]+|ending\s+in\s+)?(\d{4})\b/i,
    /\b(?:[xX]{2,}|ending\s+in\s*)(\d{4})\b/i,
    /to\s+your\s+A\/c\s*(?:XX)?(\d{4})\b/i,
  ];
  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match?.[1]) return match[1];
  }
  const subMatch = subject.match(/(?:A\/c|account)[\s.]*(?:XX)?(\d{4})\b/i);
  return subMatch?.[1] || null;
}

export function parseAxisCreditAlert(email: RawEmailInput): ParsedAxisAlert | null {
  const subject = email.subject || "";
  const content = [email.text || email.body || "", email.html ? stripHtml(email.html) : ""].join("\n");

  const isCreditSubject = /credited/i.test(subject);
  const isDebitSubject = /debited/i.test(subject);
  if (isDebitSubject && !isCreditSubject) return null;
  if (!isCreditSubject && !/credited/i.test(content)) return null;

  let amountPaise: number | null = null;
  const CUR = "(?:INR|Rs\\.?|₹|&#8377;)";
  const AMT = "([\\d,]+(?:\\.\\d{1,2})?)";

  const subAmt = subject.match(new RegExp(`${CUR}\\s*${AMT}`, "i"));
  if (subAmt) amountPaise = parseInrToPaise(subAmt[1]);
  if (!amountPaise) {
    const bodyExplicit = content.match(new RegExp(`Amount\\s*Credited\\s*:?\\s*${CUR}?\\s*${AMT}`, "i"));
    if (bodyExplicit) amountPaise = parseInrToPaise(bodyExplicit[1]);
  }
  if (!amountPaise) {
    const bodyCredited =
      content.match(new RegExp(`${CUR}\\s*${AMT}\\s*(?:was|has\\s+been)?\\s*credited`, "i")) ||
      content.match(new RegExp(`credited\\s*(?:with|by)?\\s*${CUR}?\\s*${AMT}`, "i"));
    if (bodyCredited) amountPaise = parseInrToPaise(bodyCredited[1]);
  }
  if (!amountPaise || amountPaise <= 0) return null;

  const accountSuffix = extractReceivingAccountSuffix(content, subject) || "";

  let transactionTime: string | null = null;
  const dateMatch =
    content.match(/Date\s*(?:&|and)?\s*Time\s*:?\s*([0-9a-zA-Z\-/]+,?\s+[0-9:]+(?:\s*(?:am|pm))?(?:\s*IST)?)/i) ||
    content.match(/\bon\s+([0-9]{1,2}[-/][0-9]{1,2}[-/][0-9]{2,4},?\s+[0-9:]+(?:\s*(?:am|pm))?(?:\s*IST)?)/i);
  if (dateMatch) transactionTime = parseAxisTimestamp(dateMatch[1]);

  let rawTxnInfo = "";
  const txnInfoMatch =
    content.match(/Transaction\s*Info\s*:?\s*(UPI\/[^\r\n<]+)/i) ||
    content.match(/Transaction\s*Info\s*:?\s*([^\r\n<]+)/i);
  if (txnInfoMatch) rawTxnInfo = txnInfoMatch[1].trim();
  else {
    const upiMatch = content.match(/UPI\/(?:P2A|P2P|CR)\/[^\r\n<]+/i);
    if (upiMatch) rawTxnInfo = upiMatch[0].trim();
  }

  const { utr, payerName, sourceBank, channel, orderReference } = parseTransactionInfo(rawTxnInfo || content);
  if (!utr) return null;

  const headerFrom = typeof email.headers?.["from"] === "string" ? email.headers["from"] : undefined;
  const headerSender = typeof email.headers?.["sender"] === "string" ? email.headers["sender"] : undefined;
  const auth =
    email.cryptographicAuth ??
    verifyEmailAuthentication({
      ...email.headers,
      from: email.from || headerFrom,
      sender: email.sender || headerSender,
    });

  let isEligibleForAutoReconcile = true;
  let rejectionReason: string | undefined;

  if (!accountSuffix) {
    isEligibleForAutoReconcile = false;
    rejectionReason = "Receiving account suffix missing";
  } else if (accountSuffix !== WATCHER_UPI_CONFIG.RECEIVING_ACCOUNT_SUFFIX) {
    isEligibleForAutoReconcile = false;
    rejectionReason = `Receiving account XX${accountSuffix} != expected XX${WATCHER_UPI_CONFIG.RECEIVING_ACCOUNT_SUFFIX}`;
  } else if (auth.status !== "authenticated") {
    isEligibleForAutoReconcile = false;
    rejectionReason = `Email auth status is ${auth.status}`;
  } else if (!transactionTime) {
    isEligibleForAutoReconcile = false;
    rejectionReason = "Bank transaction timestamp missing or invalid";
  } else if (utr.length < 6) {
    isEligibleForAutoReconcile = false;
    rejectionReason = "Malformed UTR reference";
  }

  return {
    bank: "AXIS_BANK",
    direction: "CREDIT",
    currency: "INR",
    amountPaise,
    receivingAccountSuffix: accountSuffix,
    transactionTime: transactionTime || "",
    transactionChannel: channel,
    utr,
    payerName: payerName || undefined,
    sourceBank: sourceBank || undefined,
    orderReference,
    transactionInfoRaw: rawTxnInfo || `UPI/${utr}`,
    sender: email.from || headerFrom || "",
    subject,
    messageId: email.messageId || `gen-${utr}-${Date.now()}`,
    auth,
    authStatus: auth.status,
    isEligibleForAutoReconcile,
    rejectionReason,
  };
}

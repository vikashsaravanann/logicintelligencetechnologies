import "server-only";

import { Client } from "@upstash/qstash";
import { createQStashVerifiedHandler } from "./signature";

const qstashUrl = process.env.QSTASH_URL || process.env.EMAIL_QSTASH_URL;
const qstashToken = process.env.QSTASH_TOKEN || process.env.EMAIL_QSTASH_TOKEN;
const currentSigningKey =
  process.env.QSTASH_CURRENT_SIGNING_KEY || process.env.EMAIL_QSTASH_CURRENT_SIGNING_KEY;
const nextSigningKey =
  process.env.QSTASH_NEXT_SIGNING_KEY || process.env.EMAIL_QSTASH_NEXT_SIGNING_KEY;
const callbackBaseUrl =
  process.env.QSTASH_CALLBACK_BASE_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://www.logicintelligencetechnologies.in";

let client: Client | null = null;
try {
  if (qstashUrl && qstashToken) client = new Client({ baseUrl: qstashUrl, token: qstashToken });
} catch {
  console.error("[qstash] Client initialization failed");
}

export function isQStashConfigured(): boolean {
  return Boolean(client && currentSigningKey && nextSigningKey);
}

export function isQStashPublishConfigured(): boolean {
  return isQStashConfigured();
}

export function qstashJobUrl(path: string): string {
  return new URL(path, callbackBaseUrl).toString();
}

type PublishOptions = { notBefore?: number; retries?: number; deduplicationId?: string };

/**
 * The option sets tried in order. The first uses up to 3 retries (QStash's own
 * exponential backoff; a custom retry-delay expression is rejected with 400 on
 * our plan, so it is never sent). If that is refused, the second uses 1 retry.
 * notBefore is always sent in Unix seconds.
 */
export function publishAttempts(options: Readonly<PublishOptions>): Array<Record<string, unknown>> {
  const notBefore = options.notBefore ? (options.notBefore > 1e11 ? Math.floor(options.notBefore / 1000) : Math.floor(options.notBefore)) : undefined;
  const common = {
    ...(options.deduplicationId ? { deduplicationId: options.deduplicationId } : {}),
    ...(notBefore ? { notBefore } : {}),
  };
  return [
    { ...common, retries: Math.min(options.retries ?? 3, 3) },
    { ...common, retries: 1 },
  ];
}

export async function publishJsonJob(
  path: string,
  body: Record<string, unknown>,
  options: PublishOptions = {},
): Promise<string> {
  if (!isQStashConfigured() || !client) throw new Error("QStash publishing is not configured");
  let lastError: unknown = null;
  for (const attempt of publishAttempts(options)) {
    try {
      const result = await client.publishJSON({ url: qstashJobUrl(path), body, ...attempt });
      return result.messageId;
    } catch (error) {
      lastError = error;
      console.warn("[qstash] publish rejected", path, error instanceof Error ? error.message.slice(0, 300) : "unknown");
    }
  }
  throw lastError instanceof Error ? lastError : new Error("QStash publish failed");
}

export async function scheduleConsultationReminders(input: {
  bookingId: string;
  slotTime: string;
}): Promise<boolean> {
  if (!isQStashConfigured()) return false;
  const slot = new Date(input.slotTime).getTime();
  if (!Number.isFinite(slot)) throw new Error("Invalid consultation slot time");
  const reminders = [
    { window: "24h", offsetMs: 24 * 60 * 60_000 },
    { window: "1h", offsetMs: 60 * 60_000 },
  ].filter((reminder) => slot - reminder.offsetMs > Date.now());
  await Promise.all(
    reminders.map((reminder) =>
      publishJsonJob(
        "/api/jobs/consultation-reminder",
        { bookingId: input.bookingId, window: reminder.window },
        {
          notBefore: slot - reminder.offsetMs,
          deduplicationId: `consultation-reminder-${input.bookingId}-${reminder.window}`,
        },
      ),
    ),
  );
  return true;
}

/** Someone asked for a person: look at that chat again at 2, 20 and 24 hours, whatever the hourly jobs do. */
export async function scheduleHandoffChecks(chat: Readonly<{ channel: string; chatId: string }>, requestedAt: Date): Promise<boolean> {
  if (!isQStashConfigured()) return false;
  await Promise.all(
    [2, 20, 24].map((hours) =>
      publishJsonJob(
        "/api/jobs/handoff-check",
        { hours },
        {
          notBefore: requestedAt.getTime() + hours * 3_600_000 + 60_000,
          deduplicationId: `handoff-${chat.channel}-${chat.chatId.replace(/[^A-Za-z0-9_-]/g, "")}-${requestedAt.getTime()}-${hours}`,
        },
      ),
    ),
  );
  return true;
}

export async function syncScheduledTask(task: {
  id: string;
  userId: string;
  schedule: "manual" | "daily" | "weekly";
  status: "active" | "paused";
}): Promise<void> {
  if (!isQStashConfigured() || !client) {
    if (task.schedule === "manual" || task.status !== "active") return;
    throw new Error("QStash publishing and signing keys are not configured");
  }
  const scheduleId = `lit-task-${task.id}`;
  if (task.schedule === "manual" || task.status !== "active") {
    const schedules = await client.schedules.list();
    if (schedules.some((schedule) => schedule.scheduleId === scheduleId)) {
      await client.schedules.delete(scheduleId);
    }
    return;
  }

  const schedules = await client.schedules.list();
  if (schedules.some((schedule) => schedule.scheduleId === scheduleId)) {
    await client.schedules.delete(scheduleId);
  }
  await client.schedules.create({
    scheduleId,
    destination: qstashJobUrl("/api/jobs/scheduled-runner"),
    cron:
      task.schedule === "daily"
        ? "CRON_TZ=Asia/Kolkata 0 9 * * *"
        : "CRON_TZ=Asia/Kolkata 0 9 * * 1",
    body: JSON.stringify({ taskId: task.id, userId: task.userId }),
    headers: { "Content-Type": "application/json" },
    retries: 5,
    timeout: 120,
  });
}

/** Jobs that start on the minute, whatever GitHub does: everything that is due, and the founder's two reports. */
const SCHEDULES = [
  { scheduleId: "lit-due", path: "/api/jobs/due", cron: "*/30 * * * *", body: {} },
  { scheduleId: "lit-report-morning", path: "/api/jobs/founder-report", cron: "CRON_TZ=Asia/Kolkata 0 9 * * *", body: { when: "morning" } },
  { scheduleId: "lit-report-evening", path: "/api/jobs/founder-report", cron: "CRON_TZ=Asia/Kolkata 0 20 * * *", body: { when: "evening" } },
] as const;
/** Creates the schedules that are missing or changed. Safe to call every day. */
export async function ensureSchedules(): Promise<string> {
  if (!isQStashConfigured() || !client) throw new Error("QStash is not configured");
  const now = await client.schedules.list();
  let made = 0;
  for (const s of SCHEDULES) {
    const old = now.find((x) => x.scheduleId === s.scheduleId);
    if (old && old.cron === s.cron && old.destination === qstashJobUrl(s.path) && !old.isPaused) continue;
    await client.schedules.create({ scheduleId: s.scheduleId, destination: qstashJobUrl(s.path), cron: s.cron, body: JSON.stringify(s.body), headers: { "Content-Type": "application/json" }, retries: 2, timeout: 300 });
    made++;
  }
  return `${SCHEDULES.length} schedules, ${made} new`;
}

export async function getQStashHealth(): Promise<{
  status: "HEALTHY" | "DEGRADED" | "NOT_CONFIGURED";
  signingKeysConfigured: boolean;
  schedules: number | null;
  deadLetterCount: number | null;
  latencyMs: number | null;
}> {
  if (!client) {
    return {
      status: "NOT_CONFIGURED",
      signingKeysConfigured: Boolean(currentSigningKey && nextSigningKey),
      schedules: null,
      deadLetterCount: null,
      latencyMs: null,
    };
  }

  const started = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const remoteCheck = Promise.all([
      client.schedules.list(),
      client.dlq.listMessages({ count: 100 }),
    ]);
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("QStash health check timed out")), 2500);
    });
    const [schedules, deadLetter] = await Promise.race([remoteCheck, timeout]);
    return {
      status: currentSigningKey && nextSigningKey ? "HEALTHY" : "DEGRADED",
      signingKeysConfigured: Boolean(currentSigningKey && nextSigningKey),
      schedules: schedules.length,
      deadLetterCount: deadLetter.messages.length,
      latencyMs: Date.now() - started,
    };
  } catch {
    return {
      status: "DEGRADED",
      signingKeysConfigured: Boolean(currentSigningKey && nextSigningKey),
      schedules: null,
      deadLetterCount: null,
      latencyMs: Date.now() - started,
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function withQStashSignature(
  path: string,
  handler: (request: Request) => Promise<Response>,
): (request: Request) => Promise<Response> {
  return createQStashVerifiedHandler(path, callbackBaseUrl, {
    currentSigningKey,
    nextSigningKey,
    devMode: false,
  }, handler);
}

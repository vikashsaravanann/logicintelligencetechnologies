/**
 * Rules of the Compose page that the browser and the server share. Pure module.
 */
import { COMPANY } from "@/config/company";
import { isValidEmail, normalizeEmail } from "./validation";
import type { EmailDeliveryStatus, SenderKey } from "./types";

/** Every sender that exists in the code, and where answers go. */
export const COMPOSE_SENDERS: ReadonlyArray<{ key: SenderKey; label: string; replyTo: string }> = [
  { key: "vikash", label: COMPANY.founder.name, replyTo: COMPANY.emails.vikash },
  { key: "hello", label: "Hello", replyTo: COMPANY.emails.hello },
  { key: "support", label: "Support", replyTo: COMPANY.emails.support },
  { key: "contact", label: "Contact", replyTo: COMPANY.emails.contact },
  { key: "admin", label: "Admin", replyTo: COMPANY.emails.admin },
  { key: "noReply", label: "Automatic mail", replyTo: COMPANY.emails.support },
];

/** The three company designs, and the kind of email that gets each one (see emails/components/email-looks.ts). */
export const COMPOSE_DESIGNS = [
  { key: "two", label: "Template Two", hint: "Pink, with stickers", design: "campaign" },
  { key: "three", label: "Template Three", hint: "Blue, with a photo", design: "documents" },
  { key: "four", label: "Template Four", hint: "Brown, with an envelope", design: "notification" },
] as const;
export type ComposeDesign = (typeof COMPOSE_DESIGNS)[number]["key"];

export const COMPOSE_LIMITS = {
  recipientsPerField: 20,
  subject: 180,
  html: 40_000,
  files: 3,
  /** The same limit as for every attachment (see attachments.ts). */
  fileBytes: 2 * 1024 * 1024,
  /** The server cannot take a larger request. */
  allFilesBytes: 4 * 1024 * 1024,
  /** "Send later" looks at most this far ahead. */
  laterDays: 14,
} as const;

export const DRAFT_ID = /^[A-Za-z0-9-]{8,64}$/;

export function isSendableAddress(value: string): boolean {
  const email = normalizeEmail(value);
  return isValidEmail(email) && !email.endsWith("@example.com");
}

/** "a@x.com, Name <b@y.com>; c@z.com" as single addresses, without doubles. */
export function splitAddresses(text: string): string[] {
  const parts = text.split(/[,;\n]+/).flatMap((part) => {
    const angle = /<([^<>]*)>/.exec(part)?.[1];
    return angle !== undefined ? [angle] : part.split(/\s+/);
  });
  return [...new Set(parts.map(normalizeEmail).filter(Boolean))];
}

/** To, Cc and Bcc, checked. An address stands only in the first field where it appears. */
export function checkRecipients(input: { to: readonly string[]; cc: readonly string[]; bcc: readonly string[] }):
  | { ok: true; to: string[]; cc: string[]; bcc: string[] }
  | { ok: false; message: string } {
  const seen = new Set<string>();
  const out = { to: [] as string[], cc: [] as string[], bcc: [] as string[] };
  for (const field of ["to", "cc", "bcc"] as const) {
    const list = input[field];
    if (list.length > COMPOSE_LIMITS.recipientsPerField) return { ok: false, message: `Too many addresses. Use at most ${COMPOSE_LIMITS.recipientsPerField} in each line.` };
    for (const raw of list) {
      const email = normalizeEmail(raw);
      if (!isSendableAddress(email)) return { ok: false, message: `This address is not correct: ${String(raw).slice(0, 80)}` };
      if (seen.has(email)) continue;
      seen.add(email);
      out[field].push(email);
    }
  }
  if (!out.to.length) return { ok: false, message: "Add at least one address in To." };
  return { ok: true, ...out };
}

export function checkFiles(files: ReadonlyArray<{ name: string; size: number }>): string | null {
  if (files.length > COMPOSE_LIMITS.files) return `Add at most ${COMPOSE_LIMITS.files} files.`;
  for (const file of files) {
    if (!file.name.toLowerCase().endsWith(".pdf")) return `${file.name}: only PDF files can be added.`;
    if (file.size > COMPOSE_LIMITS.fileBytes) return `${file.name}: the file is larger than 2 MB.`;
  }
  if (files.reduce((sum, file) => sum + file.size, 0) > COMPOSE_LIMITS.allFilesBytes) return "All files together must be 4 MB or less.";
  return null;
}

export function checkSendAt(value: string, now: number): string | null {
  const at = Date.parse(value);
  if (!Number.isFinite(at)) return "Choose a date and a time.";
  if (at < now + 5 * 60_000) return "Choose a time at least 5 minutes from now.";
  if (at > now + COMPOSE_LIMITS.laterDays * 86_400_000) return `Choose a time within ${COMPOSE_LIMITS.laterDays} days.`;
  return null;
}

export interface ComposeOutcome {
  ok: boolean;
  /** The email is handed over: the draft can be cleared. */
  done: boolean;
  /** Nothing was sent: the next try needs a new key. */
  newKey: boolean;
  message: string;
}

/** What the person is told after sendEmail answered. Never "sent" for something that was not sent. */
export function composeOutcome(
  result: { success: boolean; status: EmailDeliveryStatus; skipped?: boolean; message: string },
  to: string,
  hasFiles: boolean,
): ComposeOutcome {
  if (!result.success) {
    if (result.status === "retrying" && !hasFiles) {
      return { ok: false, done: true, newKey: false, message: "Not sent yet. The Outbox will try again on its own, so do not send it a second time." };
    }
    if (hasFiles && result.status === "retrying") {
      return { ok: false, done: false, newKey: true, message: "The mail server did not confirm the email. It will not be tried again on its own. Check the Outbox before you send it again." };
    }
    return { ok: false, done: false, newKey: true, message: `Not sent. ${result.message}` };
  }
  if (result.status === "simulated") return { ok: true, done: false, newKey: true, message: "Test mode is on. The email was saved but not sent." };
  if (result.status === "suppressed" || result.status === "skipped") return { ok: false, done: false, newKey: true, message: `Not sent. ${result.message}` };
  if (result.skipped) return { ok: true, done: true, newKey: false, message: "This email is already in the Outbox. It was not sent a second time. Look there to see if it went out." };
  if (result.status === "queued") return { ok: true, done: true, newKey: false, message: `On its way to ${to}. It is in the Outbox.` };
  return { ok: true, done: true, newKey: false, message: `Sent to ${to}.` };
}

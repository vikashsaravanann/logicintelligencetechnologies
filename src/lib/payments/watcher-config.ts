/**
 * 24/7 iCloud IMAP + Axis Bank Verification Configuration for Logic Intelligence Technologies.
 * Ported directly from CSC Circle's production watcher architecture, supporting both
 * LIT_PAYMENT_* and CSC_PAYMENT_* environment keys seamlessly.
 */

const rawVpa = (
  process.env.LIT_PAYMENT_UPI_VPA ||
  process.env.CSC_PAYMENT_UPI_VPA ||
  process.env.CSC_UPI_VPA ||
  ""
).trim();
const activeVpa = rawVpa && !rawVpa.includes("ptyes") ? rawVpa : "9342877474@ptaxis";

const rawPayeeName = (
  process.env.LIT_PAYMENT_PAYEE_NAME ||
  process.env.CSC_PAYMENT_PAYEE_NAME ||
  process.env.CSC_UPI_PAYEE_NAME ||
  ""
).trim();
const activePayeeName = rawPayeeName || "S VIKASH";

const rawSuffix = (
  process.env.LIT_PAYMENT_RECEIVING_ACCOUNT_SUFFIX ||
  process.env.CSC_PAYMENT_RECEIVING_ACCOUNT_SUFFIX ||
  ""
).trim();
const activeSuffix = rawSuffix && !rawSuffix.includes("[SENSITIVE]") ? rawSuffix : "1995";

const rawSender = (
  process.env.LIT_PAYMENT_BANK_ALERT_SENDER ||
  process.env.CSC_PAYMENT_BANK_ALERT_SENDER ||
  ""
).trim();
const activeSender = rawSender && !rawSender.includes("[SENSITIVE]") ? rawSender : "alerts@axis.bank.in";

export const WATCHER_UPI_CONFIG = {
  PAYEE_VPA: activeVpa,
  PAYEE_NAME: activePayeeName,
  CURRENCY: "INR",
  RECEIVING_BANK: "AXIS_BANK",
  RECEIVING_BANK_LABEL: "AXIS BANK / PTAXIS (XX1995)",
  RECEIVING_ACCOUNT_SUFFIX: activeSuffix,
  BANK_ALERT_SENDER: activeSender,
  MAILBOX_ADDRESS: process.env.ICLOUD_IMAP_USERNAME || "vikash752008@icloud.com",
  ORDER_EXPIRY_MINUTES: 30,
  MATCH_TIME_WINDOW_MS: 2 * 60 * 60 * 1000,
} as const;

export function getApprovedDkimDomains(): string[] {
  const raw =
    process.env.LIT_PAYMENT_APPROVED_DKIM_DOMAINS ??
    process.env.CSC_PAYMENT_APPROVED_DKIM_DOMAINS ??
    "";
  return raw
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

export function isAutoConfirmPaymentEnabled(): boolean {
  const explicit =
    process.env.LIT_PAYMENT_AUTO_CONFIRM ??
    process.env.CSC_PAYMENT_AUTO_CONFIRM;
  if (explicit === "false") return false;
  return explicit === "true" || process.env.NODE_ENV === "production";
}

export function getImapConfig() {
  const host = process.env.ICLOUD_IMAP_HOST || "imap.mail.me.com";
  const port = Number(process.env.ICLOUD_IMAP_PORT || 993);
  const username = process.env.ICLOUD_IMAP_USERNAME || "vikash752008@icloud.com";
  const password = process.env.ICLOUD_IMAP_APP_PASSWORD || "";

  return {
    host,
    port,
    username,
    password,
    secure: true as const,
    isConfigured: Boolean(password && username),
  };
}

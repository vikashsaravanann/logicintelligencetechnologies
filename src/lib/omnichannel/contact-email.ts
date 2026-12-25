/** People who write on WhatsApp, Instagram or Telegram often give no email. Their record then holds a placeholder that must never be shown as an address. */
export const CHANNEL_PLACEHOLDER_DOMAIN = "@channel.invalid";

export const realEmail = (email: unknown): string => (typeof email === "string" && !email.endsWith(CHANNEL_PLACEHOLDER_DOMAIN) ? email.trim() : "");

/** Which live channels have every setting they need. Reports names of missing settings only, never values. */
export type ChannelSetup = { channel: "telegram" | "whatsapp" | "instagram" | "founder"; label: string; ready: boolean; missing: string[] };

const REQUIRED: ReadonlyArray<{ channel: ChannelSetup["channel"]; label: string; vars: string[][] }> = [
  { channel: "telegram", label: "Telegram", vars: [["TELEGRAM_BOT_TOKEN"], ["TELEGRAM_WEBHOOK_SECRET"]] },
  { channel: "whatsapp", label: "WhatsApp", vars: [["WHATSAPP_ACCESS_TOKEN"], ["WHATSAPP_PHONE_NUMBER_ID"], ["META_APP_SECRET"], ["WHATSAPP_VERIFY_TOKEN"]] },
  // Instagram signs with its own app secret when set, otherwise the Meta app secret.
  { channel: "instagram", label: "Instagram", vars: [["INSTAGRAM_ACCESS_TOKEN"], ["INSTAGRAM_APP_SECRET", "META_APP_SECRET"], ["INSTAGRAM_VERIFY_TOKEN"]] },
  // His own number: commands in his chat, and alerts also when he has not written for 24 hours (approved template).
  { channel: "founder", label: "Founder's WhatsApp", vars: [["FOUNDER_WHATSAPP_NUMBER"], ["FOUNDER_ALERT_TEMPLATE"]] },
];

export function channelSetupStatus(env: Readonly<Record<string, string | undefined>>): ChannelSetup[] {
  return REQUIRED.map(({ channel, label, vars }) => {
    const missing = vars.filter((alts) => !alts.some((v) => (env[v] ?? "").trim() !== "")).map((alts) => alts[0]);
    return { channel, label, ready: missing.length === 0, missing };
  });
}

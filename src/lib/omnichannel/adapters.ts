/**
 * Consent-Aware 5-Channel Omnichannel Adapter Layer
 * Supports WhatsApp (24h customer-service window + Automated Order Updates),
 * Instagram, Facebook Messenger, Telegram, and Discord behind one unified inbox.
 */

export const OMNICHANNEL_CHANNELS = [
  "whatsapp",
  "instagram",
  "messenger",
  "telegram",
  "discord",
] as const;

export type OmnichannelChannel = (typeof OMNICHANNEL_CHANNELS)[number];

export interface NormalizedInboundMessage {
  readonly channel: OmnichannelChannel;
  readonly senderId: string;
  readonly text: string;
  readonly consentGranted: boolean;
  readonly whatsappWindowOpen?: boolean;
  readonly orderUpdateTemplate?: string;
}

export function isOmnichannelChannel(v: string): v is OmnichannelChannel {
  return (OMNICHANNEL_CHANNELS as readonly string[]).includes(v);
}

export function validateOutboundDispatch(msg: Readonly<NormalizedInboundMessage>): {
  readonly allowed: boolean;
  readonly reason?: string;
} {
  if (!msg.consentGranted) {
    return { allowed: false, reason: "CONSENT_REQUIRED" };
  }
  if (msg.channel === "whatsapp" && msg.whatsappWindowOpen === false && !msg.orderUpdateTemplate) {
    return { allowed: false, reason: "WHATSAPP_24H_WINDOW_CLOSED_TEMPLATE_REQUIRED" };
  }
  return { allowed: true };
}

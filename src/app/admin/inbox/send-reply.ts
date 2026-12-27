import { postWhatsApp, sendChannelMessage } from "@/lib/omnichannel/channels";
import { formatForChannel } from "@/lib/omnichannel/format";

/** Sends a reply of the team. WhatsApp gives back a number, which brings "delivered" and "read" to the history. */
export async function sendTeamReply(channel: "telegram" | "whatsapp" | "instagram", chatId: string, content: string): Promise<{ ok: boolean; providerId: string | null }> {
  // Same styling as the AI's replies; also keeps Telegram's HTML mode safe for "<" and "&".
  const text = formatForChannel(content, channel);
  if (channel !== "whatsapp") return { ok: await sendChannelMessage(channel, chatId, text), providerId: null };
  const sent = await postWhatsApp(chatId, { type: "text", text: { preview_url: false, body: text } });
  return { ok: sent.ok, providerId: sent.id };
}

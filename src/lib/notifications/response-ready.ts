import "server-only";
import { getConversationPresence } from "./conversation-presence";
import { dispatchUserNotification } from "./dispatch";

export async function notifyConversationReplyReady(input: {
  userId: string;
  email: string | null;
  conversationId: string;
  completionId: string;
}): Promise<"sent" | "active" | "unknown" | "duplicate"> {
  const presence = await getConversationPresence(input.userId, input.conversationId);
  if (presence === "active") return "active";
  if (presence === "unknown") return "unknown";

  const result = await dispatchUserNotification({
    userId: input.userId,
    email: input.email,
    category: "ai_completion",
    title: "Logic Super Intelligence",
    body: "Response ready",
    href: `/logic?chat=${input.conversationId}`,
    idempotencyKey: `logic-response-ready:${input.completionId}`,
    awaitWebPushDelivery: true,
    pushTag: `lit-response-ready-${input.completionId}`,
  });
  return result.dispatched ? "sent" : "duplicate";
}

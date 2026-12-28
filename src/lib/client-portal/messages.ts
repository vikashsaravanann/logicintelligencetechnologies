import { exactIlike } from "@/lib/supabase/exact-ilike";
import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { formatIST } from "@/lib/format/datetime";

export interface ClientChatMessage {
  id: string;
  sender: "team" | "client" | "system";
  senderName: string;
  role?: string;
  content: string;
  timestamp: string;
  status: "sending" | "sent" | "delivered" | "read";
}

export interface ConversationThreadResult {
  threadId: string;
  clientEmail: string;
  messages: ClientChatMessage[];
}

/** The conversation with this address, or null when nobody has written yet. */
async function findThread(clientEmail: string): Promise<string | null> {
  const existing = await must(supabaseAdmin
    .from("conversation_threads")
    .select("thread_id")
    .eq("client_email", clientEmail.trim().toLowerCase())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle());
  return existing?.thread_id ?? null;
}

/**
 * The conversation with this address. It is opened with the first message, not when somebody only looks at the page:
 * otherwise the admin area would list a conversation for every visitor.
 */
export async function getOrCreateThread(
  clientEmail: string,
  engagementRef?: string
): Promise<string> {
  const normalizedEmail = clientEmail.trim().toLowerCase();
  const existing = await findThread(normalizedEmail);
  if (existing) return existing;

  // Create new thread
  const threadId = `th_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const { error: insertError } = await supabaseAdmin
    .from("conversation_threads")
    .insert([
      {
        thread_id: threadId,
        client_email: normalizedEmail,
        engagement_ref: engagementRef || null,
        subject: "Messages",
        status: "active",
      },
    ]);

  if (insertError) {
    // A message saved to a conversation that does not exist would never be seen by anybody.
    throw new Error(`The conversation could not be opened: ${insertError.message}`);
  }

  return threadId;
}

/**
 * Lists all messages for a client's conversation thread.
 */
export async function listClientMessages(
  clientEmail: string
): Promise<ConversationThreadResult> {
  const threadId = await findThread(clientEmail);
  if (!threadId) return { threadId: "", clientEmail, messages: [] };

  const rows = await must(supabaseAdmin
    .from("conversation_messages")
    .select("message_id, sender_type, sender_name, role, content, status, created_at")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true }));

  const messages: ClientChatMessage[] = rows.map((r) => ({
    id: r.message_id,
    sender: r.sender_type as "team" | "client" | "system",
    senderName: r.sender_name || (r.sender_type === "team" ? "LIT Engineering" : clientEmail),
    role: r.role || undefined,
    content: r.content,
    timestamp: r.created_at ? formatIST(r.created_at, "datetime") : "Recently",
    status: (r.status as ClientChatMessage["status"]) || "sent",
  }));

  return {
    threadId,
    clientEmail,
    messages,
  };
}

/**
 * Appends a new message from the client to the conversation thread.
 */
export async function postClientMessage(
  clientEmail: string,
  content: string,
  senderName?: string,
  /** The project that he writes about. Without it: his newest one. */
  projectId?: string
): Promise<ClientChatMessage> {
  const normalizedEmail = clientEmail.trim().toLowerCase();
  const threadId = await getOrCreateThread(normalizedEmail);
  const messageId = `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date();

  const { error } = await supabaseAdmin.from("conversation_messages").insert([
    {
      message_id: messageId,
      thread_id: threadId,
      sender_type: "client",
      sender_email: normalizedEmail,
      sender_name: senderName || normalizedEmail,
      role: "Client Representative",
      content: content.trim(),
      status: "sent",
    },
  ]);

  if (error) {
    console.error("[conversations] Failed to insert message:", error);
    throw new Error(`Failed to store message: ${error.message}`);
  }

  // Best-effort: notify assigned staff workspaces
  try {
    const { notifyStaffOfClientMessage } = await import("@/lib/staff/messages");
    await notifyStaffOfClientMessage(normalizedEmail, content.trim());
  } catch (notifyErr: any) {
    console.warn("[conversations] staff notify failed:", notifyErr?.message);
  }

  try {
    const eng = projectId ? { id: projectId } : await must(supabaseAdmin
      .from("client_engagements")
      .select("id")
      .ilike("contact_email", exactIlike(normalizedEmail))
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle());
    const { routeClientRequest } = await import("@/lib/routing/client-request-router");
    await routeClientRequest({
      engagementId: eng?.id || null,
      requestType: "message",
      sourceId: messageId,
      clientEmail: normalizedEmail,
      summary: content.trim().slice(0, 200),
    });
  } catch (routeErr: any) {
    console.warn("[conversations] routeClientRequest failed:", routeErr?.message);
  }

  // Touch thread
  await supabaseAdmin
    .from("conversation_threads")
    .update({ updated_at: now.toISOString() })
    .eq("thread_id", threadId);

  return {
    id: messageId,
    sender: "client",
    senderName: senderName || normalizedEmail,
    role: "Client Representative",
    content: content.trim(),
    timestamp: formatIST(now.toISOString(), "datetime"),
    status: "sent",
  };
}

/**
 * Appends a new message from assigned staff/team to the conversation thread.
 */
export async function postStaffReplyMessage(params: {
  clientEmail: string;
  staffEmail: string;
  staffName: string;
  staffRole?: string;
  content: string;
}): Promise<ClientChatMessage> {
  const normalizedEmail = params.clientEmail.trim().toLowerCase();
  const threadId = await getOrCreateThread(normalizedEmail);
  const messageId = `msg_staff_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date();

  const { error } = await supabaseAdmin.from("conversation_messages").insert([
    {
      message_id: messageId,
      thread_id: threadId,
      sender_type: "team",
      sender_email: params.staffEmail,
      sender_name: params.staffName,
      role: params.staffRole || "Solutions Architecture",
      content: params.content.trim(),
      status: "sent",
    },
  ]);

  if (error) {
    console.error("[conversations] Failed to insert staff message:", error);
    throw new Error(`Failed to store staff message: ${error.message}`);
  }

  return {
    id: messageId,
    sender: "team",
    senderName: params.staffName,
    role: params.staffRole || "Solutions Architecture",
    content: params.content.trim(),
    timestamp: formatIST(now.toISOString(), "datetime"),
    status: "sent",
  };
}

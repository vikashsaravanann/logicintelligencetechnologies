import { supabaseAdmin } from "@/lib/supabase/admin";
import { STAFF_ROLES } from "@/config/roles";
import { InboxPanes, keyOf, waitingHours, type Chat, type InboxPanesProps, type Msg, type TeamMember } from "./InboxPanes";

/** Everyone who can answer customers. */
async function loadTeam(): Promise<TeamMember[]> {
  const { data } = await supabaseAdmin.from("profiles").select("id, full_name, email, role").in("role", [...STAFF_ROLES]).order("full_name");
  return (data ?? []).map((p) => ({ id: p.id as string, name: (p.full_name as string | null) || (p.email as string | null) || "Team member" }));
}

/**
 * Loads the chats and the open thread for the Admin and Staff inboxes; each passes its own guarded actions.
 * Callers must check permissions before rendering.
 */
export async function InboxView({ selectedKey, ...props }: Pick<InboxPanesProps, "basePath" | "replyAction" | "pauseAction" | "assignAction" | "viewerId"> & { selectedKey?: string }) {
  const { data } = await supabaseAdmin
    .from("channel_chats")
    .select("channel, chat_id, display_name, ai_paused, last_message_at, handoff_requested_at, handoff_answered_at, assigned_to")
    .order("last_message_at", { ascending: false })
    .limit(100);
  const now = Date.now();
  // Customers waiting for a person come first, longest wait at the top.
  const chats = [...((data ?? []) as Chat[])].sort((a, b) => (waitingHours(b, now) ?? -1) - (waitingHours(a, now) ?? -1));
  const selected = chats.find((c) => keyOf(c) === selectedKey) ?? null;

  const { data: msgData } = selected
    ? await supabaseAdmin
        .from("channel_messages")
        .select("id, direction, body, status, sent_by, created_at")
        .eq("channel", selected.channel)
        .eq("chat_id", selected.chat_id)
        .order("created_at", { ascending: false })
        .limit(300)
    : { data: [] as Msg[] };
  // The newest 300, shown oldest first.
  const messages = [...((msgData ?? []) as Msg[])].reverse();

  return <InboxPanes {...props} chats={chats} selected={selected} messages={messages} team={await loadTeam()} now={now} />;
}

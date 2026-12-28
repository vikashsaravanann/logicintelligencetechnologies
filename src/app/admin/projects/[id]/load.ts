import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { listClientMessages, type ClientChatMessage } from "@/lib/client-portal/messages";
import { stepOfKey } from "@/lib/projects/steps";

export interface HistoryLine { at: string; step: string; text: string }
export interface ProjectExtras {
  /** The newest quotation of this project, for the link into Admin. */
  quotation: { id: string; status: string } | null;
  messages: Pick<ClientChatMessage, "id" | "sender" | "senderName" | "content" | "timestamp">[];
  history: HistoryLine[];
}

const WORDS: Readonly<Record<string, string>> = { available: "opened", in_progress: "started", submitted: "sent by the client", under_review: "sent by the client", changes_requested: "changes asked for", approved: "finished", verified: "paid", paid: "paid", signed: "signed", accepted: "accepted", completed: "finished", not_applicable: "not needed", locked: "closed again" };

/** What only the founder sees next to the project itself. The page has checked who is asking. */
export async function loadExtras(project: { id: string; contact: { email: string } }): Promise<ProjectExtras> {
  const [quotation, talk, events] = await Promise.all([
    must(supabaseAdmin.from("quotations").select("id, status").eq("engagement_id", project.id).order("created_at", { ascending: false }).limit(1).maybeSingle()),
    listClientMessages(project.contact.email),
    must(supabaseAdmin.from("engagement_stage_events").select("stage_key, from_status, to_status, created_at").eq("engagement_id", project.id).order("created_at", { ascending: false }).limit(60)),
  ]);
  return {
    quotation: quotation ? { id: quotation.id, status: quotation.status } : null,
    messages: talk.messages.slice(-30).map(({ id, sender, senderName, content, timestamp }) => ({ id, sender, senderName, content, timestamp })),
    history: (events ?? []).flatMap((e: { stage_key: string; from_status: string | null; to_status: string | null; created_at: string }) => (e.to_status && e.to_status !== e.from_status ? [{ at: e.created_at, step: stepOfKey(e.stage_key)?.title ?? "Project", text: WORDS[e.to_status] ?? "changed" }] : [])),
  };
}

import Link from "next/link";
import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { STAFF_ROLES } from "@/config/roles";
import { formatIST } from "@/lib/format/datetime";
import { AdminEmpty, AdminPill, adminButton } from "@/components/portal/ui";

type Chat = {
  channel: "telegram" | "whatsapp" | "instagram";
  chat_id: string;
  display_name: string | null;
  ai_paused: boolean;
  last_message_at: string;
  handoff_requested_at: string | null;
  handoff_answered_at: string | null;
  assigned_to: string | null;
};

/** Hours a customer has waited for a person, or null when no request is open. */
function waitingHours(c: Chat, now: number): number | null {
  if (!c.handoff_requested_at || c.handoff_answered_at) return null;
  return Math.max(0, Math.floor((now - new Date(c.handoff_requested_at).getTime()) / 3_600_000));
}
type Msg = { id: string; direction: "in" | "out"; body: string; status: string; sent_by: string | null; created_at: string };

type TeamMember = { id: string; name: string };

/** Everyone who can answer customers. */
async function loadTeam(): Promise<TeamMember[]> {
  const { data } = await supabaseAdmin.from("profiles").select("id, full_name, email, role").in("role", [...STAFF_ROLES]).order("full_name");
  return (data ?? []).map((p) => ({ id: p.id as string, name: (p.full_name as string | null) || (p.email as string | null) || "Team member" }));
}

const CHANNEL_LABEL = { telegram: "Telegram", whatsapp: "WhatsApp", instagram: "Instagram" } as const;

/**
 * Telegram and WhatsApp chats with the thread, take-over toggle and reply box.
 * Shared by the Admin and Staff inboxes; each passes its own guarded actions.
 * Callers must check permissions before rendering.
 */
export async function ChannelInboxView({
  basePath,
  selectedKey,
  replyAction,
  pauseAction,
  assignAction,
  viewerId,
}: {
  basePath: string;
  selectedKey?: string;
  replyAction: (formData: FormData) => Promise<void>;
  pauseAction: (formData: FormData) => Promise<void>;
  /** Give a chat to a team member. Without it, the assignment is shown but cannot be changed. */
  assignAction?: (formData: FormData) => Promise<void>;
  viewerId?: string;
}) {
  const { data } = await supabaseAdmin
    .from("channel_chats")
    .select("channel, chat_id, display_name, ai_paused, last_message_at, handoff_requested_at, handoff_answered_at, assigned_to")
    .order("last_message_at", { ascending: false })
    .limit(100);
  const now = Date.now();
  // Customers waiting for a person come first, longest wait at the top.
  const chats = [...((data ?? []) as Chat[])].sort((a, b) => (waitingHours(b, now) ?? -1) - (waitingHours(a, now) ?? -1));
  const keyOf = (c: Chat) => `${c.channel}:${c.chat_id}`;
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
  const team = await loadTeam();
  const nameOf = (id: string | null) => (id ? team.find((m) => m.id === id)?.name ?? "Former team member" : null);

  return (
    <>
      {chats.length === 0 ? (
        <AdminEmpty title="No Telegram or WhatsApp chats yet" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
          <ul
            className={`max-h-[70vh] divide-y divide-[var(--lit-border-light,#DFE7EF)] overflow-y-auto rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white ${
              selected ? "hidden lg:block" : ""
            }`}
          >
            {chats.map((c) => {
              const on = selected ? keyOf(c) === keyOf(selected) : false;
              return (
                <li key={keyOf(c)}>
                  <Link
                    href={`${basePath}?chat=${encodeURIComponent(keyOf(c))}`}
                    aria-current={on ? "page" : undefined}
                    className={`block px-4 py-3 ${on ? "bg-[#EFF6FF]" : "hover:bg-slate-50"}`}
                  >
                    <p className="truncate text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{c.display_name || c.chat_id}</p>
                    {c.assigned_to ? (
                      <p className="mt-0.5 truncate text-xs text-slate-500">{c.assigned_to === viewerId ? "Assigned to you" : `Assigned to ${nameOf(c.assigned_to)}`}</p>
                    ) : null}
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <AdminPill tone={c.channel === "whatsapp" ? "green" : "blue"}>{CHANNEL_LABEL[c.channel]}</AdminPill>
                        {waitingHours(c, now) !== null ? (
                          <AdminPill tone="red">Waiting for a person · {waitingHours(c, now)} h</AdminPill>
                        ) : c.ai_paused ? (
                          <AdminPill tone="amber">Team replying</AdminPill>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-400">{formatIST(c.last_message_at, "date")}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {selected ? (
            <section className="flex min-h-[60vh] flex-col rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--lit-navy,#0B2545)]">{selected.display_name || selected.chat_id}</p>
                  <p className="truncate text-xs text-slate-500">
                    {CHANNEL_LABEL[selected.channel]} · {selected.ai_paused ? "AI paused, team is replying" : "AI is replying automatically"}
                    {selected.assigned_to ? ` · assigned to ${selected.assigned_to === viewerId ? "you" : nameOf(selected.assigned_to)}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {assignAction ? (
                    <form action={assignAction} className="flex items-center gap-2">
                      <input type="hidden" name="channel" value={selected.channel} />
                      <input type="hidden" name="chatId" value={selected.chat_id} />
                      <label className="sr-only" htmlFor="assign-to">Assign to</label>
                      <select id="assign-to" key={`${keyOf(selected)}:${selected.assigned_to ?? ""}`} name="assignedTo" defaultValue={selected.assigned_to ?? ""} className="h-9 max-w-44 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white px-2 text-sm text-slate-700">
                        <option value="">Nobody assigned</option>
                        {team.map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                      <button type="submit" className={adminButton("secondary", "sm")}>
                        <FormPendingSpinner />
                        Assign
                      </button>
                    </form>
                  ) : null}
                  <form action={pauseAction}>
                    <input type="hidden" name="channel" value={selected.channel} />
                    <input type="hidden" name="chatId" value={selected.chat_id} />
                    <input type="hidden" name="paused" value={selected.ai_paused ? "false" : "true"} />
                    <button type="submit" className={adminButton("secondary", "sm")}>
                      <FormPendingSpinner />
                      {selected.ai_paused ? "Resume AI replies" : "Take over (pause AI)"}
                    </button>
                  </form>
                  <Link href={basePath} className={adminButton("secondary", "sm", "lg:hidden")}>
                    All chats
                  </Link>
                </div>
              </header>
              <ol className="flex-1 space-y-3 overflow-y-auto p-4" aria-label="Messages">
                {messages.length === 0 ? (
                  <li className="text-sm text-slate-500">No messages yet.</li>
                ) : (
                  messages.map((m) => {
                    const incoming = m.direction === "in";
                    return (
                      <li key={m.id} className={`flex ${incoming ? "justify-start" : "justify-end"}`}>
                        <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${incoming ? "bg-slate-100 text-slate-800" : "bg-[var(--lit-navy,#0B2545)] text-white"}`}>
                          <p className={`text-[11px] font-semibold ${incoming ? "text-slate-500" : "text-white/70"}`}>
                            {incoming ? selected.display_name || "Customer" : m.sent_by ? "LIT team" : "Logic Super Intelligence"} · {formatIST(m.created_at)}
                            {m.status === "failed" ? " · not delivered" : ""}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words">{m.body}</p>
                        </div>
                      </li>
                    );
                  })
                )}
              </ol>
              <form action={replyAction} className="flex flex-col gap-2 border-t border-[var(--lit-border-light,#DFE7EF)] p-3 sm:flex-row sm:items-end">
                <input type="hidden" name="channel" value={selected.channel} />
                <input type="hidden" name="chatId" value={selected.chat_id} />
                <label className="flex-1">
                  <span className="sr-only">Reply</span>
                  <textarea
                    name="content"
                    required
                    maxLength={3500}
                    rows={2}
                    placeholder={selected.channel === "telegram" ? "Reply on Telegram…" : `Reply (${CHANNEL_LABEL[selected.channel]} delivers within 24 h of their last message)…`}
                    className="w-full resize-y rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 text-sm focus:border-[#1565C0] focus:outline-none focus:ring-2 focus:ring-[#1565C0]/15"
                  />
                </label>
                <button type="submit" className={adminButton("primary")}>
                  <FormPendingSpinner />
                  Send
                </button>
              </form>
            </section>
          ) : (
            <div className="hidden items-center justify-center rounded-2xl border border-dashed border-[var(--lit-border-light,#DFE7EF)] p-10 text-sm text-slate-500 lg:flex">
              Pick a chat to read it.
            </div>
          )}
        </div>
      )}
    </>
  );
}

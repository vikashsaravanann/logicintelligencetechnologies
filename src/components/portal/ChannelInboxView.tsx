import Link from "next/link";
import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import { supabaseAdmin } from "@/lib/supabase/admin";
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
};

/** Hours a customer has waited for a person, or null when no request is open. */
function waitingHours(c: Chat, now: number): number | null {
  if (!c.handoff_requested_at || c.handoff_answered_at) return null;
  return Math.max(0, Math.floor((now - new Date(c.handoff_requested_at).getTime()) / 3_600_000));
}
type Msg = { id: string; direction: "in" | "out"; body: string; status: string; sent_by: string | null; created_at: string };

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
}: {
  basePath: string;
  selectedKey?: string;
  replyAction: (formData: FormData) => Promise<void>;
  pauseAction: (formData: FormData) => Promise<void>;
}) {
  const { data } = await supabaseAdmin
    .from("channel_chats")
    .select("channel, chat_id, display_name, ai_paused, last_message_at, handoff_requested_at, handoff_answered_at")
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
        .order("created_at", { ascending: true })
        .limit(300)
    : { data: [] as Msg[] };
  const messages = (msgData ?? []) as Msg[];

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
                  </p>
                </div>
                <div className="flex items-center gap-2">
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

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { AdminEmpty, AdminPill, adminButton } from "@/components/portal/ui";
import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import { formatIST } from "@/lib/format/datetime";
import { Ticks } from "./ticks";

export interface Chat {
  channel: "telegram" | "whatsapp" | "instagram";
  chat_id: string;
  display_name: string | null;
  ai_paused: boolean;
  last_message_at: string;
  handoff_requested_at: string | null;
  handoff_answered_at: string | null;
  assigned_to: string | null;
}
export interface Msg {
  id: string;
  direction: "in" | "out";
  body: string;
  status: string;
  sent_by: string | null;
  created_at: string;
}
export interface TeamMember {
  id: string;
  name: string;
}
type Action = (formData: FormData) => Promise<void>;

export interface InboxPanesProps {
  basePath: string;
  chats: Chat[];
  selected: Chat | null;
  messages: Msg[];
  team: TeamMember[];
  viewerId?: string;
  now: number;
  replyAction: Action;
  pauseAction: Action;
  /** Give a chat to a team member. Without it, the assignment is shown but cannot be changed. */
  assignAction?: Action;
}

const CHANNEL_LABEL = { telegram: "Telegram", whatsapp: "WhatsApp", instagram: "Instagram" } as const;
const BORDER = "border-[var(--lit-border-light,#DFE7EF)]";
const PANE = `min-h-0 min-w-0 overflow-hidden rounded-2xl border ${BORDER} bg-white`;
const NAVY = "text-[var(--lit-navy,#0B2545)]";

/** Hours a customer has waited for a person, or null when no request is open. */
export function waitingHours(c: Chat, now: number): number | null {
  if (!c.handoff_requested_at || c.handoff_answered_at) return null;
  return Math.max(0, Math.floor((now - new Date(c.handoff_requested_at).getTime()) / 3_600_000));
}

export const keyOf = (c: Pick<Chat, "channel" | "chat_id">) => `${c.channel}:${c.chat_id}`;

const Hidden = ({ chat }: { chat: Chat }) => (
  <>
    <input type="hidden" name="channel" value={chat.channel} />
    <input type="hidden" name="chatId" value={chat.chat_id} />
  </>
);

function Controls({ chat, team, pauseAction, assignAction, place }: { chat: Chat; team: TeamMember[]; pauseAction: Action; assignAction?: Action; place: "top" | "side" }) {
  const side = place === "side";
  const assign = assignAction ? (
    <form action={assignAction} className={`flex min-w-0 items-center gap-2 ${side ? "" : "flex-1"}`}>
      <Hidden chat={chat} />
      <label className="sr-only" htmlFor={`assign-${place}`}>Assign to</label>
      <select
        id={`assign-${place}`}
        key={`${keyOf(chat)}:${chat.assigned_to ?? ""}`}
        name="assignedTo"
        defaultValue={chat.assigned_to ?? ""}
        className={`h-9 min-w-0 flex-1 truncate rounded-lg border ${BORDER} bg-white px-2 text-sm text-slate-700`}
      >
        <option value="">Nobody assigned</option>
        {team.map((m) => (
          <option key={m.id} value={m.id}>{m.name}</option>
        ))}
      </select>
      <button type="submit" className={adminButton("secondary", "sm", "shrink-0")}>
        <FormPendingSpinner />
        Assign
      </button>
    </form>
  ) : null;
  const pause = (
    <form action={pauseAction} className={side ? "w-full" : "shrink-0"}>
      <Hidden chat={chat} />
      <input type="hidden" name="paused" value={chat.ai_paused ? "false" : "true"} />
      <button type="submit" className={adminButton(chat.ai_paused ? "secondary" : "primary", "sm", "w-full")}>
        <FormPendingSpinner />
        {chat.ai_paused ? "Resume AI replies" : "Take over (pause AI)"}
      </button>
    </form>
  );
  return side ? <>{assign}{pause}</> : <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">{assign}{pause}</div>;
}

/** `middle`: only a number, so it stands in the centre of its box. */
const Card = ({ title, middle, children }: { title: string; middle?: boolean; children: ReactNode }) => (
  <section className={`flex flex-col gap-2 p-4 ${PANE} !overflow-y-auto ${middle ? "items-center justify-center text-center" : ""}`}>
    <h2 className={`text-xs font-bold uppercase tracking-wider ${NAVY}`}>{title}</h2>
    {children}
  </section>
);

/**
 * Three columns of one height from 1280px (chats, messages, details), two from 1024px. Each scrolls by itself.
 * On a phone the list comes first; an open chat fills the whole screen and has a back button.
 */
export function InboxPanes({ basePath, chats, selected, messages, team, viewerId, now, replyAction, pauseAction, assignAction }: InboxPanesProps) {
  if (!chats.length) return <AdminEmpty title="No chats yet" body="A chat appears here when somebody writes on WhatsApp, Instagram or Telegram." />;
  const nameOf = (id: string | null) => (id ? team.find((m) => m.id === id)?.name ?? "Former team member" : null);
  const assignedText = (c: Chat) => (c.assigned_to ? (c.assigned_to === viewerId ? "Assigned to you" : `Assigned to ${nameOf(c.assigned_to)}`) : "Nobody assigned");
  const waiting = selected ? waitingHours(selected, now) : null;

  return (
    <div className="grid min-h-[30rem] grid-cols-1 gap-4 lg:min-h-[26rem] lg:flex-1 lg:grid-cols-[17rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[18rem_minmax(0,1fr)_17rem]">
      <ul aria-label="Chats" className={`max-h-[70dvh] divide-y divide-[var(--lit-border-light,#DFE7EF)] !overflow-y-auto lg:max-h-none ${PANE} ${selected ? "hidden lg:block" : ""}`}>
        {chats.map((c) => {
          const on = selected ? keyOf(c) === keyOf(selected) : false;
          const hours = waitingHours(c, now);
          return (
            <li key={keyOf(c)}>
              <Link href={`${basePath}?chat=${encodeURIComponent(keyOf(c))}`} aria-current={on ? "page" : undefined} className={`block px-4 py-3 ${on ? "bg-[#EFF6FF]" : "hover:bg-slate-50"}`}>
                <span className="flex items-baseline justify-between gap-2">
                  <span className={`min-w-0 truncate text-sm font-semibold ${NAVY}`}>{c.display_name || c.chat_id}</span>
                  <span className="shrink-0 text-[11px] text-slate-500">{formatIST(c.last_message_at, "date")}</span>
                </span>
                <span className="mt-1 block truncate text-xs text-slate-500">{assignedText(c)}</span>
                <span className="mt-1.5 flex min-w-0 items-center gap-1.5 overflow-hidden">
                  <AdminPill tone={c.channel === "whatsapp" ? "green" : "blue"}>{CHANNEL_LABEL[c.channel]}</AdminPill>
                  {hours !== null ? <AdminPill tone="red">Waiting · {hours} h</AdminPill> : c.ai_paused ? <AdminPill tone="amber">Team replying</AdminPill> : null}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      {selected ? (
        <div role="region" aria-label="Messages with this person" className={`flex flex-col ${PANE} max-lg:fixed max-lg:inset-0 max-lg:z-[80] max-lg:h-[100dvh] max-lg:rounded-none max-lg:border-0`}>
          <header className={`shrink-0 space-y-2 border-b ${BORDER} px-3 py-2.5 sm:px-4`}>
            <div className="flex items-center gap-2">
              <Link href={basePath} aria-label="Back to all chats" className={adminButton("secondary", "sm", "shrink-0 !px-2.5 lg:hidden")}>
                <ArrowLeft className="h-4 w-4" aria-hidden />
              </Link>
              <div className="min-w-0">
                <p className={`truncate text-sm font-bold ${NAVY}`}>{selected.display_name || selected.chat_id}</p>
                <p className="truncate text-xs text-slate-500">
                  {CHANNEL_LABEL[selected.channel]} · {selected.ai_paused ? "Team is replying" : "AI is replying"} · {assignedText(selected)}
                </p>
              </div>
            </div>
            <div className="xl:hidden">
              <Controls chat={selected} team={team} pauseAction={pauseAction} assignAction={assignAction} place="top" />
            </div>
          </header>

          {/* The reversed column keeps the newest message in view without any script. */}
          <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto overscroll-contain bg-[var(--lit-cloud,#F7F9FC)]/60">
            <ol className="mb-auto space-y-3 p-3 sm:p-4" aria-label="Messages">
              {messages.length === 0 ? <li className="text-center text-sm text-slate-500">No messages yet.</li> : null}
              {messages.map((m) => {
                const incoming = m.direction === "in";
                return (
                  <li key={m.id} className={`flex ${incoming ? "justify-start" : "justify-end"}`}>
                    <div className={`min-w-0 max-w-[85%] rounded-2xl px-3.5 py-2 text-sm ${incoming ? `border ${BORDER} bg-white text-slate-800` : "bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)]"}`}>
                      <p className="truncate text-[11px] font-semibold opacity-70">
                        {incoming ? selected.display_name || "Customer" : m.sent_by ? "LIT team" : "Logic Super Intelligence"}
                      </p>
                      <p className="mt-0.5 whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</p>
                      <p className="mt-1 flex items-center justify-end gap-1.5 text-[10px]">
                        <span className="opacity-70">{formatIST(m.created_at)}</span>
                        {incoming ? null : <Ticks status={m.status} />}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>

          <form action={replyAction} className={`flex shrink-0 items-end gap-2 border-t ${BORDER} p-3 max-lg:pb-[max(0.75rem,env(safe-area-inset-bottom))]`}>
            <Hidden chat={selected} />
            <label className="min-w-0 flex-1">
              <span className="sr-only">Reply</span>
              <textarea
                name="content"
                required
                maxLength={3500}
                rows={2}
                placeholder={`Reply on ${CHANNEL_LABEL[selected.channel]}`}
                className={`block w-full resize-none rounded-xl border ${BORDER} px-3 py-2 text-base focus:border-[#1565C0] focus:outline-none focus:ring-2 focus:ring-[#1565C0]/15 sm:text-sm`}
              />
              {selected.channel === "telegram" ? null : <span className="mt-1 block truncate text-[11px] text-slate-500">Delivered only within 24 h of their last message.</span>}
            </label>
            <button type="submit" className={adminButton("primary", "md", `shrink-0 ${selected.channel === "telegram" ? "" : "mb-5"}`)}>
              <FormPendingSpinner />
              Send
            </button>
          </form>
        </div>
      ) : (
        <div className={`hidden items-center justify-center p-10 text-center text-sm text-slate-500 lg:flex ${PANE} border-dashed`}>Pick a chat to read it.</div>
      )}

      {/* Details: three cards of the same height. */}
      <div className="hidden min-h-0 min-w-0 grid-rows-3 gap-4 xl:grid">
        {selected ? (
          <>
            <Card title="Person">
              <dl className="space-y-1.5 text-xs text-slate-600">
                <div><dt className="sr-only">Name</dt><dd title={selected.display_name ?? undefined} className={`line-clamp-2 break-words text-sm font-semibold ${NAVY}`}>{selected.display_name || "No name given"}</dd></div>
                <div><dt className="sr-only">Number</dt><dd className="break-all">{CHANNEL_LABEL[selected.channel]} · {selected.chat_id}</dd></div>
                <div><dt className="sr-only">Last message</dt><dd>Last message {formatIST(selected.last_message_at)}</dd></div>
              </dl>
            </Card>
            <Card title="Who replies">
              <p className="text-xs text-slate-600">
                {waiting !== null ? `This person has waited ${waiting} h for a person.` : selected.ai_paused ? "The AI is paused. The team replies." : "Logic Super Intelligence replies by itself."}
              </p>
            </Card>
            <Card title="Actions">
              <Controls chat={selected} team={team} pauseAction={pauseAction} assignAction={assignAction} place="side" />
              {assignAction ? null : <p className="text-xs text-slate-600">{assignedText(selected)}</p>}
            </Card>
          </>
        ) : (
          <>
            <Card title="Chats" middle><p className={`text-3xl font-bold ${NAVY}`}>{chats.length}</p></Card>
            <Card title="Waiting for a person" middle><p className={`text-3xl font-bold ${NAVY}`}>{chats.filter((c) => waitingHours(c, now) !== null).length}</p></Card>
            <Card title="Team is replying" middle><p className={`text-3xl font-bold ${NAVY}`}>{chats.filter((c) => c.ai_paused).length}</p></Card>
          </>
        )}
      </div>
    </div>
  );
}

/** Channel status cards, all of one size. */
export function ChannelCards({ channels }: { channels: { id: string; label: string; ok: boolean; text: string }[] }) {
  return (
    <ul className="grid shrink-0 auto-rows-fr grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Channel status">
      {channels.map((c) => (
        <li key={c.id} className={`flex min-w-0 items-start gap-2.5 rounded-2xl border ${BORDER} bg-white px-3 py-2.5`}>
          <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${c.ok ? "bg-emerald-500" : "bg-amber-500"}`} aria-hidden />
          <span className="min-w-0">
            <span className={`block truncate text-sm font-semibold ${NAVY}`}>{c.label}</span>
            <span className="line-clamp-2 text-xs text-slate-500 [overflow-wrap:anywhere]" title={c.text}>{c.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

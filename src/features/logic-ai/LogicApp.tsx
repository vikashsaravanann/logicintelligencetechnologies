"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUp,
  Check,
  Copy,
  FolderOpen,
  Menu,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  RotateCcw,
  Sparkles,
 
  Settings,
  Square,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import AuthNavControl from "@/components/layout/auth-nav-control";
import LitFilm from "@/components/media/lit-film";
import { LOGIC_AI } from "@/config/logic-ai";
import { LogicMarkdown } from "./LogicMarkdown";
import { ThinkingIndicator } from "./ThinkingIndicator";
import LogicLoader from "@/components/shared/logic-loader";
import { UserMessage } from "./UserMessage";
import { ProjectDetail, ProjectsList, type Project } from "./ProjectsPanel";

type Msg = { id?: string | null; role: "user" | "assistant"; content: string; model?: string | null; feedback?: number | null; error?: string; pending?: boolean; status?: string };
type Convo = { id: string; title: string; updated_at: string; project_id?: string | null };
type View = "chat" | "projects" | "project";
type Session = {
  name: string;
  usage: {
    tier: "account" | "client" | "plan";
    planId: string;
    planName: string;
    sessionPercent: number;
    weekPercent: number;
    blocked: { kind: "session" | "week"; resetsAt: string } | null;
  };
  wellbeing: { dailyLimit: number | null; breakReminderMinutes: number | null };
  appearance: { textSize: "sm" | "md" | "lg"; density: "comfortable" | "compact"; reduceMotion: boolean };
  saveHistory: boolean;
  providers: { provider: string; models: string[] }[];
  brief: { kind: string; label: string; href: string }[];
};
type Choice = { provider: string; model: string };

const LIT_CHOICE: Choice = { provider: "lit", model: "auto" };
const MODEL_NAME = "Logic Opus 0.1";
const CHIPS = [
  { label: "Analyse my idea", prompt: "I have a business idea I'd like you to analyse. Ask me to describe it, then give me a full plan: features, technology, timeline, budget and risks." },
  { label: "Plan a website", prompt: "Help me plan a website for my business. Ask me what you need to know first." },
  { label: "Estimate a project", prompt: "What would it cost to build an AI chatbot for my business with Logic Intelligence Technologies? Give me the options." },
  { label: "Explain AI agents", prompt: "Explain AI agents in simple words, with two examples for a small business." },
  { label: "Draft an email", prompt: "Draft a professional email for me. Ask me who it is for and what it should say, then write it with a subject line." },
  { label: "WhatsApp message", prompt: "Write a short, friendly WhatsApp message for my business. Ask me who it is for and what it is about first." },
  { label: "Instagram DM", prompt: "Write an Instagram DM to reach out to a potential customer for my business. Ask me what I sell and who I'm writing to first." },
  { label: "Telegram message", prompt: "Write a clear Telegram message for my customers or group. Ask me the topic first." },
];

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

async function* readEvents(res: Response): AsyncGenerator<Record<string, unknown>> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 2);
      if (chunk.startsWith("data:")) {
        try {
          yield JSON.parse(chunk.slice(5).trim());
        } catch {
          /* ignore partial */
        }
      }
    }
  }
}

export default function LogicApp({
  initialConversationId = null,
  initialView = "chat",
  initialProjectId = null,
}: {
  initialConversationId?: string | null;
  initialView?: View;
  initialProjectId?: string | null;
}) {
  const [view, setView] = useState<View>(initialView);
  const [projectId, setProjectId] = useState<string | null>(initialProjectId);
  const [project, setProject] = useState<Project | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [convos, setConvos] = useState<Convo[]>([]);
  const [activeId, setActiveId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadingChat, setLoadingChat] = useState(!!initialConversationId);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const choice = LIT_CHOICE;
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [breakNote, setBreakNote] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef(true);

  // ── Load session, saved UI state and the conversation list ──
  const loadConvos = useCallback(async (q = "") => {
    const res = await fetch(`/api/logic/conversations${q ? `?q=${encodeURIComponent(q)}` : ""}`, { cache: "no-store" });
    if (res.ok) setConvos(((await res.json()) as { conversations: Convo[] }).conversations);
  }, []);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/logic/session", { cache: "no-store" });
      if (res.ok) setSession((await res.json()) as Session);
    })();
    void loadConvos();
    try {
      const sb = localStorage.getItem("logic:sidebar");
      if (sb === "closed") setSidebarOpen(false);
      if (!initialConversationId) {
        const handed = sessionStorage.getItem("logic:handoff");
        if (handed) {
          sessionStorage.removeItem("logic:handoff");
          setDraft(handed.slice(0, LOGIC_AI.maxMessageChars));
          setHandoff(true);
        } else {
          setDraft(localStorage.getItem("logic:draft") ?? "");
        }
      }
    } catch {
      /* storage blocked */
    }
  }, [initialConversationId, loadConvos]);


  useEffect(() => {
    const t = setTimeout(() => {
      try {
        if (draft) localStorage.setItem("logic:draft", draft);
        else localStorage.removeItem("logic:draft");
      } catch {
        /* ignore */
      }
    }, 300);
    return () => clearTimeout(t);
  }, [draft]);

  // Load an existing conversation.
  useEffect(() => {
    if (!initialConversationId) return;
    void (async () => {
      const res = await fetch(`/api/logic/conversations/${initialConversationId}`, { cache: "no-store" });
      if (!res.ok) {
        setBanner("This conversation could not be found.");
        setActiveId(null);
        window.history.replaceState(null, "", "/logic/new");
      } else {
        setMessages(((await res.json()) as { messages: Msg[] }).messages);
      }
      setLoadingChat(false);
    })();
  }, [initialConversationId]);

  // Well-being break reminder.
  useEffect(() => {
    const mins = session?.wellbeing.breakReminderMinutes;
    if (!mins) return;
    const t = setTimeout(() => setBreakNote(true), mins * 60_000);
    return () => clearTimeout(t);
  }, [session?.wellbeing.breakReminderMinutes]);

  // Keep the newest text in view unless the reader scrolled up.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Auto-size the composer.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [draft]);

  const toggleSidebar = () => {
    setSidebarOpen((v) => {
      try {
        localStorage.setItem("logic:sidebar", v ? "closed" : "open");
      } catch {
        /* ignore */
      }
      return !v;
    });
  };

  const newChat = () => {
    abortRef.current?.abort();
    setActiveId(null);
    setMessages([]);
    setBanner(null);
    setDrawer(false);
    setView("chat");
    setProjectId(null);
    setProject(null);
    window.history.pushState(null, "", "/logic/new");
    setTimeout(() => inputRef.current?.focus(), 30);
  };

  const openProjects = () => {
    abortRef.current?.abort();
    setDrawer(false);
    setActiveId(null);
    setMessages([]);
    setView("projects");
    setProjectId(null);
    setProject(null);
    window.history.pushState(null, "", "/logic/projects");
  };

  const openProject = (id: string) => {
    abortRef.current?.abort();
    setDrawer(false);
    setActiveId(null);
    setMessages([]);
    setView("project");
    setProjectId(id);
    window.history.pushState(null, "", `/logic/project/${id}`);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const openChat = async (id: string) => {
    if (id === activeId && view === "chat") return setDrawer(false);
    setDrawer(false);
    setView("chat");
    setActiveId(id);
    setLoadingChat(true);
    setBanner(null);
    window.history.pushState(null, "", `/logic/chat/${id}`);
    const res = await fetch(`/api/logic/conversations/${id}`, { cache: "no-store" });
    setMessages(res.ok ? ((await res.json()) as { messages: Msg[] }).messages : []);
    setLoadingChat(false);
  };

  // Browser back/forward between chats.
  useEffect(() => {
    const onPop = () => {
      const path = window.location.pathname;
      const m = /^\/logic\/chat\/([0-9a-f-]{36})/.exec(path);
      const p = /^\/logic\/project\/([0-9a-f-]{36})/.exec(path);
      abortRef.current?.abort();
      if (m) void openChat(m[1]);
      else if (p) {
        setActiveId(null);
        setMessages([]);
        setView("project");
        setProjectId(p[1]);
      } else if (path.startsWith("/logic/projects")) {
        setActiveId(null);
        setMessages([]);
        setView("projects");
      } else {
        setActiveId(null);
        setMessages([]);
        setView("chat");
        setProjectId(null);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  });

  const send = async (text: string, opts: { regenerate?: boolean; editIndex?: number } = {}) => {
    const message = text.trim();
    if (!message || streaming) return;
    setBanner(null);
    setHandoff(false);
    stickRef.current = true;
    // Editing a sent message: keep everything before it and send the new text in its place.
    const editing = typeof opts.editIndex === "number" ? messages[opts.editIndex] : undefined;
    const before = editing ? messages.slice(0, opts.editIndex) : messages;
    const history = before.filter((m) => !m.error && !m.pending).map((m) => ({ role: m.role, content: m.content }));
    const startInProject = !activeId && view === "project" ? projectId : null;
    if (startInProject) setView("chat");
    setMessages((prev) => {
      const base = editing
        ? [...prev.slice(0, opts.editIndex), { role: "user" as const, content: message }]
        : opts.regenerate
          ? prev.slice(0, prev.length - (prev[prev.length - 1]?.role === "assistant" ? 1 : 0))
          : [...prev, { role: "user" as const, content: message }];
      return [...base, { role: "assistant", content: "", pending: true }];
    });
    if (!opts.regenerate) setDraft("");
    setStreaming(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const patchLast = (fn: (m: Msg) => Msg) => setMessages((prev) => (prev.length ? [...prev.slice(0, -1), fn(prev[prev.length - 1])] : prev));
    try {
      const res = await fetch("/api/logic/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          conversationId: activeId,
          message,
          provider: choice.provider,
          model: choice.model,
          regenerate: !!opts.regenerate,
          projectId: startInProject,
          editFrom: editing?.id ?? null,
          history: session?.saveHistory === false ? (opts.regenerate ? history.slice(0, -1) : history) : undefined,
        }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string; resetsAt?: string };
        const err = body.error ?? "Something went wrong. Please try again.";
        if (body.code === "quota" && body.resetsAt) {
          const resetsAt = body.resetsAt;
          setSession((s) => (s ? { ...s, usage: { ...s.usage, blocked: { kind: /weekly/.test(err) ? "week" : "session", resetsAt } } } : s));
        }
        patchLast((m) => ({ ...m, pending: false, error: err }));
        return;
      }
      for await (const ev of readEvents(res)) {
        if (ev.type === "meta") {
          const cid = ev.conversationId as string | null;
          if (cid && cid !== activeId) {
            setActiveId(cid);
            window.history.replaceState(null, "", `/logic/chat/${cid}`);
          }
          if (typeof ev.sessionPercent === "number")
            setSession((s) => (s ? { ...s, usage: { ...s.usage, sessionPercent: ev.sessionPercent as number, weekPercent: typeof ev.weekPercent === "number" ? (ev.weekPercent as number) : s.usage.weekPercent } } : s));
          const uid = ev.userMessageId as string | null | undefined;
          // Remember the id of the message just sent, so it can be edited later.
          if (uid) setMessages((prev) => {
            const i = prev.length - 2;
            return i >= 0 && prev[i].role === "user" ? prev.map((m, j) => (j === i ? { ...m, id: uid } : m)) : prev;
          });
        } else if (ev.type === "status") {
          patchLast((m) => ({ ...m, status: String(ev.text) }));
        } else if (ev.type === "delta") {
          patchLast((m) => ({ ...m, pending: false, content: m.content + String(ev.text) }));
        } else if (ev.type === "done") {
          patchLast((m) => ({ ...m, pending: false, id: (ev.messageId as string | null) ?? null, model: (ev.model as string) ?? null }));
        } else if (ev.type === "error") {
          patchLast((m) => ({ ...m, pending: false, error: String(ev.error) }));
        }
      }
    } catch {
      if (ctrl.signal.aborted) patchLast((m) => ({ ...m, pending: false, error: m.content ? undefined : "Stopped." }));
      else
        patchLast((m) => ({
          ...m,
          pending: false,
          error:
            typeof navigator !== "undefined" && !navigator.onLine
              ? "You're offline. Check your internet connection, then press Retry."
              : "Network problem: the connection dropped. Check your internet and press Retry.",
        }));
    } finally {
      setStreaming(false);
      abortRef.current = null;
      void loadConvos();
    }
  };

  const retry = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser) void send(lastUser.content, { regenerate: true });
  };

  const rate = async (index: number, value: 1 | -1) => {
    const msg = messages[index];
    if (!msg?.id) return;
    const next = msg.feedback === value ? null : value;
    setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, feedback: next } : m)));
    await fetch(`/api/logic/messages/${msg.id}/feedback`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value: next }) });
  };

  const rename = async () => {
    if (!renaming) return;
    const title = renaming.title.trim().slice(0, 120);
    setRenaming(null);
    if (!title) return;
    setConvos((c) => c.map((x) => (x.id === renaming.id ? { ...x, title } : x)));
    await fetch(`/api/logic/conversations/${renaming.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title }) });
  };

  const remove = async (id: string) => {
    setConfirmDelete(null);
    setMenuFor(null);
    setConvos((c) => c.filter((x) => x.id !== id));
    await fetch(`/api/logic/conversations/${id}`, { method: "DELETE" });
    if (id === activeId) newChat();
  };

  const usage = session?.usage;
  const usingLit = choice.provider === "lit";
  const blockedUntil = usage?.blocked && new Date(usage.blocked.resetsAt).getTime() > Date.now() ? usage.blocked : null;
  const limitReached = !!blockedUntil && usingLit;
  const resetText = blockedUntil
    ? new Date(blockedUntil.resetsAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", hour: "numeric", minute: "2-digit" })
    : "";
  const textSize = session?.appearance.textSize === "sm" ? "text-[14.5px]" : session?.appearance.textSize === "lg" ? "text-[17.5px]" : "text-[15.5px]";
  const gap = session?.appearance.density === "compact" ? "gap-5" : "gap-8";
  const empty = !activeId && messages.length === 0;
  const lastAssistant = messages.length - 1;

  const groups = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const out: { label: string; items: Convo[] }[] = [];
    const push = (label: string, c: Convo) => {
      const g = out.find((x) => x.label === label);
      if (g) g.items.push(c);
      else out.push({ label, items: [c] });
    };
    for (const c of convos) {
      const d = new Date(c.updated_at);
      const days = Math.floor((today.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86_400_000);
      push(days <= 0 ? "Today" : days === 1 ? "Yesterday" : days <= 7 ? "Previous 7 days" : days <= 30 ? "Previous 30 days" : "Older", c);
    }
    return out;
  }, [convos]);

  // ── Sidebar ──
  const sidebar = (
    <div className="flex h-full w-full flex-col bg-[var(--lit-cloud,#F7F9FC)]">
      <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
        <Link href="/" className="flex min-w-0 items-center gap-2 rounded-lg px-1 py-1" aria-label="Logic Super Intelligence — Logic Intelligence Technologies home">
          <Image src="/images/logos/products/logic-voice.webp" alt="" width={28} height={28} className="h-7 w-7 shrink-0 rounded-full object-cover" />
          <span className="whitespace-nowrap text-[14px] font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">Logic Super Intelligence</span>
        </Link>
        <button type="button" onClick={() => (drawer ? setDrawer(false) : toggleSidebar())} className="grid h-9 w-9 place-items-center rounded-lg text-[var(--lit-text-muted)] hover:bg-white hover:text-[var(--lit-navy)]" aria-label={drawer ? "Close menu" : "Collapse sidebar"}>
          {drawer ? <X className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
        </button>
      </div>
      <div className="space-y-1.5 px-3">
        <button type="button" onClick={newChat} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-semibold text-[var(--lit-navy)] hover:bg-white">
          <SquarePen className="h-[18px] w-[18px] text-[var(--lit-blue)]" /> New chat
        </button>
        <button type="button" onClick={openProjects} aria-current={view !== "chat" ? "page" : undefined} className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium text-[var(--lit-ink)] hover:bg-white ${view !== "chat" ? "bg-white shadow-2xs" : ""}`}>
          <FolderOpen className="h-[18px] w-[18px] text-[var(--lit-text-muted)]" /> Projects
        </button>
      </div>
      <nav aria-label="Recent chats" className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {groups.length === 0 ? (
          <p className="px-2.5 py-2 text-[12.5px] text-[var(--lit-text-muted)]">{session?.saveHistory === false ? "Chat history is off in Settings › Privacy." : "Your chats will appear here."}</p>
        ) : (
          groups.map((g) => (
            <div key={g.label} className="mb-3">
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted)]">{g.label}</p>
              {g.items.map((c) => (
                <div key={c.id} className={`group relative flex items-center rounded-lg ${c.id === activeId ? "bg-white shadow-2xs" : "hover:bg-white/70"}`}>
                  {renaming?.id === c.id ? (
                    <input
                      autoFocus
                      value={renaming.title}
                      onChange={(e) => setRenaming({ id: c.id, title: e.target.value })}
                      onBlur={() => void rename()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void rename();
                        if (e.key === "Escape") setRenaming(null);
                      }}
                      maxLength={120}
                      className="m-1 w-full rounded-md border border-[var(--lit-blue)] bg-white px-2 py-1 text-[13px] outline-none"
                      aria-label="Chat title"
                    />
                  ) : (
                    <button type="button" onClick={() => {
                      abortRef.current?.abort();
                      void openChat(c.id);
                    }} className="min-w-0 flex-1 truncate px-2.5 py-2 text-left text-[13px] text-[var(--lit-ink)]" title={c.title}>
                      {c.title}
                    </button>
                  )}
                  {renaming?.id !== c.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuFor(menuFor === c.id ? null : c.id);
                        setConfirmDelete(null);
                      }}
                      className={`mr-1 grid h-7 w-7 shrink-0 place-items-center rounded-md text-[var(--lit-text-muted)] hover:bg-[var(--lit-cloud)] hover:text-[var(--lit-navy)] ${menuFor === c.id || c.id === activeId ? "opacity-100" : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100"}`}
                      aria-label={`Options for ${c.title}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  ) : null}
                  {menuFor === c.id ? (
                    <div className="absolute right-1 top-[calc(100%+2px)] z-20 w-44 rounded-xl border border-[var(--lit-border-light)] bg-white p-1 shadow-lg">
                      {confirmDelete === c.id ? (
                        <div className="p-1.5">
                          <p className="px-1 pb-2 text-[12px] text-[var(--lit-ink)]">Delete this chat?</p>
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => void remove(c.id)} className="flex-1 rounded-md bg-red-600 px-2 py-1.5 text-[12px] font-semibold text-white hover:bg-red-700">Delete</button>
                            <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 rounded-md border border-[var(--lit-border-light)] px-2 py-1.5 text-[12px] font-semibold">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button type="button" onClick={() => { setRenaming({ id: c.id, title: c.title }); setMenuFor(null); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] hover:bg-[var(--lit-cloud)]">
                            <Pencil className="h-3.5 w-3.5" /> Rename
                          </button>
                          <button type="button" onClick={() => setConfirmDelete(c.id)} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-red-600 hover:bg-red-50">
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </>
                      )}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ))
        )}
      </nav>
      <div className="border-t border-[var(--lit-border-light)] p-2.5">
        {usage ? (
          usage.tier === "plan" ? (
            <Link
              href="/logic/plans"
              className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-[var(--lit-navy,#0B2545)] px-3 py-2 text-[12.5px] font-semibold text-white"
              title={`${usage.planName} plan`}
            >
              <span className="truncate">{usage.planName} plan</span>
              <span className="shrink-0 text-[11px] font-medium text-white/70">Manage</span>
            </Link>
          ) : (
            <Link
              href="/logic/plans"
              className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#6D4AFF]/25 bg-[#F4F1FF] px-3 py-2 text-[12.5px] font-semibold text-[#4B2FD6] hover:border-[#6D4AFF]/50"
              title="Upgrade your plan"
            >
              <span className="truncate">Upgrade to Plus, Pro or Max</span>
              <span className="shrink-0 rounded-full bg-[#6D4AFF] px-2 py-0.5 text-[10.5px] font-bold text-white">Upgrade</span>
            </Link>
          )
        ) : null}
        <div className="flex items-center gap-1">
          <div className="relative min-w-0 flex-1">
            <AuthNavControl sidebar />
          </div>
          <Link href="/settings" scroll={false} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[var(--lit-text-muted)] hover:bg-white hover:text-[var(--lit-navy)]" aria-label="Settings" title="Settings">
            <Settings className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </div>
    </div>
  );

  // ── Upgrade prompts (like Claude): near the limit, and when it is reached ──
  const nextPlan = usage?.planId === "pro" ? { name: "Max", gain: "5× more usage" } : usage?.planId === "max" ? null : { name: "Pro", gain: "10× more usage" };
  const nearPercent = usage ? Math.max(usage.sessionPercent, usage.weekPercent) : 0;
  const upgradeNudge = limitReached ? (
    <div className="mb-3 flex flex-col items-start gap-3 rounded-2xl border border-[#6D4AFF]/25 bg-[#F4F1FF] px-4 py-3 sm:flex-row sm:items-center">
      <p className="min-w-0 flex-1 text-[13.5px] leading-snug text-[var(--lit-ink)]">
        <strong className="font-semibold">You&apos;ve reached your {blockedUntil?.kind === "week" ? "weekly" : "session"} limit.</strong> It resets {resetText} IST.
        {nextPlan ? ` Upgrade to ${nextPlan.name} for ${nextPlan.gain} and keep chatting.` : ""}
      </p>
      {nextPlan ? (
        <Link href="/logic/plans" className="lit-btn-pay !h-9 !min-h-0 shrink-0 !px-4 !text-[13px]">Upgrade to {nextPlan.name}</Link>
      ) : null}
    </div>
  ) : usage && nextPlan && nearPercent >= 80 ? (
    <p className="mb-2 text-center text-[12.5px] text-[var(--lit-text-muted)]">
      You&apos;ve used {nearPercent}% of your {usage.weekPercent >= usage.sessionPercent ? "weekly" : "session"} limit.{" "}
      <Link href="/logic/plans" className="font-semibold text-[#6D4AFF] hover:underline">Upgrade to {nextPlan.name}</Link> for {nextPlan.gain}.
    </p>
  ) : null;

  // ── Model ── (one model for now; bring-your-own keys stay saved in Settings › API Keys)
  const picker = (
    <span className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[12.5px] font-semibold text-[var(--lit-text-muted)]" title="Logic Opus 0.1">
      {MODEL_NAME}
    </span>
  );

  // ── Composer ──
  const composer = (
    <div className="w-full">
      {handoff ? <p className="mb-2 text-center text-[12px] text-[var(--lit-text-muted)]">Your question from the website chat is ready to send.</p> : null}
      {upgradeNudge}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
        className="rounded-[22px] border border-[var(--lit-border-light,#DFE7EF)] bg-white p-2 shadow-[0_6px_24px_-12px_rgba(11,37,69,0.25)] focus-within:border-[var(--lit-blue,#1565C0)]/60"
      >
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, LOGIC_AI.maxMessageChars))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send(draft);
            }
          }}
          rows={1}
          placeholder={limitReached ? `You've reached your ${blockedUntil?.kind === "week" ? "weekly" : "session"} limit. It resets ${resetText} IST.` : "How can I help you today?"}
          aria-label="Message Logic Super Intelligence"
          className="block max-h-60 min-h-[44px] w-full resize-none bg-transparent px-2.5 pt-2 pb-1 text-[15px] leading-relaxed text-[var(--lit-ink)] outline-none placeholder:text-[var(--lit-text-muted)]"
        />
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-[11.5px] text-[var(--lit-text-muted)]">
            {draft.length > LOGIC_AI.maxMessageChars * 0.8 ? `${draft.length} / ${LOGIC_AI.maxMessageChars}` : ""}
          </span>
          <div className="flex items-center gap-1">
            {picker}
            {streaming ? (
              <button type="button" onClick={() => abortRef.current?.abort()} className="grid h-9 w-9 place-items-center rounded-full bg-[var(--lit-navy,#0B2545)] text-white hover:opacity-90" aria-label="Stop">
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button type="submit" disabled={!draft.trim() || limitReached} className="grid h-9 w-9 place-items-center rounded-full bg-[var(--lit-blue,#1565C0)] text-white transition-opacity hover:opacity-90 disabled:opacity-35" aria-label="Send">
                <ArrowUp className="h-[18px] w-[18px]" />
              </button>
            )}
          </div>
        </div>
      </form>
      <p className="mt-2 text-center text-[11.5px] leading-snug text-[var(--lit-text-muted)]">Logic Super Intelligence can make mistakes.</p>
    </div>
  );

  return (
    <div className={`flex h-dvh w-full overflow-hidden bg-white ${session?.appearance.reduceMotion ? "[&_*]:!transition-none [&_*]:!animate-none" : ""}`}>
      {/* Desktop sidebar */}
      <aside className={`hidden shrink-0 border-r border-[var(--lit-border-light)] lg:block ${sidebarOpen ? "w-[288px]" : "w-0 overflow-hidden border-r-0"}`}>{sidebarOpen ? sidebar : null}</aside>

      {/* Mobile drawer */}
      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Chats">
          <button type="button" className="absolute inset-0 bg-[#0B2545]/40" onClick={() => setDrawer(false)} aria-label="Close menu" />
          <div className="absolute inset-y-0 left-0 w-[max(50vw,288px)] max-w-[340px] overflow-x-hidden shadow-2xl">{sidebar}</div>
        </div>
      ) : null}

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="flex h-14 shrink-0 items-center gap-1 px-2 sm:px-3">
          <button type="button" onClick={() => setDrawer(true)} className="grid h-10 w-10 place-items-center rounded-lg text-[var(--lit-text-muted)] hover:bg-[var(--lit-cloud)] lg:hidden" aria-label="Open chats">
            <Menu className="h-5 w-5" />
          </button>
          {!sidebarOpen ? (
            <button type="button" onClick={toggleSidebar} className="hidden h-10 w-10 place-items-center rounded-lg text-[var(--lit-text-muted)] hover:bg-[var(--lit-cloud)] lg:grid" aria-label="Open sidebar">
              <PanelLeftOpen className="h-5 w-5" />
            </button>
          ) : null}
          <p className="min-w-0 flex-1 truncate px-1 text-[14px] font-semibold text-[var(--lit-navy)]">
            {activeId ? convos.find((c) => c.id === activeId)?.title ?? "" : view === "project" ? project?.name ?? "" : ""}
          </p>
          <button type="button" onClick={newChat} className="grid h-10 w-10 place-items-center rounded-lg text-[var(--lit-text-muted)] hover:bg-[var(--lit-cloud)] lg:hidden" aria-label="New chat">
            <SquarePen className="h-5 w-5" />
          </button>
        </header>

        {banner || breakNote ? (
          <div className="mx-auto mb-2 flex w-full max-w-3xl items-start gap-2 px-4">
            <p role="status" className="flex-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
              {banner ?? `You've been chatting for ${session?.wellbeing.breakReminderMinutes} minutes. A short break might help.`}
            </p>
            <button type="button" onClick={() => { setBanner(null); setBreakNote(false); }} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[var(--lit-text-muted)] hover:bg-[var(--lit-cloud)]" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {view === "projects" ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ProjectsList onOpen={openProject} />
          </div>
        ) : view === "project" && projectId ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ProjectDetail key={projectId} id={projectId} composer={composer} onBack={openProjects} onOpenChat={(id) => void openChat(id)} onDeleted={() => { openProjects(); void loadConvos(); }} onLoaded={setProject} />
          </div>
        ) : empty ? (
          <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-4 pb-6 pt-[8vh] sm:pt-[14vh]">
            <div className="w-full max-w-3xl 2xl:max-w-[52rem]">
              <h1 className="mb-7 text-center text-[clamp(1.6rem,3.4vw,2.6rem)] font-semibold tracking-tight text-[var(--lit-navy,#0B2545)]">
                <Sparkles className="mr-2 inline-block h-[0.9em] w-[0.9em] -translate-y-[0.08em] text-[var(--lit-teal,#1FA9A2)]" aria-hidden />
                {greeting()}
                {session?.name ? `, ${session.name}` : ""}
              </h1>
              {composer}
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {CHIPS.map((c) => (
                  <button key={c.label} type="button" onClick={() => { setDraft(c.prompt); inputRef.current?.focus(); }} className="rounded-full border border-[var(--lit-border-light)] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[var(--lit-ink)] hover:border-[var(--lit-blue)]/50 hover:bg-[var(--lit-cloud)]">
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="mx-auto mt-8 w-full max-w-2xl overflow-hidden rounded-2xl">
                <LitFilm id="lit-rebrand" />
              </div>
              {session?.brief.length ? (
                <section aria-label="Your brief" className="mx-auto mt-8 w-full max-w-2xl rounded-2xl border border-[var(--lit-border-light)] bg-[var(--lit-cloud,#F7F9FC)] p-4">
                  <p className="mb-2 text-[11.5px] font-bold uppercase tracking-wider text-[var(--lit-text-muted)]">Your brief</p>
                  <ul className="space-y-1.5">
                    {session.brief.map((b, i) => (
                      <li key={i}>
                        <Link href={b.href} className="flex items-start gap-2 rounded-lg px-1 py-1 text-[13.5px] text-[var(--lit-ink)] hover:text-[var(--lit-blue)]">
                          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lit-teal,#1FA9A2)]" />
                          <span>{b.label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            <div
              ref={scrollRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
              }}
              className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden"
            >
              <div className={`mx-auto flex w-full max-w-3xl flex-col px-4 py-6 2xl:max-w-[52rem] ${gap} ${textSize}`}>
                {loadingChat ? <LogicLoader compact label="Loading your chat" /> : null}
                {messages.map((m, i) =>
                  m.role === "user" ? (
                    <UserMessage key={`${i}-${m.content.length}`} content={m.content} canEdit={!streaming && (!!m.id || session?.saveHistory === false)} onEdit={(text) => void send(text, { editIndex: i })} />
                  ) : (
                    <div key={i} className="group min-w-0">
                      {m.pending && !m.content ? <ThinkingIndicator status={m.status} /> : null}
                      {m.content ? <LogicMarkdown content={m.content} /> : null}
                      {m.error ? <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">{m.error}</p> : null}
                      {!m.pending && !(streaming && i === lastAssistant) ? (
                        <div className="mt-1.5 flex items-center gap-0.5 text-[var(--lit-text-muted)]">
                          {m.content ? <CopyButton text={m.content} /> : null}
                          {m.id ? (
                            <>
                              <IconBtn label="Good reply" active={m.feedback === 1} onClick={() => void rate(i, 1)}>
                                <ThumbsUp className="h-4 w-4" />
                              </IconBtn>
                              <IconBtn label="Bad reply" active={m.feedback === -1} onClick={() => void rate(i, -1)}>
                                <ThumbsDown className="h-4 w-4" />
                              </IconBtn>
                            </>
                          ) : null}
                          {i === lastAssistant ? (
                            <IconBtn label="Retry" onClick={retry}>
                              <RotateCcw className="h-4 w-4" />
                            </IconBtn>
                          ) : null}
                          {m.model && m.model !== "Logic AI" && m.model !== "Logic Super Intelligence" && m.model !== MODEL_NAME ? <span className="ml-1.5 truncate font-mono text-[11px]">{m.model}</span> : null}
                        </div>
                      ) : null}
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="shrink-0 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-1 sm:px-4">
              <div className="mx-auto w-full max-w-3xl 2xl:max-w-[52rem]">{composer}</div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function IconBtn({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} aria-pressed={active} className={`grid h-8 w-8 place-items-center rounded-lg hover:bg-[var(--lit-cloud)] hover:text-[var(--lit-navy)] ${active ? "text-[var(--lit-blue)]" : ""}`}>
      {children}
    </button>
  );
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <IconBtn
      label={done ? "Copied" : "Copy"}
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
    >
      {done ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
    </IconBtn>
  );
}

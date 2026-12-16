"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Flag,
  GitBranch,
  Link2,
  Mail,
  MoreHorizontal,
  RotateCcw,
  Share,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  Waypoints,
} from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { RatingSheet } from "./RatingSheet";
import { speak, speechSupported, stopSpeaking } from "./speech";
import { SpeakingBar } from "./Waveform";

export type MsgSource = { label: string; snippet: string };
export type ActionMsg = {
  id?: string | null;
  content: string;
  model?: string | null;
  feedback?: number | null;
  sources?: MsgSource[] | null;
  trace?: string[] | null;
  created_at?: string | null;
};

const timeLabel = (iso?: string | null) => {
  const d = iso ? new Date(iso) : new Date();
  const today = new Date();
  const same = d.toDateString() === today.toDateString();
  const t = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).toUpperCase();
  return same ? `Today at ${t}` : `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" })} at ${t}`;
};

function Btn({ label, onClick, active, children }: { label: string; onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-black/[0.06] hover:text-[var(--lit-ink,#0F172A)] ${active ? "text-sky-600" : ""}`}
    >
      {children}
    </button>
  );
}

/**
 * The six actions under every reply: Copy · Share · Speak · 👍 · 👎 · More.
 */
export function MessageActions({
  msg,
  conversationId,
  isLast,
  onRetry,
  onFeedback,
  onBranched,
  voiceName,
}: {
  msg: ActionMsg;
  conversationId: string | null;
  isLast: boolean;
  onRetry: () => void;
  onFeedback: (value: 1 | -1 | null) => void;
  onBranched: (conversationId: string) => void;
  voiceName?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [rating, setRating] = useState<1 | -1 | null>(null);
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState<null | "share" | "sources" | "thinking" | "legal">(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => {
    if (speaking) stopSpeaking();
  }, [speaking]);

  useEffect(() => {
    if (!menu) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const copy = () => {
    void navigator.clipboard.writeText(msg.content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const toggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    void speak(msg.content, { voiceName, onEnd: () => setSpeaking(false) });
  };

  const thumbs = (v: 1 | -1) => {
    if (!msg.id) return;
    if (msg.feedback === v) {
      onFeedback(null);
      void fetch(`/api/logic/messages/${msg.id}/feedback`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value: null }) });
      return;
    }
    setRating(v);
  };

  const exportDoc = () => {
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Logic Super Intelligence</title></head><body style="font-family:Calibri,Arial,sans-serif;font-size:12pt;line-height:1.5">${msg.content
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/^### (.*)$/gm, "<h3>$1</h3>")
      .replace(/^## (.*)$/gm, "<h2>$1</h2>")
      .replace(/^# (.*)$/gm, "<h1>$1</h1>")
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\n/g, "<br>")}<p style="color:#64748B;font-size:9pt">From Logic Super Intelligence by Logic Intelligence Technologies</p></body></html>`;
    const blob = new Blob(["﻿", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `logic-reply-${new Date().toISOString().slice(0, 10)}.doc`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    setMenu(false);
  };

  const draftGmail = () => {
    const first = msg.content.split("\n").find((l) => l.trim()) ?? "";
    const subjectMatch = /^\s*\**subject\**\s*:\s*(.+)$/im.exec(msg.content);
    const subject = (subjectMatch?.[1] ?? first).replace(/[#*`]/g, "").trim().slice(0, 120);
    const bodyText = msg.content.replace(/^\s*\**subject\**\s*:.*$/im, "").replace(/```\w*\n?/g, "").replace(/[*#`]/g, "").trim().slice(0, 1800);
    window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`, "_blank", "noopener");
    setMenu(false);
  };

  const branch = async () => {
    setMenu(false);
    if (!conversationId || !msg.id) return;
    const res = await fetch("/api/logic/branch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId, messageId: msg.id }) });
    if (res.ok) onBranched(((await res.json()) as { conversationId: string }).conversationId);
  };

  const item = (icon: React.ReactNode, label: string, onClick: () => void, disabled = false) => (
    <button type="button" role="menuitem" disabled={disabled} onClick={onClick} className="flex w-full items-center gap-3.5 rounded-xl px-3 py-2.5 text-left text-[15px] text-[var(--lit-ink,#0F172A)] hover:bg-black/[0.05] disabled:opacity-40">
      <span className="grid h-5 w-5 place-items-center text-[var(--lit-ink,#0F172A)]">{icon}</span>
      {label}
    </button>
  );

  return (
    <>
      {speaking ? (
        <div className="mt-2">
          <SpeakingBar onStop={() => { stopSpeaking(); setSpeaking(false); }} />
        </div>
      ) : null}
      <div className="mt-1 flex flex-wrap items-center gap-0.5 text-[var(--lit-text-muted,#52677C)]">
        <Btn label={copied ? "Copied" : "Copy"} onClick={copy}>{copied ? <Check className="h-[18px] w-[18px]" /> : <Copy className="h-[18px] w-[18px]" />}</Btn>
        <Btn label="Share" onClick={() => setSheet("share")}><Share className="h-[18px] w-[18px]" /></Btn>
        {speechSupported() ? (
          <Btn label={speaking ? "Stop reading" : "Read aloud"} onClick={toggleSpeak} active={speaking}>
            {speaking ? <Square className="h-4 w-4 fill-current" /> : <Volume2 className="h-[18px] w-[18px]" />}
          </Btn>
        ) : null}
        {msg.id ? (
          <>
            <Btn label="Good reply" onClick={() => thumbs(1)} active={msg.feedback === 1}><ThumbsUp className={`h-[18px] w-[18px] ${msg.feedback === 1 ? "fill-current" : ""}`} /></Btn>
            <Btn label="Bad reply" onClick={() => thumbs(-1)} active={msg.feedback === -1}><ThumbsDown className={`h-[18px] w-[18px] ${msg.feedback === -1 ? "fill-current" : ""}`} /></Btn>
          </>
        ) : null}
        <div className="relative" ref={menuRef}>
          <Btn label="More" onClick={() => setMenu((v) => !v)} active={menu}><MoreHorizontal className="h-[18px] w-[18px]" /></Btn>
          {menu ? (
            <div role="menu" className="lit-popover lit-pop absolute bottom-[calc(100%+6px)] left-0 z-50 w-[min(300px,calc(100vw-32px))] rounded-[26px] p-2">
              <div className="px-3 pb-2 pt-2 text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
                <p>{timeLabel(msg.created_at)}</p>
                <p>Used {msg.model && msg.model !== "Logic Super Intelligence" ? msg.model : "Logic Opus 0.1"}</p>
              </div>
              {item(<GitBranch className="h-[18px] w-[18px]" />, "Branch in new chat", () => void branch(), !conversationId || !msg.id)}
              {item(<Link2 className="h-[18px] w-[18px]" />, "View sources", () => { setMenu(false); setSheet("sources"); })}
              {item(<Waypoints className="h-[18px] w-[18px]" />, "See thinking steps", () => { setMenu(false); setSheet("thinking"); })}
              {item(<Flag className="h-[18px] w-[18px]" />, "Report legal issue", () => { setMenu(false); setSheet("legal"); })}
              <div className="mx-3 my-1.5 h-px bg-black/10" />
              {item(<FileText className="h-[18px] w-[18px]" />, "Export to Docs", exportDoc)}
              {item(<Mail className="h-[18px] w-[18px]" />, "Draft in Gmail", draftGmail)}
              {isLast ? item(<RotateCcw className="h-[18px] w-[18px]" />, "Retry", () => { setMenu(false); onRetry(); }) : null}
            </div>
          ) : null}
        </div>
      </div>

      {rating && msg.id ? <RatingSheet messageId={msg.id} value={rating} onClose={() => setRating(null)} onSaved={() => onFeedback(rating)} /> : null}
      {sheet === "share" ? <ShareSheet conversationId={conversationId} onClose={() => setSheet(null)} /> : null}
      {sheet === "sources" ? (
        <GlassSheet title="Sources" onClose={() => setSheet(null)}>
          {msg.sources?.length ? (
            <ul className="space-y-3">
              {msg.sources.map((s, i) => (
                <li key={i} className="rounded-2xl bg-black/[0.04] p-4">
                  <p className="text-[14.5px] font-semibold text-[var(--lit-ink,#0F172A)]">{i + 1}. {s.label}</p>
                  <p className="mt-1 line-clamp-4 text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{s.snippet}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[14.5px] text-[var(--lit-text-muted,#52677C)]">This reply was written from the model&apos;s own knowledge and Logic Intelligence Technologies&apos; verified information. No live web sources were used.</p>
          )}
        </GlassSheet>
      ) : null}
      {sheet === "thinking" ? (
        <GlassSheet title="Thinking steps" onClose={() => setSheet(null)}>
          <ol className="relative ml-2 border-l-2 border-sky-200 pl-5">
            {(msg.trace?.length ? msg.trace : ["Read your message", "Checked Logic Intelligence Technologies knowledge", `Wrote the answer with ${msg.model ?? "Logic Opus 0.1"}`]).map((t, i) => (
              <li key={i} className="relative pb-4 text-[14.5px] text-[var(--lit-ink,#0F172A)]">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-sky-500" />
                {t}
              </li>
            ))}
          </ol>
          <p className="text-[12.5px] text-[var(--lit-text-muted,#52677C)]">A summary of the steps taken for this reply.</p>
        </GlassSheet>
      ) : null}
      {sheet === "legal" ? <LegalSheet messageId={msg.id ?? undefined} onClose={() => setSheet(null)} /> : null}
    </>
  );
}

function ShareSheet({ conversationId, onClose }: { conversationId: string | null; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "copied" | "error">("idle");
  const make = async () => {
    if (!conversationId) return setState("error");
    setState("busy");
    const res = await fetch("/api/logic/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId }) });
    if (!res.ok) return setState("error");
    const { url: u } = (await res.json()) as { url: string };
    setUrl(u);
    try {
      if (navigator.share) await navigator.share({ title: "Logic Super Intelligence chat", url: u });
      else await navigator.clipboard.writeText(u);
      setState("copied");
    } catch {
      setState("idle");
    }
  };
  return (
    <GlassSheet title="Share this chat" onClose={onClose}>
      <button type="button" onClick={() => void make()} disabled={state === "busy" || !conversationId} className="flex w-full items-center gap-4 rounded-[24px] bg-white/80 p-4 text-left ring-1 ring-black/5 hover:bg-white disabled:opacity-60">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-[18px] bg-gradient-to-br from-sky-400 via-indigo-500 to-violet-500 text-white shadow-md">
          <Share className="h-7 w-7" />
        </span>
        <span className="min-w-0">
          <span className="block text-[16px] font-semibold text-[var(--lit-ink,#0F172A)]">Share in one tap</span>
          <span className="block text-[14px] leading-snug text-[var(--lit-text-muted,#52677C)]">Allow others to view this chat and continue the conversation.</span>
        </span>
      </button>
      {url ? (
        <div className="mt-4 flex items-center gap-2 rounded-2xl bg-black/[0.05] p-2 pl-4">
          <span className="min-w-0 flex-1 truncate text-[13.5px] text-[var(--lit-ink,#0F172A)]">{url}</span>
          <button type="button" onClick={() => void navigator.clipboard.writeText(url).then(() => setState("copied"))} className="rounded-full bg-white px-4 py-2 text-[13px] font-semibold shadow-sm">
            {state === "copied" ? "Copied" : "Copy"}
          </button>
        </div>
      ) : null}
      {state === "error" ? <p className="mt-3 text-[13px] text-red-700">{conversationId ? "Could not create the link. Please try again." : "Turn on chat history to share chats."}</p> : null}
      <p className="mt-4 text-[12.5px] leading-snug text-[var(--lit-text-muted,#52677C)]">Anyone with the link can read this chat. You can turn links off at any time in Settings › Public links.</p>
    </GlassSheet>
  );
}

function LegalSheet({ messageId, onClose }: { messageId?: string; onClose: () => void }) {
  const [reason, setReason] = useState("Copyright or trademark");
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const send = async () => {
    setState("busy");
    const res = await fetch("/api/logic/legal-report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messageId, reason, details }) });
    setState(res.ok ? "sent" : "error");
  };
  return (
    <GlassSheet title="Report legal issue" onClose={onClose}>
      {state === "sent" ? (
        <p className="rounded-2xl bg-emerald-50 p-4 text-[14.5px] text-emerald-900">Thank you. Our team will review this report and reply by email.</p>
      ) : (
        <>
          <label className="block text-[13px] font-semibold text-[var(--lit-ink,#0F172A)]" htmlFor="legal-reason">What kind of issue?</label>
          <select id="legal-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1.5 w-full rounded-2xl bg-black/[0.05] px-4 py-3 text-[15px] outline-none">
            {["Copyright or trademark", "Privacy or personal data", "Defamation", "Illegal content", "Other legal issue"].map((r) => <option key={r}>{r}</option>)}
          </select>
          <textarea value={details} onChange={(e) => setDetails(e.target.value.slice(0, 4000))} rows={5} placeholder="Describe the issue" className="mt-3 block w-full resize-none rounded-[22px] bg-black/[0.05] px-4 py-3 text-[15px] outline-none" aria-label="Details" />
          {state === "error" ? <p className="mt-2 text-[13px] text-red-700">Could not send. Please add a few more details and try again.</p> : null}
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={() => void send()} disabled={state === "busy" || details.trim().length < 5} className="rounded-full bg-sky-300 px-7 py-3 text-[15px] font-semibold text-sky-950 hover:bg-sky-400 disabled:opacity-50">
              {state === "busy" ? "Sending…" : "Send report"}
            </button>
          </div>
        </>
      )}
    </GlassSheet>
  );
}

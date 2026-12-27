"use client";

import { sendChange } from "@/lib/ui/send-change";
import { toast } from "sonner";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Flag,
  GitBranch,
  Link2,
  Loader2,
  Mail,
  MoreHorizontal,
  PenSquare,
  RotateCcw,
  Share,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Volume2,
  Waypoints,
} from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { LogicMarkdown } from "./LogicMarkdown";
import { RatingSheet } from "./RatingSheet";
import { triggerServerDocumentDownload } from "./DocumentArtifactCard";
import { documentTitle } from "./document-title";
import { speak, speechSupported, stopSpeaking } from "./speech";
import { SpeakingBar } from "./Waveform";
import { triggerSensory } from "@/lib/sensory/useSensory";

export type MsgSource = { label: string; snippet: string; url?: string };
export type ActionMsg = {
  id?: string | null;
  content: string;
  model?: string | null;
  mode?: "default" | "deep" | "guided" | "canvas" | null;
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
  neuralTts = false,
  theme = "light",
}: {
  msg: ActionMsg;
  conversationId: string | null;
  isLast: boolean;
  onRetry: () => void;
  onFeedback: (value: 1 | -1 | null) => void;
  onBranched: (conversationId: string) => void;
  voiceName?: string;
  neuralTts?: boolean;
  theme?: "light" | "dark";
}) {
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [remainingSec, setRemainingSec] = useState(0);
  const [rating, setRating] = useState<1 | -1 | null>(null);
  const [menu, setMenu] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const [sheet, setSheet] = useState<null | "share" | "sources" | "thinking" | "legal" | "canvas">(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleMenu = () => {
    if (!menu && typeof window !== "undefined") {
      const rect = menuRef.current?.getBoundingClientRect();
      setAlignRight(rect ? rect.left + 312 > window.innerWidth - 12 : false);
    }
    setMenu((v) => !v);
  };

  useEffect(() => () => {
    stopSpeaking();
  }, []);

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
      triggerSensory("copy_success");
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const toggleSpeak = () => {
    if (speaking) {
      triggerSensory("voice_end");
      stopSpeaking();
      setSpeaking(false);
      setRemainingSec(0);
      return;
    }
    triggerSensory("voice_start");
    setSpeaking(true);
    void speak(msg.content, {
      voiceName,
      neuralTts,
      onProgress: (p) => setRemainingSec(p.remainingSec),
      onEnd: () => {
        triggerSensory("voice_end");
        setSpeaking(false);
        setRemainingSec(0);
      },
    });
  };

  const thumbs = (v: 1 | -1) => {
    if (!msg.id) return;
    triggerSensory("reaction");
    if (msg.feedback === v) {
      onFeedback(null);
      void sendChange(`/api/logic/messages/${msg.id}/feedback`, "POST", { value: null }).then((saved) => { if (!saved) onFeedback(v); });
      return;
    }
    setRating(v);
  };

  const exportDoc = async (format: "docx" | "pdf" | "md" = "docx") => {
    setMenu(false);
    const title = documentTitle(msg.content);
    const res = await triggerServerDocumentDownload({ format, title, content: msg.content });
    if (res.ok) triggerSensory("download_ready");
    else toast.error(res.error ?? "The document could not be created. Please try again.");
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
    else toast.error("The new chat could not be created. Please try again.");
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
          <SpeakingBar remainingSec={remainingSec} onStop={() => { stopSpeaking(); setSpeaking(false); setRemainingSec(0); }} />
        </div>
      ) : null}
      <div className="mt-1 flex flex-wrap items-center gap-0.5 text-[var(--lit-text-muted,#52677C)]">
        <Btn label={copied ? "Copied" : "Copy"} onClick={copy}>{copied ? <Check className="h-[18px] w-[18px]" /> : <Copy className="h-[18px] w-[18px]" />}</Btn>
        <button
          type="button"
          onClick={() => setSheet("share")}
          aria-label="Share"
          title="Share"
          className="group grid h-9 w-9 place-items-center rounded-full transition-all duration-200 hover:scale-105 hover:bg-sky-50 hover:text-sky-600 active:scale-95"
        >
          <Share className="h-[18px] w-[18px] transition-transform duration-200 group-hover:-translate-y-0.5" />
        </button>
        {msg.mode === "canvas" ? (
          <button
            type="button"
            onClick={() => setSheet("canvas")}
            className="mx-0.5 inline-flex h-8 items-center gap-1.5 rounded-full bg-sky-50 px-3 text-[12.5px] font-semibold text-sky-700 ring-1 ring-sky-200/80 transition-all hover:bg-sky-100"
          >
            <PenSquare className="h-3.5 w-3.5" />
            Canvas
          </button>
        ) : null}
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
          <Btn label="More" onClick={toggleMenu} active={menu}><MoreHorizontal className="h-[18px] w-[18px]" /></Btn>
          {menu ? (
            <>
              <button
                type="button"
                aria-label="Close menu"
                tabIndex={-1}
                onClick={() => setMenu(false)}
                className="fixed inset-0 z-[75] bg-[#0B2545]/25 backdrop-blur-[1px] sm:hidden"
              />
              <div
                role="menu"
                className={`lit-popover lit-sheet sm:lit-pop fixed inset-x-3 bottom-[max(14px,env(safe-area-inset-bottom))] z-[80] mx-auto max-h-[75dvh] w-auto max-w-[360px] overflow-y-auto overscroll-contain rounded-[26px] p-2 sm:absolute sm:inset-x-auto sm:bottom-[calc(100%+6px)] sm:z-50 sm:mx-0 sm:w-[300px] sm:max-w-[calc(100vw-24px)] ${
                  alignRight ? "sm:right-0 sm:left-auto sm:origin-bottom-right" : "sm:left-0 sm:right-auto"
                }`}
              >
                <div className="px-3 pb-2 pt-2 text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
                  <p>{timeLabel(msg.created_at)}</p>
                  <p>Used {msg.model && msg.model !== "Logic Super Intelligence" ? msg.model : "Logic Swift 1.0"}</p>
                </div>
                {item(<PenSquare className="h-[18px] w-[18px]" />, "Open in Canvas", () => { setMenu(false); setSheet("canvas"); })}
                {item(<GitBranch className="h-[18px] w-[18px]" />, "Branch in new chat", () => void branch(), !conversationId || !msg.id)}
                {item(<Link2 className="h-[18px] w-[18px]" />, "View sources", () => { setMenu(false); setSheet("sources"); })}
                {item(<Waypoints className="h-[18px] w-[18px]" />, "See thinking steps", () => { setMenu(false); setSheet("thinking"); })}
                {item(<Flag className="h-[18px] w-[18px]" />, "Report legal issue", () => { setMenu(false); setSheet("legal"); })}
                <div className="mx-3 my-1.5 h-px bg-black/10" />
                {item(<FileText className="h-[18px] w-[18px]" />, "Export as Word (.docx)", () => void exportDoc("docx"))}
                {item(<Download className="h-[18px] w-[18px]" />, "Export as PDF (.pdf)", () => void exportDoc("pdf"))}
                {item(<Mail className="h-[18px] w-[18px]" />, "Draft in Gmail", draftGmail)}
                {isLast ? item(<RotateCcw className="h-[18px] w-[18px]" />, "Retry", () => { setMenu(false); onRetry(); }) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {rating && msg.id ? <RatingSheet messageId={msg.id} value={rating} theme={theme} onClose={() => setRating(null)} onSaved={() => onFeedback(rating)} /> : null}
      {sheet === "share" ? <ShareSheet conversationId={conversationId} preview={msg.content} theme={theme} onClose={() => setSheet(null)} /> : null}
      {sheet === "canvas" ? <CanvasSheet content={msg.content} theme={theme} onExportDoc={exportDoc} onClose={() => setSheet(null)} /> : null}
      {sheet === "sources" ? (
        <GlassSheet title="Sources" theme={theme} onClose={() => setSheet(null)}>
          {msg.sources?.length ? (
            <ul className="space-y-3">
              {msg.sources.map((s, i) => {
                const safeHref = s.url && /^https?:\/\//i.test(s.url) ? s.url : null;
                let host = "";
                if (safeHref) {
                  try {
                    host = new URL(safeHref).hostname.replace(/^www\./, "");
                  } catch {
                    host = "";
                  }
                }
                return (
                  <li key={i} className="rounded-2xl bg-black/[0.04] p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[14.5px] font-semibold text-[var(--lit-ink,#0F172A)]">{i + 1}. {s.label}</p>
                      {safeHref ? (
                        <a
                          href={safeHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 hover:underline"
                        >
                          {host || "Link"} <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-4 text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{s.snippet}</p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[14.5px] text-[var(--lit-text-muted,#52677C)]">This reply was written from the model&apos;s own knowledge and Logic&nbsp;Intelligence&nbsp;Technologies&apos; verified information. No live web sources were used.</p>
          )}
        </GlassSheet>
      ) : null}
      {sheet === "thinking" ? (
        <GlassSheet title="Thinking steps" theme={theme} onClose={() => setSheet(null)}>
          <ol className="relative ml-2 border-l-2 border-sky-200 pl-5">
            {(msg.trace?.length ? msg.trace : ["No steps were recorded for this reply."]).map((t, i) => (
              <li key={i} className="relative pb-4 text-[14.5px] text-[var(--lit-ink,#0F172A)]">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-sky-500" />
                {t}
              </li>
            ))}
          </ol>
          <p className="text-[12.5px] text-[var(--lit-text-muted,#52677C)]">A summary of the steps taken for this reply.</p>
        </GlassSheet>
      ) : null}
      {sheet === "legal" ? <LegalSheet messageId={msg.id ?? undefined} theme={theme} onClose={() => setSheet(null)} /> : null}
    </>
  );
}

function ShareSheet({ conversationId, preview, theme, onClose }: { conversationId: string | null; preview: string; theme?: "light" | "dark"; onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "copied" | "text_copied" | "error">("idle");

  const make = async () => {
    if (!conversationId) return setState("error");
    setState("busy");
    try {
      const res = await fetch("/api/logic/shares", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversationId }) });
      if (!res.ok) return setState("error");
      const { url: u } = (await res.json()) as { url: string };
      setUrl(u);
      try {
        if (navigator.share) await navigator.share({ title: "Logic Super Intelligence chat", url: u });
        else await navigator.clipboard.writeText(u);
        setState("copied");
      } catch {
        await navigator.clipboard.writeText(u).catch(() => undefined);
        setState("copied");
      }
    } catch {
      setState("error");
    }
  };

  const copySnippet = () => {
    void navigator.clipboard.writeText(preview).then(() => {
      setState("text_copied");
      setTimeout(() => setState((s) => (s === "text_copied" ? "idle" : s)), 1800);
    });
  };

  return (
    <GlassSheet title="Share this chat" theme={theme} onClose={onClose}>
      <button
        type="button"
        onClick={() => void make()}
        disabled={state === "busy" || !conversationId}
        className="group relative flex w-full items-center gap-4 overflow-hidden rounded-[24px] border border-sky-200/70 bg-gradient-to-br from-sky-50/90 via-white to-indigo-50/70 p-4 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] disabled:opacity-60"
      >
        <span
          className={`grid h-16 w-16 shrink-0 place-items-center rounded-[20px] bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-600 text-white shadow-lg transition-transform duration-300 group-hover:scale-105 ${
            state === "busy" ? "animate-pulse" : state === "copied" ? "from-emerald-400 via-teal-500 to-sky-500" : "lit-share-orb"
          }`}
        >
          {state === "busy" ? <Loader2 className="h-7 w-7 animate-spin" /> : state === "copied" ? <Check className="h-7 w-7" /> : <Share className="h-7 w-7" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[16px] font-semibold text-[var(--lit-ink,#0F172A)]">
            {state === "busy" ? "Creating live share link…" : state === "copied" ? "Link ready & copied!" : "Share in one tap"}
            <Sparkles className="h-4 w-4 text-sky-500 transition-transform duration-300 group-hover:rotate-12" />
          </span>
          <span className="mt-0.5 block text-[13.5px] leading-snug text-[var(--lit-text-muted,#52677C)]">
            Allow others to view this chat and continue the conversation.
          </span>
        </span>
      </button>

      {url ? (
        <div className="lit-share-reveal mt-4 flex items-center gap-2 rounded-2xl border border-sky-200/70 bg-sky-50/70 p-2 pl-3.5">
          <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-[var(--lit-ink,#0F172A)]">{url}</span>
          <button
            type="button"
            onClick={() => void navigator.clipboard.writeText(url).then(() => setState("copied"))}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0EA5E9] px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#0284C7]"
          >
            {state === "copied" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {state === "copied" ? "Copied" : "Copy"}
          </button>
        </div>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-black/[0.03] px-3.5 py-2.5">
        <span className="min-w-0 flex-1 truncate text-[13px] text-[var(--lit-text-muted,#52677C)]">
          Or share just this reply ({preview.length.toLocaleString()} chars)
        </span>
        <button
          type="button"
          onClick={copySnippet}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--lit-ink,#0F172A)] ring-1 ring-black/10 hover:bg-black/[0.04]"
        >
          {state === "text_copied" ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          {state === "text_copied" ? "Copied reply" : "Copy reply"}
        </button>
      </div>

      {state === "error" ? (
        <p className="mt-3 text-[13px] text-red-700">
          {conversationId ? "Could not create the link. Please try again." : "Turn on chat history in Settings to create public links, or use Copy reply above."}
        </p>
      ) : null}
      <p className="mt-4 text-[12.5px] leading-snug text-[var(--lit-text-muted,#52677C)]">
        Anyone with the link can read this chat. You can turn links off at any time in Settings › Public links.
      </p>
    </GlassSheet>
  );
}

function CanvasSheet({
  content,
  theme,
  onExportDoc,
  onClose,
}: {
  content: string;
  theme?: "light" | "dark";
  onExportDoc: (format: "docx" | "pdf" | "md") => void | Promise<void>;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"preview" | "raw">("preview");
  const [copied, setCopied] = useState(false);

  const downloadMd = () => {
    void onExportDoc("md");
  };

  return (
    <GlassSheet title="Canvas Deliverable" theme={theme} onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full bg-black/[0.05] p-1 text-[13px] font-medium">
          <button
            type="button"
            onClick={() => setTab("preview")}
            className={`rounded-full px-3.5 py-1 transition-colors ${tab === "preview" ? "bg-[var(--lit-pill-active-bg,#FFFFFF)] text-[var(--lit-pill-active-fg,#0F172A)] shadow-sm" : "text-[var(--lit-text-muted,#52677C)]"}`}
          >
            Preview
          </button>
          <button
            type="button"
            onClick={() => setTab("raw")}
            className={`rounded-full px-3.5 py-1 transition-colors ${tab === "raw" ? "bg-[var(--lit-pill-active-bg,#FFFFFF)] text-[var(--lit-pill-active-fg,#0F172A)] shadow-sm" : "text-[var(--lit-text-muted,#52677C)]"}`}
          >
            Markdown
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard.writeText(content).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--lit-ink,#0F172A)] hover:bg-black/[0.09]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            onClick={downloadMd}
            className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--lit-ink,#0F172A)] hover:bg-black/[0.09]"
          >
            <Download className="h-3.5 w-3.5" />
            .md
          </button>
          <button
            type="button"
            onClick={() => void onExportDoc("pdf")}
            className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--lit-ink,#0F172A)] hover:bg-black/[0.09]"
          >
            <Download className="h-3.5 w-3.5" />
            .pdf
          </button>
          <button
            type="button"
            onClick={() => void onExportDoc("docx")}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0EA5E9] px-3.5 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#0284C7]"
          >
            <FileText className="h-3.5 w-3.5" />
            Word (.docx)
          </button>
        </div>
      </div>
      <div className="rounded-[20px] border border-black/10 bg-[var(--lit-white,#FFFFFF)] p-4 sm:p-5">
        {tab === "preview" ? (
          <LogicMarkdown content={content} />
        ) : (
          <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-[13px] leading-relaxed text-[var(--lit-ink,#0F172A)]">
            {content}
          </pre>
        )}
      </div>
    </GlassSheet>
  );
}

function LegalSheet({ messageId, theme, onClose }: { messageId?: string; theme?: "light" | "dark"; onClose: () => void }) {
  const [reason, setReason] = useState("Copyright or trademark");
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  const send = async () => {
    setState("busy");
    const res = await fetch("/api/logic/legal-report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messageId, reason, details }) });
    setState(res.ok ? "sent" : "error");
  };
  return (
    <GlassSheet title="Report legal issue" theme={theme} onClose={onClose}>
      {state === "sent" ? (
        <p className="rounded-2xl bg-emerald-50 p-4 text-[14.5px] text-emerald-900">Thank you. Our team will review this report and reply by email.</p>
      ) : (
        <>
          <label className="block text-[13px] font-semibold text-[var(--lit-ink,#0F172A)]" htmlFor="legal-reason">What kind of issue?</label>
          <select id="legal-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="lit-field mt-1.5 w-full rounded-2xl px-4 py-3 text-[15px] outline-none">
            {["Copyright or trademark", "Privacy or personal data", "Defamation", "Illegal content", "Other legal issue"].map((r) => <option key={r}>{r}</option>)}
          </select>
          <textarea value={details} onChange={(e) => setDetails(e.target.value.slice(0, 4000))} rows={5} placeholder="Describe the issue" className="lit-field mt-3 block w-full resize-none rounded-[20px] px-4 py-3 text-[15px] outline-none" aria-label="Details" />
          {state === "error" ? <p className="mt-2 text-[13px] text-red-700">Could not send. Please add a few more details and try again.</p> : null}
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={() => void send()} disabled={state === "busy" || details.trim().length < 5} className="rounded-full bg-[#0EA5E9] px-7 py-2.5 text-[15px] font-semibold text-white hover:bg-[#0284C7] disabled:opacity-50">
              {state === "busy" ? "Sending…" : "Send report"}
            </button>
          </div>
        </>
      )}
    </GlassSheet>
  );
}

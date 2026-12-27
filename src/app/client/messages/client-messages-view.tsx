"use client";

import { errorText } from "@/lib/ui/error-text";
import { adminButton } from "@/components/portal/ui";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getClientSupabase } from "@/lib/supabase/client";
import {
  Send,
  Sparkles,
  ShieldCheck,
  Calendar,
  CheckCircle2,
  Headphones,
  User,
  AlertCircle,
  MessageSquare,
  RefreshCw,
} from "lucide-react";
import type { ClientChatMessage } from "@/lib/client-portal/messages";

interface Props {
  userEmail: string;
  threadId?: string;
  initialMessages?: ClientChatMessage[];
}

/** Beginnings of a message. They are put into the field, so that nothing is sent by accident. */
const PROMPT_SUGGESTIONS = [
  "What is the current status of my project?",
  "Can we have a call this week?",
  "When can I see the next preview?",
  "I have a question about my invoice.",
];

export default function ClientMessagesView({ userEmail, threadId: knownThread, initialMessages = [] }: Props) {
  const [threadId, setThreadId] = useState(knownThread);
  const [messages, setMessages] = useState<ClientChatMessage[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [liveMode, setLiveMode] = useState<"realtime" | "fallback">("realtime");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const refreshMessages = useCallback(async () => {
    setIsRefreshing(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/client/messages", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.messages)) {
          setMessages(data.messages);
          setThreadId(data.threadId);
          return;
        }
      }
      setErrorMsg("The messages could not be loaded. Please try again.");
    } catch {
      setErrorMsg("The messages could not be loaded. Please check your connection.");
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  // Subscribe to Supabase Realtime WebSockets; fall back to bounded exponential-backoff
  // polling ONLY if the WebSocket channel drops or errors.
  useEffect(() => {
    if (!threadId) return;
    const supabase = getClientSupabase();
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let backoffMs = 15_000;
    let cancelled = false;

    const scheduleFallback = () => {
      if (cancelled || fallbackTimer) return;
      setLiveMode("fallback");
      fallbackTimer = setTimeout(async () => {
        fallbackTimer = null;
        if (cancelled) return;
        await refreshMessages();
        backoffMs = Math.min(backoffMs * 2, 120_000);
        scheduleFallback();
      }, backoffMs);
    };

    const channel = supabase
      .channel(`client-thread-${threadId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "conversation_messages",
          filter: `thread_id=eq.${threadId}`,
        },
        () => {
          void refreshMessages();
        },
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setLiveMode("realtime");
          backoffMs = 15_000;
          if (fallbackTimer) {
            clearTimeout(fallbackTimer);
            fallbackTimer = null;
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          scheduleFallback();
        }
      });

    return () => {
      cancelled = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      void supabase.removeChannel(channel);
    };
  }, [threadId, refreshMessages]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isSending) return;

    setIsSending(true);
    setErrorMsg(null);
    setFeedback(null);

    try {
      const res = await fetch("/api/client/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: text,
          senderName: userEmail,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Your message could not be sent. Please try again.");
      }

      setMessages((prev) => [...prev, data.message]);
      setInput("");
      if (!threadId) void refreshMessages(); // The first message opens the conversation: from now on answers appear at once.
      setFeedback("Your message has been sent.");
      setTimeout(() => setFeedback(null), 4000);
    } catch (err: any) {
      console.error("Message send error:", err);
      setErrorMsg(errorText(err, "Your message could not be sent. Please try again."));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Architect Presence & SLA Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 p-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative">
              <div className="w-11 h-11 rounded-2xl bg-teal-50 text-[var(--lit-teal,#1FA9A2)] border border-teal-200 flex items-center justify-center font-bold text-sm">
                LIT
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-[var(--lit-navy,#0B2545)] font-poppins">
                  Your project team
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Messages
                </span>
              </div>
              <p className="text-xs text-[var(--lit-text-muted,#52677C)] mt-0.5">
                Logic&nbsp;Intelligence&nbsp;Technologies, Coimbatore
              </p>
            </div>
          </div>

          <div className="hidden sm:block text-right">
            <span className="text-[11px] font-mono uppercase text-[var(--lit-text-muted,#52677C)] block">
              Usual reply
            </span>
            <span className="text-xs font-bold text-[var(--lit-navy,#0B2545)] font-mono">
              Next Business Day
            </span>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono uppercase text-[var(--lit-text-muted,#52677C)] block">
              Connection
            </span>
            <span className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 mt-0.5 font-mono">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Encrypted</span>
            </span>
          </div>
          <Link
            href="/book-consultation"
            className={adminButton("primary", "sm")}
          >
            <Calendar className="w-3.5 h-3.5 text-cyan-300" />
            <span>Book Call</span>
          </Link>
        </div>
      </div>

      {/* Main Chat Thread Card */}
      <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-sm flex flex-col h-[560px] overflow-hidden">
        {/* Chat Thread Header */}
        <div className="p-4 sm:px-6 border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]/60 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-teal-600" />
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--lit-navy,#0B2545)] font-mono">
              Conversation
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={refreshMessages}
              disabled={isRefreshing}
              className="text-xs text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)] flex items-center gap-1 font-mono transition-colors"
              title="Refresh messages"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-teal-600" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <span className="text-[11px] text-[var(--lit-text-muted,#52677C)] font-mono">
              {liveMode === "realtime" ? "Live" : "Reconnecting"}
            </span>
          </div>
        </div>

        {/* Message Feed */}
        <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-[var(--lit-text-muted,#52677C)] space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300" />
              <p className="text-xs font-semibold text-[var(--lit-navy,#0B2545)]">
                No messages yet
              </p>
              <p className="text-[11px] max-w-sm">
                Write your question or your wish below. Our team answers within 1 business day.
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const isTeam = m.sender === "team" || m.sender === "system";
              return (
                <div
                  key={m.id}
                  className={`flex items-start gap-3 ${isTeam ? "" : "flex-row-reverse"}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                      isTeam
                        ? "bg-teal-50 text-[var(--lit-teal,#1FA9A2)] border border-teal-200"
                        : "bg-slate-100 text-[var(--lit-navy,#0B2545)] border border-slate-300"
                    }`}
                  >
                    {isTeam ? "LIT" : <User className="w-4 h-4 text-[var(--lit-navy,#0B2545)]" />}
                  </div>

                  <div
                    className={`max-w-lg space-y-1 ${
                      isTeam ? "items-start" : "items-end text-right"
                    }`}
                  >
                    <div className="flex items-center gap-2 text-[11px] text-[var(--lit-text-muted,#52677C)]">
                      <span className="font-bold text-[var(--lit-navy,#0B2545)]">
                        {m.senderName}
                      </span>
                      {m.role && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-slate-100 text-slate-600 border border-slate-200">
                          {m.role}
                        </span>
                      )}
                      <span className="text-[10px] font-mono">{m.timestamp}</span>
                      {m.status && !isTeam && (
                        <span className="text-[9px] font-mono text-emerald-600 uppercase">
                          ✓ {m.status}
                        </span>
                      )}
                    </div>

                    <div
                      className={`p-4 rounded-2xl text-xs leading-relaxed text-left ${
                        isTeam
                          ? "bg-[var(--lit-cloud,#F7F9FC)] border border-[var(--lit-border-light,#DFE7EF)] text-[var(--lit-ink,#121826)] shadow-2xs"
                          : "bg-[var(--lit-navy,#0B2545)] text-white shadow-2xs"
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Prompt Suggestions Bar */}
        <div className="px-5 py-2.5 border-t border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]/40 overflow-x-auto flex items-center gap-2">
          <span className="text-[10px] uppercase font-mono font-bold text-[var(--lit-text-muted,#52677C)] shrink-0 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-teal-600" />
            <span>Examples:</span>
          </span>
          {PROMPT_SUGGESTIONS.map((prompt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setInput(prompt)}
              disabled={isSending}
              className="px-2.5 py-1 rounded-lg bg-white border border-[var(--lit-border-light,#DFE7EF)] hover:border-teal-300 text-[11px] text-[var(--lit-navy,#0B2545)] whitespace-nowrap transition-colors shadow-2xs disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input & Dispatch Strip */}
        <div className="p-4 border-t border-[var(--lit-border-light,#DFE7EF)] bg-white space-y-2">
          {feedback && (
            <p className="text-[11px] text-teal-700 font-mono flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
              <span>{feedback}</span>
            </p>
          )}

          {errorMsg && (
            <p className="text-[11px] text-red-600 font-mono flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-red-500" />
              <span>{errorMsg}</span>
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a message or architectural question for the solutions engineer..."
              className="flex-1 bg-[var(--lit-cloud,#F7F9FC)] border border-[var(--lit-border-light,#DFE7EF)] focus:border-teal-500 rounded-xl px-4 py-2.5 text-xs text-[var(--lit-ink,#121826)] placeholder:text-[var(--lit-text-muted,#52677C)] focus:outline-none transition-all"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              className={adminButton("primary", "md", "shrink-0")}
            >
              <Send className="w-3.5 h-3.5 text-cyan-300" />
              <span>{isSending ? "Sending..." : "Send"}</span>
            </button>
          </form>
        </div>
      </div>

      {/* SLA & Support Escalation Notice */}
      <div className="p-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs text-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Headphones className="w-4 h-4 text-teal-600" />
            <h4 className="font-bold text-[var(--lit-navy,#0B2545)] font-poppins">
              Need Formal Ticket Escalation or Severity-1 Support?
            </h4>
          </div>
          <p className="text-[var(--lit-text-muted,#52677C)]">
            For production regressions, formal change requests, or contractual SLA tracking, please open an issue in the Support Desk.
          </p>
        </div>
        <Link
          href="/client/support"
          className={adminButton("secondary", "md", "shrink-0")}
        >
          <span>Open Support Desk</span>
        </Link>
      </div>
    </div>
  );
}

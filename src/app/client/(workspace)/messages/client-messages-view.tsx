"use client";

import { errorText } from "@/lib/ui/error-text";
import { adminButton } from "@/components/portal/ui";
import { useCallback, useEffect, useState } from "react";
import { getClientSupabase } from "@/lib/supabase/client";
import { RefreshCw, Send } from "lucide-react";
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
    <div role="region" aria-label="Conversation" className="flex h-[min(680px,calc(100dvh-240px))] min-h-[420px] flex-col overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-2 sm:px-5">
        <p className="text-xs text-[var(--lit-text-muted,#52677C)]">{liveMode === "realtime" ? "New answers appear by themselves." : "The connection is coming back."}</p>
        <button type="button" onClick={() => void refreshMessages()} disabled={isRefreshing} className={adminButton("ghost", "sm", "min-h-11")}><RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} aria-hidden />Refresh</button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
        {messages.length ? messages.map((m) => {
          const ours = m.sender !== "client";
          return (
            <div key={m.id} className={`flex flex-col ${ours ? "items-start" : "items-end"}`}>
              <p className="mb-1 text-xs text-[var(--lit-text-muted,#52677C)]"><span className="font-semibold text-[var(--lit-navy,#0B2545)]">{ours ? m.senderName : "You"}</span>, {m.timestamp}</p>
              <p className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed [overflow-wrap:anywhere] sm:max-w-lg ${ours ? "border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[var(--lit-ink,#121826)]" : "bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)]"}`}>{m.content}</p>
            </div>
          );
        }) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">No messages yet. What do you want to know?</p>
            <ul className="grid w-full max-w-xl auto-rows-fr gap-2 sm:grid-cols-2">{PROMPT_SUGGESTIONS.map((p) => <li key={p}><button type="button" onClick={() => setInput(p)} className={adminButton("secondary", "md", "h-full min-h-12 w-full !whitespace-normal")}>{p}</button></li>)}</ul>
          </div>
        )}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void handleSend(); }} className="border-t border-[var(--lit-border-light,#DFE7EF)] p-4 sm:p-5">
        {feedback ? <p role="status" className="mb-2 text-sm text-emerald-700">{feedback}</p> : null}
        {errorMsg ? <p role="alert" className="mb-2 text-sm text-red-700">{errorMsg}</p> : null}
        <div className="flex gap-2">
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Your message" placeholder="Your message" className="h-12 min-w-0 flex-1 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-4 text-[15px] text-[var(--lit-ink,#121826)] placeholder:text-[var(--lit-text-muted,#52677C)] focus:border-[#1565C0] focus:outline-none focus:ring-2 focus:ring-[#1565C0]/20" />
          <button type="submit" disabled={!input.trim() || isSending} aria-busy={isSending} className={adminButton("primary", "md", "h-12 shrink-0")}>{isSending ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}Send</button>
        </div>
      </form>
    </div>
  );
}

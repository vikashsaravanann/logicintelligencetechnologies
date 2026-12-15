"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  X,
  Send,
  RotateCcw,
  Sparkles,
  Zap,
  Building2,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Check,
  ChevronRight,
  Headphones,
  Calendar,
  Layers,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { COMPANY } from "@/config/company";
import { MarkdownMessage } from "@/components/ai/markdown-message";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  timestamp?: string;
  citations?: string[];
};

const STARTER_PROMPTS = [
  {
    label: "🏥 Health Care Clinical OS",
    prompt: "Tell me about Health Care and how the clinical telemetry platform works.",
    icon: Building2,
  },
  {
    label: "🎙️ Logic Voice & Telephony Architecture",
    prompt: "What is Logic Voice and how does it keep me in control?",
    icon: ShieldCheck,
  },
  {
    label: "💼 Architecture Packages & Pricing",
    prompt: "What packages and engineering tiers are available for new software systems?",
    icon: Zap,
  },
  {
    label: "📅 Book a ₹49 Consultation",
    prompt: "How do I book a paid ₹49 consultation?",
    icon: Sparkles,
  },
];

const INITIAL_GREETING: ChatMessage = {
  role: "assistant",
  content: "Hello! How may I assist you today?",
  timestamp: "Just now",
};

function formatTime(): string {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function SupportChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_GREETING]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [showHandoffModal, setShowHandoffModal] = useState(false);
  const [handoffName, setHandoffName] = useState("");
  const [handoffContact, setHandoffContact] = useState("");
  const [handoffNotes, setHandoffNotes] = useState("");
  const [handoffSubmitted, setHandoffSubmitted] = useState(false);
  const [handoffSubmitting, setHandoffSubmitting] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading, open, scrollToBottom]);

  useEffect(() => {
    if (open && textareaRef.current) {
      setTimeout(() => textareaRef.current?.focus({ preventScroll: true }), 150);
    }
  }, [open]);

  // Full-screen chat: freeze the page behind it. position:fixed on <body> is the
  // only lock iOS Safari respects; the scroll position is restored on close.
  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY;
    const prev = {
      position: body.style.position,
      top: body.style.top,
      left: body.style.left,
      right: body.style.right,
      width: body.style.width,
      overflow: body.style.overflow,
      overscroll: html.style.overscrollBehavior,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.width = prev.width;
      body.style.overflow = prev.overflow;
      html.style.overscrollBehavior = prev.overscroll;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleResetChat = () => {
    setMessages([{ ...INITIAL_GREETING, timestamp: formatTime() }]);
    setInput("");
  };

  async function handleSend(textToSend?: string) {
    const messageText = (textToSend ?? input).trim();
    if (!messageText || loading) return;

    const userMsg: ChatMessage = {
      role: "user",
      content: messageText,
      timestamp: formatTime(),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const historyPayload = newMessages
        .filter((m) => m !== INITIAL_GREETING && m.content !== INITIAL_GREETING.content && m.content)
        .slice(-12)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: historyPayload,
          stream: false,
        }),
        signal: AbortSignal.timeout(20000),
      });

      const data = await res.json().catch(() => ({}));

      if (data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.reply,
            timestamp: formatTime(),
          },
        ]);
      } else if (data.error) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `Notice: ${data.error}. You can also connect directly with our engineering desk at **${COMPANY.email}**.`,
            timestamp: formatTime(),
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `Thank you for reaching out. Please connect directly with our systems engineering team at **${COMPANY.email}** or schedule an architecture consultation at **${COMPANY.websiteUrl}/book-consultation**.`,
            timestamp: formatTime(),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `We experienced a brief network timeout. Please connect with our team directly at **${COMPANY.email}** or try asking again.`,
          timestamp: formatTime(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <>
      {/* Floating Launcher Button - Exact size of WhatsApp Button */}
      {!open && (
      <motion.button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close LOGIC AI Assistant" : "Open LOGIC AI Assistant"}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className={`lit-floating-action fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[60] w-11 h-11 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shadow-lg transition-transform hover:scale-105 cursor-pointer focus:outline-none focus:ring-2 focus:ring-cyan-400 ${
          open
            ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white border border-cyan-400/50 shadow-cyan-500/40 p-0"
            : "bg-[#081328] border-2 border-cyan-400/80 shadow-cyan-500/30 overflow-hidden p-1 sm:p-1.5 group"
        }`}
      >
        {open ? (
          <X className="w-5 h-5 sm:w-8 sm:h-8 text-white transition-transform" />
        ) : (
          <div className="relative w-full h-full flex items-center justify-center">
            <Image
              src="/assets/logo-icon-256.webp"
              alt="LOGIC AI Assistant"
              width={56}
              height={56}
              className="w-full h-full object-contain rounded-full"
              priority
            />
          </div>
        )}
      </motion.button>
      )}

      {/* Chat Window & Scroll-Locked Backdrop */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="chat-panel"
              role="dialog"
              aria-modal="true"
              aria-label="LOGIC AI chat"
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 32 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-0 z-[90] h-[100dvh] w-full max-w-[100vw] bg-[#071630] bg-[radial-gradient(ellipse_80%_45%_at_50%_0%,rgba(31,169,162,0.20),transparent_70%),radial-gradient(ellipse_60%_40%_at_100%_100%,rgba(21,101,192,0.22),transparent_70%),linear-gradient(180deg,#0B2545_0%,#081A33_50%,#050E1F_100%)] flex flex-col overflow-hidden overscroll-none font-sans pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
            >
            <div className="mx-auto flex h-full w-full flex-col overflow-hidden sm:max-w-[720px] sm:px-4 2xl:max-w-[880px] 2xl:px-6">
            {/* Professional Executive Header */}
            <div className="relative px-3.5 sm:px-4 py-3 bg-white/[0.05] backdrop-blur-xl border-b border-white/10 sm:mt-3 sm:rounded-2xl sm:border sm:shadow-[0_8px_30px_-12px_rgba(0,0,0,0.5)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Back to website"
                  className="h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-full border border-cyan-500/30 text-white hover:bg-white/10 transition-colors"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="relative w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-400 via-teal-400 to-blue-500 p-0.5 shrink-0 shadow-md">
                  <div className="w-full h-full bg-[#070F1E] rounded-full overflow-hidden flex items-center justify-center p-0.5">
                    <Image
                      src={COMPANY.logoIconPath}
                      alt="Logic Intelligence Logo"
                      width={28}
                      height={28}
                      className="w-full h-full object-contain rounded-full"
                    />
                  </div>
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#070F1E]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-white tracking-tight font-mono shrink-0">LOGIC AI</p>
                    <span className="inline-flex items-center gap-1 text-[9px] font-mono font-semibold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 uppercase tracking-wider shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Autonomous Engine
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 truncate">
                    Logic Intelligence Technologies · Systems Assistant
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  className="h-10 w-10 inline-flex items-center justify-center rounded-full text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Close chat"
                  aria-label="Close chat"
                  className="h-10 w-10 inline-flex items-center justify-center rounded-full text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Conversation Feed */}
            <div
              ref={scrollRef}
              className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden px-3 sm:px-4 py-4 space-y-4 overscroll-contain scroll-smooth touch-pan-y"
            >
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  <div className="flex min-w-0 items-end gap-2 max-w-[92%] sm:max-w-[85%]">
                    {m.role === "assistant" && (
                      <div className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center shrink-0 mb-1">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      </div>
                    )}
                    <div
                      className={`relative min-w-0 max-w-full rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3 text-[13px] sm:text-sm leading-relaxed shadow-md break-words [overflow-wrap:anywhere] ${
                        m.role === "user"
                          ? "bg-gradient-to-r from-[#1565C0] to-[#1FA9A2] border border-white/15 text-white font-medium rounded-br-sm shadow-[#1FA9A2]/20"
                          : "bg-white/[0.07] border border-white/[0.12] text-white rounded-bl-sm backdrop-blur-md shadow-md [&_p]:text-white [&_strong]:text-white [&_li]:text-white [&_span]:text-white [&_h1]:text-white [&_h2]:text-white [&_h3]:text-white [&_h4]:text-white [&_a]:text-cyan-300 [&_code]:text-cyan-200"
                      }`}
                    >
                      {m.role === "assistant" ? (
                        <>
                          <MarkdownMessage content={m.content} />
                          {m.citations && m.citations.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-cyan-500/20 flex min-w-0 flex-wrap gap-1">
                              {m.citations.map((c) => (
                                <span
                                  key={c}
                                  className="max-w-full truncate text-[10px] rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-cyan-300 font-mono font-medium"
                                >
                                  Verified: {c}
                                </span>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-white font-medium">{m.content}</p>
                      )}
                    </div>
                  </div>

                  {/* Message Meta: Timestamp & Copy */}
                  <div className="flex items-center gap-2 mt-1 px-1 text-[10px] text-zinc-400 font-mono">
                    <span className="text-zinc-400">{m.timestamp}</span>
                    {m.role === "assistant" && (
                      <>
                        <span className="text-zinc-600">•</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(m.content, idx)}
                          className="hover:text-cyan-300 text-zinc-400 flex items-center gap-1 transition-colors"
                        >
                          {copiedIndex === idx ? (
                            <>
                              <Check className="w-2.5 h-2.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-2.5 h-2.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}

              {/* Thinking / Loading indicator */}
              {loading && (
                <div className="flex items-start gap-2 max-w-[85%]">
                  <div className="w-6 h-6 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                  </div>
                  <div className="bg-white/[0.07] border border-white/[0.12] rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2 text-xs text-white">
                    <div className="flex gap-1 items-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-bounce" />
                    </div>
                    <span className="text-cyan-300 font-medium">LOGIC AI is processing…</span>
                  </div>
                </div>
              )}

              {/* Starter Suggestion Chips (show on initial message) */}
              {messages.length === 1 && !loading && (
                <div className="pt-2">
                  <p className="text-[11px] font-semibold text-cyan-300 mb-2 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                    <Sparkles className="w-3 h-3 text-cyan-400" />
                    Recommended queries
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {STARTER_PROMPTS.map((item, i) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleSend(item.prompt)}
                          className="w-full text-left p-2.5 rounded-xl bg-white/[0.05] border border-white/[0.12] hover:border-cyan-400/70 hover:bg-white/[0.10] text-white transition-all flex items-center justify-between group shadow-sm"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Icon className="w-4 h-4 text-cyan-400 shrink-0 group-hover:scale-110 transition-transform" />
                            <span className="text-xs font-medium text-white group-hover:text-cyan-200 truncate">{item.label}</span>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-cyan-400/70 group-hover:text-cyan-300 transition-colors" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Engineering Handoff Callback Modal */}
            <AnimatePresence>
              {showHandoffModal && (
                <motion.div
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 15 }}
                  className="mx-3 mb-2 p-3.5 rounded-2xl bg-[#0B2545]/95 border border-white/15 backdrop-blur-xl shadow-lg text-xs"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-white flex items-center gap-1.5">
                      <Headphones className="w-3.5 h-3.5 text-cyan-400" />
                      Request Engineering Callback
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowHandoffModal(false)}
                      className="text-zinc-300 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {handoffSubmitted ? (
                    <div className="p-2.5 text-emerald-300 flex items-center gap-2 bg-emerald-950/40 rounded-xl border border-emerald-500/30">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span className="text-white">Request recorded! Our systems engineering team will review and connect with you within 2 business hours.</span>
                    </div>
                  ) : (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!handoffContact.trim() || handoffSubmitting) return;
                        setHandoffSubmitting(true);
                        try {
                          await fetch("/api/ai/lead", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              name: handoffName || "Chat Visitor",
                              email: handoffContact.includes("@") ? handoffContact : undefined,
                              phone: !handoffContact.includes("@") ? handoffContact : undefined,
                              source: "chat_widget_handoff",
                              interest: handoffNotes || "Request engineering contact from chat widget",
                              notes: messages.slice(-4).map((m) => `${m.role}: ${m.content}`).join("\n"),
                            }),
                          });
                          setHandoffSubmitted(true);
                          setTimeout(() => {
                            setShowHandoffModal(false);
                            setHandoffSubmitted(false);
                            setHandoffName("");
                            setHandoffContact("");
                            setHandoffNotes("");
                          }, 3500);
                        } catch {
                          setHandoffSubmitted(true);
                        } finally {
                          setHandoffSubmitting(false);
                        }
                      }}
                      className="space-y-2"
                    >
                      <input
                        type="text"
                        placeholder="Your Full Name"
                        value={handoffName}
                        onChange={(e) => setHandoffName(e.target.value)}
                        style={{ color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF", caretColor: "#38BDF8" }}
                        className="chat-widget-input w-full bg-[#050C1B] border border-cyan-500/30 rounded-lg px-2.5 py-1.5 !text-white text-white placeholder:text-zinc-400 focus:outline-none focus:border-cyan-400 text-[16px] sm:text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Work Email or Phone Number"
                        required
                        value={handoffContact}
                        onChange={(e) => setHandoffContact(e.target.value)}
                        style={{ color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF", caretColor: "#38BDF8" }}
                        className="chat-widget-input w-full bg-[#050C1B] border border-cyan-500/30 rounded-lg px-2.5 py-1.5 !text-white text-white placeholder:text-zinc-400 focus:outline-none focus:border-cyan-400 text-[16px] sm:text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Brief requirement (e.g. Hospital OS, Voice Agent)"
                        value={handoffNotes}
                        onChange={(e) => setHandoffNotes(e.target.value)}
                        style={{ color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF", caretColor: "#38BDF8" }}
                        className="chat-widget-input w-full bg-[#050C1B] border border-cyan-500/30 rounded-lg px-2.5 py-1.5 !text-white text-white placeholder:text-zinc-400 focus:outline-none focus:border-cyan-400 text-[16px] sm:text-xs"
                      />
                      <div className="flex gap-2 pt-1">
                        <button
                          type="submit"
                          disabled={handoffSubmitting}
                          className="w-full py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 border border-cyan-400/40 text-white font-bold hover:brightness-110 active:scale-[0.99] transition-all text-xs font-mono uppercase tracking-wider disabled:opacity-50 shadow-md shadow-cyan-500/20"
                        >
                          {handoffSubmitting ? "Submitting..." : "Submit Callback Request"}
                        </button>
                      </div>
                    </form>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input & Professional Footer Controls */}
            <div className="p-3 bg-white/[0.05] backdrop-blur-xl border-t border-white/10 sm:mb-3 sm:rounded-2xl sm:border sm:shadow-[0_-8px_30px_-12px_rgba(0,0,0,0.5)]">
              <div className="relative flex items-end gap-2 bg-[#06122A]/90 border border-white/15 rounded-2xl p-1.5 focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-500/20 transition-all">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask LOGIC AI about platforms, architecture, pricing..."
                  rows={1}
                  style={{ color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF", caretColor: "#38BDF8" }}
                  className="chat-widget-input flex-1 max-h-[90px] min-h-[38px] resize-none bg-transparent px-3 py-2 text-[16px] sm:text-sm !text-white text-white placeholder:text-zinc-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={loading || !input.trim()}
                  aria-label="Send message"
                  className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 border border-cyan-400/40 text-white flex items-center justify-center disabled:opacity-40 disabled:hover:scale-100 hover:scale-105 active:scale-95 transition-all shadow-md shadow-cyan-500/25"
                >
                  <Send className="w-4 h-4 ml-0.5 text-white" />
                </button>
              </div>

              {/* Quick actions: equal-width grid, wraps text instead of clipping */}
              <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => setShowHandoffModal((prev) => !prev)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] min-w-0 px-1.5 py-2 text-center text-[10.5px] sm:text-xs font-semibold leading-tight text-white hover:border-cyan-400/70 hover:bg-white/[0.10] transition-colors"
                >
                  <Headphones className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Talk to Engineer</span>
                </button>
                <Link
                  href="/book-consultation"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] min-w-0 px-1.5 py-2 text-center text-[10.5px] sm:text-xs font-semibold leading-tight text-white hover:border-cyan-400/70 hover:bg-white/[0.10] transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Book Consultation — ₹49</span>
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.05] min-w-0 px-1.5 py-2 text-center text-[10.5px] sm:text-xs font-semibold leading-tight text-white hover:border-cyan-400/70 hover:bg-white/[0.10] transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span>Project Intake</span>
                </Link>
                <Link
                  href="/logic/new"
                  onClick={() => {
                    // Carry the visitor's last question over to Logic AI (same tab, cleared once read).
                    const last = [...messages].reverse().find((m) => m.role === "user");
                    try {
                      if (last?.content) sessionStorage.setItem("logic:handoff", last.content);
                    } catch {
                      /* storage blocked */
                    }
                    setOpen(false);
                  }}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-teal-400/40 bg-teal-500/10 min-w-0 px-1.5 py-2 text-center text-[10.5px] sm:text-xs font-semibold leading-tight text-white hover:border-teal-300/70 hover:bg-teal-500/20 transition-colors"
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                  <span>Open in Logic AI</span>
                </Link>
              </div>
            </div>
            </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

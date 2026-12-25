"use client";

import { errorText } from "@/lib/ui/error-text";
import { Loader2 } from "lucide-react";
import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, AlertCircle, Send, Lightbulb } from "lucide-react";
import { AlreadySent } from "@/components/shared/AlreadySent";
import { rememberSent, sentOn, useSentState } from "@/lib/forms/sent-forms";
import { SUPPORT_CATEGORIES, type SupportCategoryKey } from "@/config/support-categories";

export default function InlineTicketForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<SupportCategoryKey>("website");
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { entry: earlier, state: answer } = useSentState("support");
  const [another, setAnother] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject,
          priority,
          message,
          category,
          pageUrl: typeof window !== "undefined" ? window.location.href : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.message || "Could not submit support ticket.");
      }
      rememberSent("support", { id: data.id, note: data.ticketRef });
      setTicketId(data.ticketRef || data.ticketId || "SUP-CREATED");
    } catch (err) {
      setError(errorText(err, "Something went wrong."));
    } finally {
      setSubmitting(false);
    }
  };

  if (ticketId) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-8 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
        <h3 className="text-xl font-bold text-[#121826]">Ticket received</h3>
        <p className="text-sm text-[#52677C]">
          Ticket number: <span className="font-mono font-bold text-[#121826]">{ticketId}</span>
        </p>
        <p className="text-xs text-[#52677C]">
          We have emailed a copy to <span className="font-mono">{email}</span> and will reply there. Signed-in clients can
          follow the status in their profile.
        </p>
        <Link href="/settings/support" className="inline-flex text-xs font-semibold text-[#1565C0] hover:underline">
          View my tickets
        </Link>
      </div>
    );
  }

  if (earlier && answer === "waiting" && !another) {
    return (
      <AlreadySent title="We have your ticket" link={{ href: "/settings/support", label: "View My Tickets" }} onOther={() => setAnother(true)} otherLabel="Write about something else">
        <p>{earlier.note ? <>Ticket <strong className="text-[#0B2545]">{earlier.note}</strong>, sent</> : "Sent"} on {sentOn(earlier)}. We answer you by email. You do not need to send it again.</p>
        <p>To add something, reply to our confirmation email.</p>
      </AlreadySent>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-6 sm:p-8 shadow-xs space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[var(--lit-ink,#121826)]">Raise a support ticket</h2>
        <p className="text-xs text-[var(--lit-text-muted,#52677C)] mt-1">
          You get a ticket number straight away and an email copy.
        </p>
      </div>

      <div>
        <label htmlFor="support-category" className="block text-xs font-semibold text-[var(--lit-ink,#121826)] mb-1.5">What is it about? *</label>
        <select
          id="support-category"
          value={category}
          onChange={(e) => setCategory(e.target.value as SupportCategoryKey)}
          className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#F8FAFC)] px-4 py-2.5 text-sm text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)] focus:bg-[var(--lit-field-focus,#FFFFFF)]"
        >
          {SUPPORT_CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>{c.label}</option>
          ))}
        </select>
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4" aria-live="polite">
        <p className="flex items-center gap-2 text-xs font-semibold text-amber-900">
          <Lightbulb className="w-4 h-4 shrink-0" aria-hidden />
          Try this first
        </p>
        <ul className="mt-2 space-y-1.5 text-xs text-amber-900/90 list-disc pl-5">
          {SUPPORT_CATEGORIES.find((c) => c.key === category)?.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-[var(--lit-ink,#121826)] mb-1.5">Your Name *</label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#F8FAFC)] px-4 py-2.5 text-sm text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)] focus:bg-[var(--lit-field-focus,#FFFFFF)]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--lit-ink,#121826)] mb-1.5">Work Email *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#F8FAFC)] px-4 py-2.5 text-sm text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)] focus:bg-[var(--lit-field-focus,#FFFFFF)]"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[var(--lit-ink,#121826)] mb-1.5">Subject *</label>
          <input
            type="text"
            required
            minLength={3}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief summary of the issue"
            className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#F8FAFC)] px-4 py-2.5 text-sm text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)] focus:bg-[var(--lit-field-focus,#FFFFFF)]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[var(--lit-ink,#121826)] mb-1.5">Severity</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as any)}
            className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#F8FAFC)] px-4 py-2.5 text-sm text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)] focus:bg-[var(--lit-field-focus,#FFFFFF)]"
          >
            <option value="Low">Low (S4)</option>
            <option value="Medium">Medium (S3)</option>
            <option value="High">High (S2)</option>
            <option value="Critical">Critical (S1)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[var(--lit-ink,#121826)] mb-1.5">Issue Details *</label>
        <textarea
          required
          minLength={10}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Which page or product, what you expected, and what happened instead"
          className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#F8FAFC)] px-4 py-3 text-sm text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)] focus:bg-[var(--lit-field-focus,#FFFFFF)]"
        />
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#121826)] hover:opacity-90 px-6 py-3 text-xs font-bold uppercase tracking-wider text-[var(--lit-btn-solid-fg,#FFFFFF)] transition-opacity disabled:opacity-50 cursor-pointer" aria-busy={submitting}>{submitting ? <Loader2 aria-hidden className="inline-block h-4 w-4 shrink-0 animate-spin align-[-2px] mr-1.5" /> : null}
        <Send className="w-4 h-4" />
        <span>{submitting ? "Submitting Ticket..." : "Submit Support Ticket"}</span>
      </button>
    </form>
  );
}

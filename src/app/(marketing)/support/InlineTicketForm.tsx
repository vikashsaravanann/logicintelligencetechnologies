"use client";

import React, { useState } from "react";
import { CheckCircle2, AlertCircle, Send } from "lucide-react";

export default function InlineTicketForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [priority, setPriority] = useState<"Low" | "Medium" | "High" | "Critical">("Medium");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
          pageUrl: typeof window !== "undefined" ? window.location.href : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.message || "Could not submit support ticket.");
      }
      setTicketId(data.ticketId || data.reference || "SUP-CREATED");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  if (ticketId) {
    return (
      <div className="rounded-3xl border border-emerald-200 bg-emerald-50/50 p-8 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
        <h3 className="text-xl font-bold text-[#121826]">Support Ticket Logged</h3>
        <p className="text-sm text-[#52677C]">
          Reference: <span className="font-mono font-bold text-[#121826]">{ticketId}</span>
        </p>
        <p className="text-xs text-[#52677C]">
          Our engineering support desk has received your ticket and will respond to <span className="font-mono">{email}</span> per your SLA tier.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#121826]">Submit a Support Ticket</h2>
        <p className="text-xs text-[#52677C] mt-1">
          Logged directly into our engineering escalation queue with instant email confirmation.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-[#121826] mb-1.5">Your Name *</label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] outline-none focus:border-[#1565C0] focus:bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#121826] mb-1.5">Work Email *</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] outline-none focus:border-[#1565C0] focus:bg-white"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-[#121826] mb-1.5">Subject *</label>
          <input
            type="text"
            required
            minLength={3}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief summary of the issue"
            className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] outline-none focus:border-[#1565C0] focus:bg-white"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#121826] mb-1.5">Severity</label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as any)}
            className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] outline-none focus:border-[#1565C0] focus:bg-white"
          >
            <option value="Low">Low (S4)</option>
            <option value="Medium">Medium (S3)</option>
            <option value="High">High (S2)</option>
            <option value="Critical">Critical (S1)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#121826] mb-1.5">Issue Details *</label>
        <textarea
          required
          minLength={10}
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Include affected URL/system, expected vs actual behavior, and urgency..."
          className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-3 text-sm text-[#121826] outline-none focus:border-[#1565C0] focus:bg-white"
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
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#121826] hover:bg-slate-800 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors disabled:opacity-50 cursor-pointer"
      >
        <Send className="w-4 h-4" />
        <span>{submitting ? "Submitting Ticket..." : "Submit Support Ticket"}</span>
      </button>
    </form>
  );
}

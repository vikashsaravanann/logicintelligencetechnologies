"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";

export default function ContactSalesPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [seats, setSeats] = useState("10-50");
  const [volume, setVolume] = useState("10M - 100M tokens / month");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          company: company.trim(),
          topic: "Enterprise API & Team Plan",
          message: `Team seats: ${seats}\nEstimated monthly volume: ${volume}\n\n${notes.trim()}`,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data?.error || "Could not submit your enquiry. Please check all fields and retry.");
        setSubmitting(false);
        return;
      }
      setSubmitted(true);
    } catch {
      setError("Network error submitting enquiry. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F9FC] px-4 py-12 text-[#0D1B3E] sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <Link
          href="/console"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0D1B3E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Logic Console
        </Link>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#0B94DE]">
            Enterprise &amp; Team Enquiry
          </p>
          <h1 className="mt-2 font-poppins text-2xl font-bold tracking-tight sm:text-3xl">
            Contact Logic Intelligence Technologies Sales
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Submit this no-fee enquiry form for custom token volumes, dedicated team onboarding, DPDP data residency requirements, or invoiced billing across the Groq-backed LIT API gateway.
          </p>

          {submitted ? (
            <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Enquiry received
              </div>
              <p className="mt-2 text-sm">
                Thank you. Our team has logged your Enterprise enquiry and will follow up by email.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-semibold text-slate-700">
                  <span>Full name *</span>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal focus:border-[#0B94DE] focus:outline-none"
                    placeholder="Your name"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-700">
                  <span>Work email *</span>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal focus:border-[#0B94DE] focus:outline-none"
                    placeholder="you@company.com"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                <span>Company / Organization *</span>
                <input
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal focus:border-[#0B94DE] focus:outline-none"
                  placeholder="Organization name"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-semibold text-slate-700">
                  <span>Team seats</span>
                  <select
                    value={seats}
                    onChange={(e) => setSeats(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal"
                  >
                    <option>5-10</option>
                    <option>10-50</option>
                    <option>50-250</option>
                    <option>250+</option>
                  </select>
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-700">
                  <span>Estimated API volume</span>
                  <select
                    value={volume}
                    onChange={(e) => setVolume(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-normal"
                  >
                    <option>Under 10M tokens / month</option>
                    <option>10M - 100M tokens / month</option>
                    <option>100M - 1B tokens / month</option>
                    <option>1B+ tokens / month</option>
                  </select>
                </label>
              </div>
              <label className="block space-y-1 text-xs font-semibold text-slate-700">
                <span>Use case &amp; requirements *</span>
                <textarea
                  required
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal focus:border-[#0B94DE] focus:outline-none"
                  placeholder="Share your target workloads, models (Logic Opus 0.1 / Cadence 0.1 / Symphony 0.1), and integration timeline."
                />
              </label>

              {error && (
                <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0D1B3E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#162C5B] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Submit Enquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

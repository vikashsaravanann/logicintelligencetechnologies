"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AlreadySent } from "@/components/shared/AlreadySent";
import { REPLY_TIME } from "@/config/reply-times";
import { rememberSent, sentOn, useSentState } from "@/lib/forms/sent-forms";
import { ArrowLeft, ArrowRight, Building2, CheckCircle2, FileText, Loader2, Lock, Server, Users } from "lucide-react";

/**
 * Enterprise & Team enquiry for the Logic API. Full-screen split layout:
 * brand panel on the left, form on the right. Posts to /api/contact, which
 * stores the lead for the Admin dashboard and emails the team.
 */

const TEAM_SIZES = ["1–10", "11–50", "51–200", "201–1,000", "1,000+"] as const;
const VOLUMES = ["Under 10M tokens / month", "10M – 100M tokens / month", "100M – 1B tokens / month", "Over 1B tokens / month"] as const;
const NEEDS = ["Custom token volume", "Team seats & SSO", "Invoiced billing", "Data residency (India)", "Dedicated onboarding", "Private deployment"] as const;

const POINTS = [
  { icon: Server, title: "Volume pricing", text: "Committed-use rates for steady, high-volume API traffic." },
  { icon: Users, title: "Team workspaces", text: "Shared keys, per-member limits and usage by project." },
  { icon: FileText, title: "Invoiced billing", text: "Monthly invoices in INR or USD instead of card top-ups." },
  { icon: Lock, title: "Data handling", text: "API prompts are not used for training; DPDP-aligned processing." },
] as const;

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition duration-200 ${
        active ? "border-[#0D1B3E] bg-[#0D1B3E] text-white shadow-sm" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
      }`}
    >
      {children}
    </button>
  );
}

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[14px] text-[#0D1B3E] outline-none transition placeholder:text-slate-400 focus:border-[#0B94DE] focus:ring-4 focus:ring-[#0B94DE]/15";

export default function ContactSalesPage() {
  const [form, setForm] = useState({ name: "", email: "", company: "", role: "", phone: "", notes: "" });
  const [team, setTeam] = useState<string>(TEAM_SIZES[1]);
  const [volume, setVolume] = useState<string>(VOLUMES[1]);
  const [needs, setNeeds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { entry: earlier, state: answer } = useSentState("contact:sales");
  const [another, setAnother] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleNeed = (n: string) => setNeeds((cur) => (cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n]));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          companyName: form.company.trim() || undefined,
          projectType: "Enterprise API & Team Plan",
          budgetRange: volume,
          description: [
            form.role.trim() ? `Role: ${form.role.trim()}` : "",
            `Team size: ${team}`,
            `Monthly volume: ${volume}`,
            needs.length ? `Needs: ${needs.join(", ")}` : "",
            form.notes.trim() ? `\n${form.notes.trim()}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          pageUrl: typeof window !== "undefined" ? window.location.href : undefined,
          enquiryType: "general",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; error?: string; leadId?: string };
      if (!res.ok) {
        setError(data.message || data.error || "Could not send your enquiry. Please check the fields and try again.");
        return;
      }
      rememberSent("contact:sales", { id: data.leadId });
      setSubmitted(true);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-dvh bg-[#F7F9FC] text-[#0D1B3E] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Brand panel */}
      <aside className="relative isolate hidden overflow-hidden bg-[#071330] px-10 py-10 text-white lg:flex lg:flex-col xl:px-14">
        <div aria-hidden className="cs-orb pointer-events-none absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-[#0B94DE]/30 blur-3xl" />
        <div aria-hidden className="cs-orb cs-orb-2 pointer-events-none absolute -bottom-32 right-[-80px] h-[460px] w-[460px] rounded-full bg-[#6D4AFF]/25 blur-3xl" />
        <div aria-hidden className="cs-grid pointer-events-none absolute inset-0 opacity-[0.07]" />

        <Link href="/console" className="inline-flex w-fit items-center gap-1.5 text-[12.5px] font-medium text-white/70 transition hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Logic Console
        </Link>

        <div className="cs-rise mt-12 flex items-center gap-3">
          <Image src="/images/logos/circular/lit-company-256.png" alt="Logic Intelligence Technologies" width={48} height={48} className="h-12 w-12 rounded-full ring-2 ring-white/15" priority />
          <span className="text-white/40">×</span>
          <Image src="/images/logos/circular/lit-logic-voice-256.png" alt="Logic Super Intelligence" width={48} height={48} className="h-12 w-12 rounded-full ring-2 ring-white/15" priority />
        </div>

        <h1 className="cs-rise mt-8 max-w-md font-poppins text-[34px] font-semibold leading-[1.15] tracking-tight [animation-delay:80ms] xl:text-[40px]">
          Logic API for teams and enterprises
        </h1>
        <p className="cs-rise mt-4 max-w-md text-[15px] leading-relaxed text-white/70 [animation-delay:140ms]">
          Tell us about your workload. Our team replies by email within one business day with pricing and an onboarding plan.
        </p>

        <ul className="mt-10 grid max-w-md gap-5">
          {POINTS.map((p, i) => (
            <li key={p.title} className="cs-rise flex gap-3.5" style={{ animationDelay: `${220 + i * 70}ms` }}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/10">
                <p.icon className="h-4.5 w-4.5 text-[#7FD3FF]" aria-hidden />
              </span>
              <span>
                <span className="block text-[14px] font-semibold">{p.title}</span>
                <span className="block text-[13px] leading-relaxed text-white/60">{p.text}</span>
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-auto pt-10 text-[12px] text-white/40">Logic&nbsp;Intelligence&nbsp;Technologies · Coimbatore, India</p>
      </aside>

      {/* Form */}
      <main id="main-content" className="flex min-h-dvh flex-col px-5 py-8 sm:px-10 lg:px-14 lg:py-10 xl:px-20">
        <div className="flex items-center justify-between lg:hidden">
          <Link href="/console" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-slate-600">
            <ArrowLeft className="h-3.5 w-3.5" /> Console
          </Link>
          <div className="flex items-center gap-2">
            <Image src="/images/logos/circular/lit-company-256.png" alt="" width={28} height={28} className="h-7 w-7 rounded-full" />
            <Image src="/images/logos/circular/lit-logic-voice-256.png" alt="" width={28} height={28} className="h-7 w-7 rounded-full" />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-[620px] py-8">
          {submitted ? (
            <div className="cs-rise text-center">
              <div className="cs-pop mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 ring-8 ring-emerald-50/60">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" aria-hidden />
              </div>
              <h2 className="mt-6 font-poppins text-2xl font-semibold">Enquiry received</h2>
              <p className="mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-slate-600">
                Thank you, {form.name.trim().split(" ")[0] || "there"}. We&apos;ll reply to <span className="font-medium text-[#0D1B3E]">{form.email.trim()}</span> within one business day.
              </p>
              <Link href="/console" className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-[#0D1B3E] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#162C5B]">
                Back to Logic Console <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : earlier && answer === "waiting" && !another ? (
            <AlreadySent title="We have your enquiry" link={{ href: "/console", label: "Back to Logic Console" }} onOther={() => setAnother(true)} otherLabel="Send a new enquiry">
              <p>You wrote to us on {sentOn(earlier)}. We answer by email {REPLY_TIME.enquiry}. You do not need to send it again.</p>
            </AlreadySent>
          ) : (
            <form onSubmit={handleSubmit} className="cs-rise space-y-7">
              <div>
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#0B94DE]">Contact sales</p>
                <h2 className="mt-2 font-poppins text-[26px] font-semibold tracking-tight sm:text-[30px]">Talk to our team</h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[12.5px] font-medium text-slate-700">Full name *</span>
                  <input required value={form.name} onChange={set("name")} autoComplete="name" className={inputCls} placeholder="Your name" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[12.5px] font-medium text-slate-700">Work email *</span>
                  <input required type="email" value={form.email} onChange={set("email")} autoComplete="email" className={inputCls} placeholder="you@company.com" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[12.5px] font-medium text-slate-700">Company *</span>
                  <span className="relative block">
                    <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                    <input required value={form.company} onChange={set("company")} autoComplete="organization" className={`${inputCls} pl-9`} placeholder="Company name" />
                  </span>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[12.5px] font-medium text-slate-700">Role</span>
                  <input value={form.role} onChange={set("role")} autoComplete="organization-title" className={inputCls} placeholder="e.g. CTO, Engineering lead" />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-[12.5px] font-medium text-slate-700">Phone (optional)</span>
                  <input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" className={inputCls} placeholder="+91" />
                </label>
              </div>

              <fieldset>
                <legend className="mb-2 text-[12.5px] font-medium text-slate-700">Team size</legend>
                <div className="flex flex-wrap gap-2">
                  {TEAM_SIZES.map((t) => (
                    <Chip key={t} active={team === t} onClick={() => setTeam(t)}>{t}</Chip>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-[12.5px] font-medium text-slate-700">Expected monthly volume</legend>
                <div className="flex flex-wrap gap-2">
                  {VOLUMES.map((v) => (
                    <Chip key={v} active={volume === v} onClick={() => setVolume(v)}>{v}</Chip>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="mb-2 text-[12.5px] font-medium text-slate-700">What do you need? (choose any)</legend>
                <div className="flex flex-wrap gap-2">
                  {NEEDS.map((n) => (
                    <Chip key={n} active={needs.includes(n)} onClick={() => toggleNeed(n)}>{n}</Chip>
                  ))}
                </div>
              </fieldset>

              <label className="block">
                <span className="mb-1.5 block text-[12.5px] font-medium text-slate-700">Tell us about your use case</span>
                <textarea rows={4} value={form.notes} onChange={set("notes")} maxLength={4000} className={`${inputCls} resize-y`} placeholder="What will you build, which models, any timelines or compliance needs…" />
              </label>

              {error ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</p> : null}

              <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] text-slate-500">We use these details only to reply to this enquiry.</p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0D1B3E] px-6 py-3 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#162C5B] disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
                  {submitting ? "Sending…" : "Send enquiry"}
                  {!submitting ? <ArrowRight className="h-4 w-4" aria-hidden /> : null}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      <style>{`
        .cs-rise { animation: cs-rise .6s cubic-bezier(.2,.7,.2,1) both; }
        .cs-pop { animation: cs-pop .5s cubic-bezier(.2,1.4,.4,1) both; }
        .cs-orb { animation: cs-float 14s ease-in-out infinite alternate; }
        .cs-orb-2 { animation-duration: 18s; animation-direction: alternate-reverse; }
        .cs-grid { background-image: linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px); background-size: 44px 44px; mask-image: radial-gradient(ellipse at 30% 20%, #000 20%, transparent 70%); }
        @keyframes cs-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
        @keyframes cs-pop { from { opacity: 0; transform: scale(.6); } to { opacity: 1; transform: none; } }
        @keyframes cs-float { from { transform: translate3d(0,0,0) scale(1); } to { transform: translate3d(40px,30px,0) scale(1.08); } }
        @media (prefers-reduced-motion: reduce) { .cs-rise, .cs-pop, .cs-orb { animation: none !important; } }
      `}</style>
    </div>
  );
}

"use client";

import { errorText } from "@/lib/ui/error-text";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from "lucide-react";
import BackButton from "@/components/navigation/back-button";
import { AlreadySent } from "@/components/shared/AlreadySent";
import { COMPANY, whatsappChatUrl } from "@/config/company";
import { REPLY_TIME } from "@/config/reply-times";
import { rememberSent, sentOn, useSentState } from "@/lib/forms/sent-forms";
import { GENERAL_CONTACT_TOPICS } from "@/config/contact";
import { PROJECT_ENQUIRY_FEE_PAISE, formatPaise } from "@/config/catalog";
import { openCashfreeCheckout, preloadCashfree } from "@/lib/payments/client/cashfree-browser";

const PROJECT_TYPES = [
  "Website or full-stack web app",
  "Custom software, CRM or billing software",
  "Mobile app",
  "AI agents & chatbots (WhatsApp, Instagram, Messenger, Telegram, Discord)",
  "AI voice agent (Logic Voice)",
  "Health Care platform",
  "SaaS product",
  "SEO, design or branding",
  "Something else",
];

const BUDGETS = [
  "Under ₹25,000",
  "₹25,000 – ₹50,000",
  "₹50,000 – ₹2,50,000",
  "₹2,50,000 – ₹10,00,000",
  "Above ₹10,00,000",
  "Not sure yet",
];

const TIMELINES = ["Within 2 weeks", "2–6 weeks", "1–3 months", "Flexible"];

const input =
  "w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none";
const label = "block text-xs font-semibold text-[#121826] mb-1.5";

function ErrorNote({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex items-center gap-2">
      <AlertCircle className="w-4 h-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

/** Form 1: paid project enquiry. Stores the lead, then opens the ₹199 Cashfree checkout. */
function PaidEnquiryForm() {
  const [f, setF] = useState({
    fullName: "",
    email: "",
    phone: "",
    companyName: "",
    projectType: PROJECT_TYPES[0],
    budgetRange: BUDGETS[2],
    timeline: TIMELINES[1],
    description: "",
    referenceLinks: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { entry: paid, state: paidAnswer } = useSentState("enquiry");
  const [another, setAnother] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    void preloadCashfree();
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, enquiryType: "paid_project", pageUrl: window.location.href }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.paymentSessionId) {
        throw new Error(data.message || "The payment could not be started. Please try again.");
      }
      const sdkError = await openCashfreeCheckout(data.paymentSessionId, data.cashfreeMode);
      if (sdkError) throw new Error(sdkError);
    } catch (err) {
      setError(errorText(err, "Something went wrong. Please try again."));
      setBusy(false);
    }
  };

  return (
    <section id="project-enquiry" aria-labelledby="project-enquiry-title" className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-10 shadow-xs scroll-mt-28">
      <div className="text-center max-w-2xl mx-auto mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-[#EEE9FF] text-[#6D4AFF] border border-[#D9CFFF]">
          <CreditCard className="w-3.5 h-3.5" aria-hidden /> {formatPaise(PROJECT_ENQUIRY_FEE_PAISE)} · credited to your first invoice
        </span>
        <h2 id="project-enquiry-title" className="mt-4 text-2xl sm:text-3xl font-bold text-[#121826]">Submit a Project Enquiry</h2>
        <p className="mt-2 text-sm text-[#52677C] leading-relaxed">
          Tell us what you want to build. An engineer reviews it and sends you a written scope and estimate within 1 business
          day. The {formatPaise(PROJECT_ENQUIRY_FEE_PAISE)} fee is adjusted against your first invoice if you go ahead.
        </p>
      </div>
      {paid && paidAnswer === "waiting" && !another ? (
        <AlreadySent title="We have your paid enquiry" onOther={() => setAnother(true)} otherLabel="Somebody else wants to send an enquiry on this device">
          <p>You sent and paid it on {sentOn(paid)}. An engineer reads it and answers you by email {REPLY_TIME.enquiry}. You do not need to pay again.</p>
        </AlreadySent>
      ) : (
      <form onSubmit={submit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pe-name" className={label}>Full name *</label>
            <input id="pe-name" required maxLength={120} value={f.fullName} onChange={set("fullName")} placeholder="Your name" className={input} />
          </div>
          <div>
            <label htmlFor="pe-email" className={label}>Email *</label>
            <input id="pe-email" type="email" required value={f.email} onChange={set("email")} placeholder="you@company.com" className={input} />
          </div>
          <div>
            <label htmlFor="pe-phone" className={label}>Phone / WhatsApp *</label>
            <input id="pe-phone" type="tel" required value={f.phone} onChange={set("phone")} placeholder="+91 ..." className={input} />
          </div>
          <div>
            <label htmlFor="pe-company" className={label}>Company / organisation</label>
            <input id="pe-company" maxLength={160} value={f.companyName} onChange={set("companyName")} placeholder="Organisation name" className={input} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="pe-type" className={label}>What do you need? *</label>
            <select id="pe-type" value={f.projectType} onChange={set("projectType")} className={input}>
              {PROJECT_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="pe-budget" className={label}>Budget</label>
            <select id="pe-budget" value={f.budgetRange} onChange={set("budgetRange")} className={input}>
              {BUDGETS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="pe-timeline" className={label}>Timeline</label>
            <select id="pe-timeline" value={f.timeline} onChange={set("timeline")} className={input}>
              {TIMELINES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="pe-brief" className={label}>Project brief &amp; goals *</label>
          <textarea id="pe-brief" required minLength={20} maxLength={5000} rows={5} value={f.description} onChange={set("description")} placeholder="What should it do, who will use it, and which features or integrations do you need?" className={`${input} py-3`} />
        </div>
        <div>
          <label htmlFor="pe-links" className={label}>Reference links (optional)</label>
          <input id="pe-links" maxLength={1000} value={f.referenceLinks} onChange={set("referenceLinks")} placeholder="Websites or apps you like, your current site, documents…" className={input} />
        </div>
        {error ? <ErrorNote message={error} /> : null}
        <div className="flex flex-col items-center gap-3 pt-2">
          <button type="submit" disabled={busy} className="lit-btn-pay w-full sm:w-auto sm:min-w-[320px] disabled:opacity-60" aria-busy={busy}>{busy ? <Loader2 aria-hidden className="inline-block h-4 w-4 shrink-0 animate-spin align-[-2px] mr-1.5" /> : null}
            {busy ? null : <Lock className="w-4 h-4" aria-hidden />}
            <span>{busy ? "Opening secure payment…" : `Pay ${formatPaise(PROJECT_ENQUIRY_FEE_PAISE)} securely`}</span>
          </button>
          <p className="text-[11px] text-[#64748B] text-center">Secure payment by Logic&nbsp;Intelligence&nbsp;Technologies · UPI, cards, netbanking · receipt emailed instantly</p>
        </div>
      </form>
      )}
    </section>
  );
}

/** Form 2: free general / partnership contact form. */
function GeneralContactForm() {
  const [f, setF] = useState({
    fullName: "",
    email: "",
    phone: "",
    companyName: "",
    projectType: GENERAL_CONTACT_TOPICS[0] as string,
    description: "",
  });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  // For three days the page says that the message has arrived; a new message is still possible.
  const { entry: earlier, state: answer } = useSentState("contact");
  const [another, setAnother] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, enquiryType: "general", pageUrl: window.location.href }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) throw new Error(data.message || "Could not send your message. Please try again.");
      rememberSent("contact", { id: data.leadId, until: new Date(Date.now() + 3 * 86_400_000).toISOString() });
      setDone(true);
    } catch (err) {
      setError(errorText(err, "Something went wrong. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="general" aria-labelledby="general-title" className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-10 scroll-mt-28">
      <div className="text-center max-w-2xl mx-auto mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
          Message us
        </span>
        <h2 id="general-title" className="mt-4 text-2xl sm:text-3xl font-bold text-[#121826]">General, Partnership &amp; Support Messages</h2>
        <p className="mt-2 text-sm text-[#52677C] leading-relaxed">
          Questions, problems, partnership or technical-partner requests, and agreement queries. No payment needed — we reply by email.
        </p>
      </div>
      {done ? (
        <div className="py-8 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h3 className="text-xl font-bold text-[#121826]">Message received</h3>
          <p className="text-sm text-[#52677C] max-w-md mx-auto">
            Thank you, {f.fullName}. We have emailed a confirmation to <span className="font-mono text-[#121826]">{f.email}</span> and answer you {REPLY_TIME.enquiry}. You do not need to send it again.
          </p>
        </div>
      ) : earlier && answer === "waiting" && !another ? (
        <AlreadySent title="We have your message" onOther={() => setAnother(true)} otherLabel="Write a new message">
          <p>You wrote to us on {sentOn(earlier)}. We answer by email {REPLY_TIME.enquiry}. You do not need to send it again.</p>
        </AlreadySent>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="gc-name" className={label}>Full name *</label>
              <input id="gc-name" required maxLength={120} value={f.fullName} onChange={set("fullName")} placeholder="Your name" className={`${input} bg-white`} />
            </div>
            <div>
              <label htmlFor="gc-email" className={label}>Email *</label>
              <input id="gc-email" type="email" required value={f.email} onChange={set("email")} placeholder="you@company.com" className={`${input} bg-white`} />
            </div>
            <div>
              <label htmlFor="gc-phone" className={label}>Phone (optional)</label>
              <input id="gc-phone" type="tel" value={f.phone} onChange={set("phone")} placeholder="+91 ..." className={`${input} bg-white`} />
            </div>
            <div>
              <label htmlFor="gc-topic" className={label}>Topic *</label>
              <select id="gc-topic" value={f.projectType} onChange={set("projectType")} className={`${input} bg-white`}>
                {GENERAL_CONTACT_TOPICS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="gc-company" className={label}>Company / organisation (optional)</label>
            <input id="gc-company" maxLength={160} value={f.companyName} onChange={set("companyName")} placeholder="Organisation name" className={`${input} bg-white`} />
          </div>
          <div>
            <label htmlFor="gc-msg" className={label}>Message *</label>
            <textarea id="gc-msg" required minLength={10} maxLength={5000} rows={5} value={f.description} onChange={set("description")} placeholder="How can we help?" className={`${input} bg-white py-3`} />
          </div>
          {error ? <ErrorNote message={error} /> : null}
          <div className="flex justify-center pt-2">
            <button type="submit" disabled={busy} className="inline-flex w-full sm:w-auto sm:min-w-[320px] items-center justify-center gap-2 rounded-xl bg-[#121826] hover:bg-slate-800 px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors disabled:opacity-50" aria-busy={busy}>{busy ? <Loader2 aria-hidden className="inline-block h-4 w-4 shrink-0 animate-spin align-[-2px] mr-1.5" /> : null}
              <Send className="w-4 h-4" aria-hidden />
              <span>{busy ? "Sending…" : "Send Message"}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function ContactPage() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-screen bg-white text-[#121826] pt-28 sm:pt-36 pb-20 overflow-x-hidden"
    >

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <BackButton fallbackHref="/" label="Back to Home" inline />

        {/* Centered Editorial Hero Header (CSC Circle Style) */}
        <header className="max-w-3xl mx-auto text-center flex flex-col items-center gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Direct Engineering Desk
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#121826] leading-[1.08]">
            Contact <span className="lit-name">Logic&nbsp;Intelligence&nbsp;Technologies</span>
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed max-w-2xl">
            Speak directly with our engineering team in Coimbatore about custom websites, AI SaaS platforms, CRM &amp; SEO systems, or omnichannel chatbots across WhatsApp, Instagram, Messenger, Discord, and Telegram.
          </p>
        </header>

        {/* 4 Direct Communication Cards */}
        <section aria-label="Direct communication channels" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <a
            href={`mailto:${COMPANY.email}`}
            className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs hover:border-[#1565C0] transition-colors space-y-2 flex flex-col items-center text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-[#E7F3FF] text-[#1565C0] flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#121826]">Engineering Email</h2>
            <p className="text-xs font-mono text-[#1565C0] break-all">{COMPANY.email}</p>
            <p className="text-xs text-[#52677C]">RFP, scoping &amp; architecture specs</p>
          </a>

          <a
            href={whatsappChatUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs hover:border-[#1565C0] transition-colors space-y-2 flex flex-col items-center text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#121826]">WhatsApp &amp; 24/7 AI</h2>
            <p className="text-xs font-mono text-emerald-700">{COMPANY.phone}</p>
            <p className="text-xs text-[#52677C]">Instant triage &amp; direct founder desk</p>
          </a>

          <a
            href={`tel:${COMPANY.phone.replace(/\s/g, "")}`}
            className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs hover:border-[#1565C0] transition-colors space-y-2 flex flex-col items-center text-center"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#DFE7EF] text-[#121826] flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#121826]">Direct Phone</h2>
            <p className="text-xs font-mono text-[#121826]">{COMPANY.phone}</p>
            <p className="text-xs text-[#52677C]">Mon–Sat · 10:00–19:00 IST</p>
          </a>

          <div className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs space-y-2 flex flex-col items-center text-center">
            <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#DFE7EF] text-[#121826] flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#121826]">Headquarters</h2>
            <p className="text-xs text-[#121826] font-semibold">Coimbatore, Tamil Nadu</p>
            <p className="text-xs text-[#52677C]">{COMPANY.address}</p>
          </div>
        </section>

        {/* Response, scheduled call and planner: one centred row */}
        <section aria-label="Ways to work with us" className="grid gap-4 sm:grid-cols-3 items-stretch">
          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 flex flex-col items-center text-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E7F3FF] text-[#1565C0] flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#121826]">Response SLA &amp; Critical Support</h2>
            <ul className="space-y-1.5 text-xs text-[#334155] flex-1">
              <li>New enquiries: within 1 business day</li>
              <li>Active clients, S1 critical: under 2 hours</li>
              <li>MSME: <span className="font-mono">{COMPANY.registration.msmeUdyamNumber}</span></li>
            </ul>
            <Link href="/support" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-[#121826] transition-colors">
              <span>Support Desk</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs flex flex-col items-center text-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E7F3FF] text-[#1565C0] flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#121826]">Prefer a Scheduled Call?</h2>
            <p className="text-xs text-[#52677C] leading-relaxed flex-1">
              Book a 30-minute scoping call with a technical lead. You get a written quotation after the call.
            </p>
            <Link href="/book-consultation" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-[#121826] transition-colors">
              <span>Book Consultation — ₹49</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5 flex flex-col items-center text-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E7F3FF] text-[#1565C0] flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#121826]">Interactive Project Checklist</h2>
            <p className="text-xs text-[#52677C] leading-relaxed flex-1">
              Need a detailed scope? Work through our project planner for an exact architecture and pricing brief.
            </p>
            <Link href="/checklist" className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-[#121826] transition-colors">
              <span>Start Project Planner</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        <PaidEnquiryForm />
        <GeneralContactForm />
      </div>
    </main>
  );
}

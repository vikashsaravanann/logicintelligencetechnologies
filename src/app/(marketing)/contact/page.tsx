"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Send,
  CheckCircle2,
  Mail,
  Phone,
  MapPin,
  Clock,
  MessageSquare,
  Calendar,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import BackButton from "@/components/navigation/back-button";
import JsonLd from "@/components/seo/json-ld";
import { breadcrumb } from "@/lib/seo/schema";
import { COMPANY, whatsappChatUrl } from "@/config/company";

const PROJECT_TYPES = [
  "Custom Website & Full-Stack Web App",
  "AI SaaS Product Engineering",
  "Omnichannel AI Chatbots (WhatsApp, Instagram, Messenger, Discord, Telegram)",
  "CRM Automation & Technical SEO / AEO",
  "Health Care OS Deployment",
  "Logic Voice & VoiceShield Integration",
];

export default function ContactPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [projectType, setProjectType] = useState(PROJECT_TYPES[0]);
  const [budgetRange, setBudgetRange] = useState("₹50,000 – ₹2,50,000 / $600 – $3,000");
  const [timeline, setTimeline] = useState("2–6 Weeks");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          companyName,
          projectType,
          budgetRange,
          timeline,
          description,
          pageUrl: typeof window !== "undefined" ? window.location.href : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        throw new Error(data.message || "Could not send inquiry. Please try again.");
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-screen bg-white text-[#121826] pt-28 sm:pt-36 pb-20 overflow-x-hidden"
    >
      <JsonLd
        data={breadcrumb([
          { name: "Home", path: "/" },
          { name: "Contact Us", path: "/contact" },
        ])}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <BackButton fallbackHref="/" label="Back to Home" inline />

        {/* Centered Editorial Hero Header (CSC Circle Style) */}
        <header className="max-w-3xl mx-auto text-center flex flex-col items-center gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Direct Engineering Desk
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#121826] leading-[1.08]">
            Contact Logic Intelligence Technologies
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] leading-relaxed max-w-2xl">
            Speak directly with our engineering team in Coimbatore about custom websites, AI SaaS platforms, CRM &amp; SEO systems, or omnichannel chatbots across WhatsApp, Instagram, Messenger, Discord, and Telegram.
          </p>
        </header>

        {/* 4 Direct Communication Cards */}
        <section aria-label="Direct communication channels" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <a
            href={`mailto:${COMPANY.email}`}
            className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs hover:border-[#1565C0] transition-colors space-y-2"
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
            className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs hover:border-[#1565C0] transition-colors space-y-2"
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
            className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs hover:border-[#1565C0] transition-colors space-y-2"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#DFE7EF] text-[#121826] flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#121826]">Direct Phone</h2>
            <p className="text-xs font-mono text-[#121826]">{COMPANY.phone}</p>
            <p className="text-xs text-[#52677C]">Mon–Sat · 10:00–19:00 IST</p>
          </a>

          <div className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs space-y-2">
            <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#DFE7EF] text-[#121826] flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#121826]">Headquarters</h2>
            <p className="text-xs text-[#121826] font-semibold">Coimbatore, Tamil Nadu</p>
            <p className="text-xs text-[#52677C]">{COMPANY.address}</p>
          </div>
        </section>

        {/* Main Grid: Balanced Equal-Height 12-Column Split */}
        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs flex flex-col justify-between">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h2 className="text-2xl font-bold text-[#121826]">Inquiry Received</h2>
                <p className="text-sm text-[#52677C] max-w-md mx-auto">
                  Thank you, {fullName}. Our engineering desk has logged your inquiry and sent a confirmation to <span className="font-mono text-[#121826]">{email}</span>.
                </p>
                <div className="pt-2">
                  <Link
                    href="/book-consultation"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#121826] px-6 py-3 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <span>Book a Live Consultation Slot</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-[#121826]">Send a Project Inquiry</h2>
                  <p className="text-xs text-[#52677C] mt-1">
                    Complete the brief below — an engineer responds within 1 business day.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#121826] mb-1.5">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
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
                      className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121826] mb-1.5">Phone / WhatsApp</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121826] mb-1.5">Company / Organization</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Organization name"
                      className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">Primary Service / Product *</label>
                  <select
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                  >
                    {PROJECT_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#121826] mb-1.5">Target Budget</label>
                    <select
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                      className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                    >
                      <option>₹25,000 – ₹50,000 / $300 – $600</option>
                      <option>₹50,000 – ₹2,50,000 / $600 – $3,000</option>
                      <option>₹2,50,000 – ₹10,00,000 / $3,000 – $12,000</option>
                      <option>Enterprise Custom Scope ($12,000+)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#121826] mb-1.5">Target Timeline</label>
                    <select
                      value={timeline}
                      onChange={(e) => setTimeline(e.target.value)}
                      className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
                    >
                      <option>Immediate (1–2 Weeks)</option>
                      <option>2–6 Weeks</option>
                      <option>1–3 Months</option>
                      <option>Flexible / Ongoing Retainer</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#121826] mb-1.5">Project Brief &amp; Goals *</label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your product goals, target channels (Web, WhatsApp, Instagram, Discord, Telegram), or integrations needed..."
                    className="w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-3 text-sm text-[#121826] focus:border-[#1565C0] focus:bg-white outline-none"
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
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#121826] hover:bg-slate-800 px-6 py-3.5 text-sm font-semibold text-white shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? "Sending Inquiry..." : "Submit Project Inquiry"}</span>
                </button>
              </form>
            )}
          </div>

          <aside className="lg:col-span-5 flex flex-col justify-between gap-4">
            <div className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 space-y-4">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-[#1565C0]">
                <Clock className="w-4 h-4" />
                <span>Response SLA &amp; Credentials</span>
              </div>
              <ul className="space-y-3 text-xs text-[#334155]">
                <li className="border-b border-[#DFE7EF] pb-2.5">
                  <strong className="block text-[#121826]">New Project Inquiries</strong>
                  Under 24 hours on business days
                </li>
                <li className="border-b border-[#DFE7EF] pb-2.5">
                  <strong className="block text-[#121826]">Active Client Support</strong>
                  S1 Critical under 2 hours · <Link href="/support" className="text-[#1565C0] underline">Support Desk</Link>
                </li>
                <li>
                  <strong className="block text-[#121826]">MSME Registration</strong>
                  <span className="font-mono">{COMPANY.registration.msmeUdyamNumber}</span>
                </li>
              </ul>
            </div>

            <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 space-y-3 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-[#121826]">
                <Calendar className="w-4 h-4 text-[#1565C0]" />
                <span>Prefer a Scheduled Call?</span>
              </div>
              <p className="text-xs text-[#52677C] leading-relaxed">
                Book a 1-on-1 architecture &amp; scoping call directly on our calendar.
              </p>
              <Link
                href="/book-consultation"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-[#121826] transition-colors"
              >
                <span>Book Consultation — ₹49</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#121826]">
                <CheckCircle2 className="w-4 h-4 text-[#1565C0]" />
                <span>Interactive Project Checklist</span>
              </div>
              <p className="text-xs text-[#52677C] leading-relaxed">
                Need a detailed technical scope? Complete our 40-point digital project checklist for an exact architecture &amp; pricing brief.
              </p>
              <Link
                href="/checklist"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#121826] hover:bg-[#1E293B] px-4 py-2.5 text-xs font-bold text-white transition-colors"
              >
                <span>Start Digital Checklist</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

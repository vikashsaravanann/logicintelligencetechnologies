"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Building2, Check, ChevronDown, Clock, CreditCard, FileCheck, HelpCircle, Lock, MessageSquare, RefreshCw, Shield, Sparkles } from "lucide-react";
import CheckoutDialog, { type CheckoutItem } from "@/components/checkout/checkout-dialog";
import { LOGIC_PLANS, type LogicPlan } from "@/config/logic-plans";
import { formatPaise, withGst } from "@/config/catalog";

type Props = {
  current: { planId: string; planName: string; until: string | null; sessionHours: number };
  prefill: { name: string; email: string; phone: string; company: string };
};

const FAQS = [
  {
    q: "How do usage limits work?",
    a: "Like Claude, there are two limits. A usage session starts with your first message and resets after a set number of hours (12 hours on your Logic Intelligence Technologies account, 10 on Plus, 5 on Pro and Max). A weekly limit resets every Monday at 12:00 am IST. Settings › Usage shows how much of each you have used and when it resets.",
  },
  {
    q: "When does my plan start?",
    a: "Straight away. As soon as Cashfree confirms your payment, your plan is activated on your account, your sidebar shows the plan name, and you receive a payment receipt and invoice by email.",
  },
  {
    q: "Is there auto-debit?",
    a: "No. One payment covers 30 days. Renew from this page whenever you want; renewing the same plan early adds 30 days to your current end date, so you never lose days.",
  },
  {
    q: "Can I upgrade from Plus to Pro or Max?",
    a: "Yes. Buying a higher plan starts it immediately with its higher limits for 30 days from the payment date.",
  },
  {
    q: "What can Logic Super Intelligence do?",
    a: "Answer everything about Logic Intelligence Technologies' services, prices, products and careers; show your own bookings, invoices, projects and tickets; help with coding, writing, business and study; draft emails, WhatsApp, Instagram DM and Telegram messages; and search the web for current information.",
  },
  {
    q: "Refunds?",
    a: "Refunds follow our Refund Policy. If something went wrong with a payment, raise a support ticket from Settings › Support and the Logic Intelligence Technologies team will help.",
  },
];

function SectionHeading({ id, eyebrow, title, body }: { id: string; eyebrow: string; title: string; body?: string }) {
  return (
    <div id={id} className="scroll-mt-32 text-center mb-10 max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-5">
        <div className="h-px flex-1 bg-[var(--lit-border-light,#DFE7EF)]" />
        <span className="text-xs font-mono font-bold tracking-[0.18em] text-[#1565C0] uppercase px-4 py-1.5 rounded-full bg-[#E7F3FF] border border-[#1565C0]/20 shadow-2xs">
          {eyebrow}
        </span>
        <div className="h-px flex-1 bg-[var(--lit-border-light,#DFE7EF)]" />
      </div>
      <h2 className="text-2xl sm:text-3xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">{title}</h2>
      {body ? <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">{body}</p> : null}
    </div>
  );
}

function PlanCard({ plan, isCurrent, onBuy }: { plan: LogicPlan; isCurrent: boolean; onBuy: (p: LogicPlan) => void }) {
  const [open, setOpen] = useState(false);
  const popular = !!plan.highlight;
  const total = plan.pricePaise !== null ? withGst(plan.pricePaise).totalPaise : null;
  return (
    <div
      className={`relative flex flex-col rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${
        popular
          ? "border-[#1FA9A2] ring-2 ring-[#1FA9A2]/20 bg-white shadow-md lit-liquid-glass"
          : "border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs hover:border-[#1565C0]/40"
      }`}
    >
      {popular || isCurrent ? (
        <div className="absolute -top-3.5 inset-x-0 flex justify-center">
          <div className={`${isCurrent ? "bg-[#1FA9A2]" : "bg-[var(--lit-navy,#0B2545)]"} text-white text-[10px] font-bold tracking-widest uppercase px-4 py-1 rounded-full shadow-sm whitespace-nowrap`}>
            {isCurrent ? "Your plan" : "Most Popular"}
          </div>
        </div>
      ) : null}
      <div className="p-7 flex flex-col flex-1">
        <div className="text-[10px] font-mono font-semibold tracking-[0.2em] text-[#1565C0] uppercase mb-2 text-center">Logic Super Intelligence</div>
        <h3 className="flex min-h-[3.5rem] items-center justify-center text-xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-2 text-center leading-snug">{plan.name}</h3>
        <p className="text-xs sm:text-sm text-slate-600 text-center leading-snug min-h-[3.75rem] mb-4">{plan.tagline}</p>

        <div className="flex flex-col items-center gap-1 pb-6 mb-6 border-b border-[var(--lit-border-light,#DFE7EF)] text-center">
          <div className="flex items-baseline gap-1">
            <span className="text-4xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] tracking-tight">{plan.priceLabel}</span>
            {plan.pricePaise !== null ? <span className="text-slate-500 text-sm font-medium">/mo</span> : null}
          </div>
          <span className="text-xs font-medium text-slate-500">{plan.pricePaise !== null ? "30 days · no auto-debit" : plan.period}</span>
          <span className="text-xs font-semibold text-[#1565C0]">{plan.usageLine}</span>
        </div>

        <ul className="space-y-3 flex-1">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-3">
              <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${popular ? "bg-teal-50 text-teal-600" : "bg-slate-100 text-slate-600"}`}>
                <Check className="w-2.5 h-2.5" />
              </div>
              <span className="text-xs sm:text-sm text-slate-700 leading-snug">{feature}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="mt-6 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#1565C0] hover:underline"
        >
          {open ? "Hide full specifications" : "View full specifications"}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {open ? (
          <div className="mt-4 space-y-4 rounded-xl bg-[#F5F9FD] border border-[var(--lit-border-light,#DFE7EF)] p-4">
            {plan.specs.map((g) => (
              <div key={g.title}>
                <p className="text-[10px] font-mono font-bold tracking-[0.16em] uppercase text-[#1565C0] mb-2">{g.title}</p>
                <ul className="space-y-1.5">
                  {g.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-xs text-slate-700 leading-snug">
                      <Check className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-px" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}

        <div className="mt-6 pt-6 border-t border-[var(--lit-border-light,#DFE7EF)]">
          {plan.pricePaise === null ? (
            <Link href="/logic/new" className="lit-btn-consult w-full">
              <MessageSquare className="w-4 h-4" aria-hidden />
              <span>Start chatting</span>
            </Link>
          ) : (
            <button type="button" onClick={() => onBuy(plan)} className="lit-btn-pay w-full">
              <CreditCard className="w-4 h-4" aria-hidden />
              <span>{isCurrent ? `Renew ${plan.name} — ${formatPaise(total!)}` : `Get ${plan.name} — ${formatPaise(total!)}`}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Logic Super Intelligence plans, laid out exactly like the website's Pricing page. */
export default function PlansClient({ current, prefill }: Props) {
  const [checkout, setCheckout] = useState<CheckoutItem | null>(null);
  const until = current.until ? new Date(current.until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : null;
  const cards = LOGIC_PLANS.filter((p) => p.id !== "enterprise");
  const enterprise = LOGIC_PLANS.find((p) => p.id === "enterprise")!;

  const buy = (plan: LogicPlan) => {
    if (plan.pricePaise === null) return;
    setCheckout({
      purpose: "logic_plan",
      slug: plan.id,
      title: `Logic Super Intelligence ${plan.name}`,
      subtitle: `${plan.usageLine} · 30 days`,
      ...withGst(plan.pricePaise),
      intake: "none",
      prefill: { name: prefill.name, email: prefill.email, phone: prefill.phone, company: prefill.company },
    });
  };

  return (
    <main className="min-h-dvh bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pb-20 overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-[var(--lit-border-light,#DFE7EF)] bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/logic/new" className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13.5px] font-semibold text-[var(--lit-navy,#0B2545)] hover:bg-[#F5F9FD]">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Back to chat
          </Link>
          <span className="inline-flex min-w-0 items-center gap-2">
            <Image src="/images/logos/circular/lit-logic-voice-256.png" alt="" width={28} height={28} className="h-7 w-7 shrink-0 rounded-full object-cover" />
            <span className="truncate text-[14px] font-bold text-[var(--lit-navy,#0B2545)]">Logic Super Intelligence</span>
          </span>
        </div>
      </header>

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 relative z-10">
        {/* Hero */}
        <div className="text-center mb-10 max-w-3xl mx-auto flex flex-col items-center gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Logic Super Intelligence Plans
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-poppins text-[#121826] tracking-tight leading-[1.08]">Plans that grow with you</h1>
          <p className="text-sm sm:text-base text-[#52677C] max-w-2xl mx-auto leading-relaxed">
            Every plan runs on Logic Opus 0.1 with the full knowledge of Logic Intelligence Technologies, live web search and your own account
            records. Paid plans are charged in INR through Cashfree for 30 days, with no auto-debit, and activate the moment you pay.
          </p>
          <p className="inline-flex flex-wrap items-center justify-center gap-x-1.5 rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-[#F5F9FD] px-4 py-1.5 text-xs sm:text-sm text-slate-700">
            <Sparkles className="h-4 w-4 text-[#1FA9A2]" aria-hidden />
            Your plan: <strong className="font-semibold text-[var(--lit-navy,#0B2545)]">{current.planName}</strong>
            <span className="text-slate-500">· usage resets every {current.sessionHours} hours{until ? ` · active until ${until}` : ""}</span>
          </p>
        </div>

        {/* Plans */}
        <section className="mb-16">
          <SectionHeading id="plans" eyebrow="Plans" title="Choose your plan" body="Start with your Logic Intelligence Technologies account, then upgrade when you need more usage." />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 pt-3">
            {cards.map((plan) => (
              <PlanCard key={plan.id} plan={plan} isCurrent={plan.id === current.planId} onBuy={buy} />
            ))}
          </div>
        </section>

        {/* Enterprise */}
        <section className="mb-24">
          <div className="rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-[#F5F9FD] p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-2xl text-center md:text-left">
              <p className="text-xs font-mono font-bold tracking-[0.18em] uppercase text-[#1565C0]">Enterprise</p>
              <h2 className="mt-2 text-2xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">{enterprise.tagline}</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {enterprise.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
                    <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/contact?topic=Logic%20Super%20Intelligence%20Enterprise" className="lit-btn lit-btn-primary shrink-0 justify-center">
              <Building2 className="w-4 h-4" aria-hidden />
              <span>Contact the team</span>
            </Link>
          </div>
        </section>

        {/* Compare */}
        <section className="mb-24 hidden md:block">
          <SectionHeading id="compare" eyebrow="Compare" title="Compare all specifications" />
          <div className="overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs">
            <table className="w-full table-fixed text-sm">
              <thead className="bg-[#F5F9FD]">
                <tr>
                  <th className="w-[28%] px-5 py-4 text-left font-semibold text-[var(--lit-navy,#0B2545)]">Specification</th>
                  {cards.map((p) => (
                    <th key={p.id} className={`px-4 py-4 text-center font-bold font-poppins ${p.highlight ? "text-[#1FA9A2]" : "text-[var(--lit-navy,#0B2545)]"}`}>
                      {p.id === "included" ? "Account" : p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
                {[
                  { k: "Price", v: cards.map((p) => (p.pricePaise === null ? "Included" : `${p.priceLabel} / month`)) },
                  { k: "Usage compared with your account", v: ["1×", "4×", "10×", "50×"] },
                  { k: "Usage session resets every", v: cards.map((p) => `${p.limits?.sessionHours} hours`) },
                  { k: "Weekly limit resets", v: cards.map(() => "Monday 12:00 am IST") },
                  { k: "Reply priority", v: ["Standard", "Faster", "Priority", "Highest"] },
                  { k: "Logic Opus 0.1 and full company knowledge", v: cards.map(() => true) },
                  { k: "Live web search", v: cards.map(() => true) },
                  { k: "Coding, writing and message drafts", v: cards.map(() => true) },
                  { k: "Projects with instructions", v: cards.map(() => true) },
                  { k: "Early access to new capabilities", v: [false, false, true, true] },
                  { k: "Priority support", v: [false, false, false, true] },
                  { k: "Receipt and invoice by email", v: ["—", true, true, true] },
                ].map((row) => (
                  <tr key={row.k}>
                    <td className="px-5 py-3.5 text-slate-700">{row.k}</td>
                    {row.v.map((cell, i) => (
                      <td key={i} className="px-4 py-3.5 text-center text-slate-700">
                        {cell === true ? <Check className="mx-auto h-4 w-4 text-teal-600" aria-label="Included" /> : cell === false ? <span className="text-slate-300" aria-label="Not included">—</span> : cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* How limits work */}
        <section className="mb-24">
          <SectionHeading id="limits" eyebrow="Usage" title="How usage limits work" body="Two simple limits keep Logic Super Intelligence fast for everyone." />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Clock, title: "Session limit", desc: "A session starts with your first message and resets after 12, 10 or 5 hours depending on your plan." },
              { icon: RefreshCw, title: "Weekly limit", desc: "Your weekly usage resets every Monday at 12:00 am IST. Settings › Usage shows exactly how much is left." },
              { icon: Sparkles, title: "Upgrade any time", desc: "Need more? Upgrade and your new limits apply the moment Cashfree confirms the payment." },
            ].map((item) => (
              <div key={item.title} className="flex flex-col items-center text-center bg-white border border-[var(--lit-border-light,#DFE7EF)] p-8 rounded-2xl shadow-xs hover:border-[#1565C0]/40 transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-[#E7F3FF] border border-[#1565C0]/20 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                  <item.icon className="w-5 h-5 text-[#1565C0]" />
                </div>
                <h3 className="text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-2">{item.title}</h3>
                <p className="text-slate-600 leading-relaxed text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Security */}
        <section className="mb-24">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-3">Security &amp; Privacy</h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">Your chats stay private to your account. Payments are handled by Cashfree.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: "Private chats", desc: "Only you can see your chats. The Logic Intelligence Technologies team sees usage counts, never your messages." },
              { icon: Lock, title: "Secure payments", desc: "Card and UPI details are entered on Cashfree’s secure page. We never see or store them." },
              { icon: FileCheck, title: "Invoices", desc: "Every payment produces a receipt and invoice, emailed instantly and kept in Settings › Billing." },
            ].map((item) => (
              <div key={item.title} className="flex flex-col items-center text-center bg-white border border-[var(--lit-border-light,#DFE7EF)] p-8 rounded-2xl shadow-xs hover:border-[#1565C0]/40 transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-[#E7F3FF] border border-[#1565C0]/20 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
                  <item.icon className="w-5 h-5 text-[#1565C0]" />
                </div>
                <h3 className="text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-2">{item.title}</h3>
                <p className="text-slate-600 leading-relaxed text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-3">Frequently Asked Questions</h2>
            <p className="text-slate-600 text-sm sm:text-base">Plans and billing, in plain words.</p>
          </div>
          <div className="space-y-4">
            {FAQS.map((faq) => (
              <div key={faq.q} className="bg-white border border-[var(--lit-border-light,#DFE7EF)] rounded-2xl p-6 shadow-xs">
                <div className="flex items-start gap-3.5">
                  <HelpCircle className="w-5 h-5 text-[#1565C0] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-2">{faq.q}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{faq.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <p className="text-center text-xs text-slate-500 mt-16 max-w-3xl mx-auto leading-relaxed">
          All prices in Indian Rupees and include all charges. No GST is charged: Logic Intelligence Technologies is not GST-registered yet. Refunds follow our{" "}
          <Link href="/refund-policy" className="underline hover:text-[#1565C0]">Refund Policy</Link>.
        </p>
      </div>
      <CheckoutDialog item={checkout} onClose={() => setCheckout(null)} />
    </main>
  );
}

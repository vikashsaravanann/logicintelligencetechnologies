'use client';
import { QuickAnswer } from "@/components/seo/quick-answer";
import { QUICK_ANSWERS } from "@/lib/seo/quick-answers";
import { CurrencyToggle, Price } from "@/components/pricing/currency";
import { GST_REGISTERED, GST_PRICE_NOTE } from "@/config/tax";

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, HelpCircle, Shield, Lock, FileCheck, ArrowRight, Search, CalendarCheck } from 'lucide-react';
import BackButton from '@/components/navigation/back-button';
import PurchaseActions from '@/components/checkout/purchase-actions';
import { RepairBanner } from '@/components/repair/repair-banner';
import {
  PACKAGE_PLANS,
  AGENT_PLANS,
  CHATBOT_CHANNELS,
  CONSULTATION_FEE_PAISE,
  HEALTHCARE_PLANS,
  NO_UPPER_PRICE_NOTE,
  SERVICE_STARTER_PLANS,
  VOICE_PLANS,
  formatPaise,
  recurringPlanCheckoutTotal,
  withGst,
  type RecurringPlan,
} from '@/config/catalog';
import { LOGIC_PLANS } from '@/config/logic-plans';
import { oneLineText } from '@/lib/brand-name';

const SECTIONS = [
  { id: 'logic-si', label: 'Logic Super Intelligence' },
  { id: 'consultation', label: 'Consultation' },
  { id: 'packages', label: 'Packages' },
  { id: 'ai-agents', label: 'AI Agents' },
  { id: 'voice-agents', label: 'AI Voice Agents' },
  { id: 'chatbots', label: 'Chatbot Channels' },
  { id: 'healthcare', label: 'Health Care' },
  { id: 'services', label: 'All 20 Services' },
  { id: 'maintenance', label: 'Maintenance' },
];

const FAQS = [
  {
    q: 'Are these final prices?',
    a: 'They are starting prices for a clearly defined baseline scope. There is no fixed upper price: if you need more pages, features or integrations, we quote the difference in writing before any work starts.',
  },
  {
    q: 'Can I pay online right away?',
    a: 'Yes. If the baseline scope fits your needs, press “Pay” on any plan. You pay securely through Logic Intelligence Technologies (UPI, cards, netbanking, wallets), and your invoice and receipt are emailed immediately.',
  },
  {
    q: 'What does the ₹49 consultation include?',
    a: 'A call with a LIT technical lead about your requirements. After the call we send a written, itemised quotation with a secure payment link.',
  },
  {
    q: 'Is GST included?',
    a: GST_REGISTERED
      ? 'Prices are shown before 18% GST. The checkout shows the GST amount and the total before you pay, and your tax invoice lists CGST/SGST or IGST.'
      : 'Logic Intelligence Technologies is not registered under GST yet, so no GST is charged: the price you see is the price you pay. Once we register, 18% GST will be added and shown at checkout.',
  },
  {
    q: 'What does the one-time setup fee cover?',
    a: 'Configuration, connecting your approved business content, the agreed integrations and onboarding. It is configuration of the AI on your content, not training a new AI model.',
  },
  {
    q: 'Is there a long-term contract?',
    a: 'Monthly plans run month to month. Project work follows the milestone schedule in your agreement.',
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
      <h2 className="text-2xl sm:text-3xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">{oneLineText(title)}</h2>
      {body ? <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">{body}</p> : null}
    </div>
  );
}

function PlanCard({ plan, group }: { plan: RecurringPlan; group: string }) {
  const total = recurringPlanCheckoutTotal(plan);
  const isPopular = plan.popular;
  return (
    <div
      className={`relative flex flex-col rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${
        isPopular
          ? 'border-[#1FA9A2] ring-2 ring-[#1FA9A2]/20 bg-white shadow-md lit-liquid-glass'
          : 'border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs hover:border-[#1565C0]/40'
      }`}
    >
      {isPopular && (
        <div className="absolute -top-3.5 inset-x-0 flex justify-center">
          <div className="bg-[var(--lit-navy,#0B2545)] text-white text-[10px] font-bold tracking-widest uppercase px-4 py-1 rounded-full shadow-sm whitespace-nowrap">
            Most Popular
          </div>
        </div>
      )}
      <div className="p-7 flex flex-col flex-1">
        <div className="text-[10px] font-mono font-semibold tracking-[0.2em] text-[#1565C0] uppercase mb-2 text-center">{group}</div>
        <h3 className="text-xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-4 text-center">{plan.name}</h3>

        <div className="flex flex-col items-center gap-1 pb-6 mb-6 border-b border-[var(--lit-border-light,#DFE7EF)] text-center">
          <div className="flex items-baseline gap-1">
            {plan.isFrom ? <span className="text-sm text-slate-500 font-medium">from</span> : null}
            <span className="text-4xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] tracking-tight">
              <Price paise={plan.monthlyPaise} />
            </span>
            <span className="text-slate-500 text-sm font-medium">/mo</span>
          </div>
          <span className="text-xs font-medium text-slate-500">
            + <Price paise={plan.setupPaise} /> one-time setup{GST_REGISTERED ? " · + 18% GST" : ""}
          </span>
          {plan.included ? <span className="text-xs font-semibold text-[#1565C0]">{plan.included}</span> : null}
        </div>

        <ul className="space-y-3 flex-1">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-3">
              <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isPopular ? 'bg-teal-50 text-teal-600' : 'bg-slate-100 text-slate-600'}`}>
                <Check className="w-2.5 h-2.5" />
              </div>
              <span className="text-xs sm:text-sm text-slate-700 leading-snug">{oneLineText(feature)}</span>
            </li>
          ))}
        </ul>

        <div className="mt-8 pt-6 border-t border-[var(--lit-border-light,#DFE7EF)]">
          {plan.isFrom ? (
            <Link
              href={`/book-consultation?topic=${encodeURIComponent(`${group} — ${plan.name}`)}`}
              className="lit-btn lit-btn-primary w-full justify-center"
            >
              <CalendarCheck className="w-4 h-4" aria-hidden />
              <span>Book Consultation — ₹49</span>
            </Link>
          ) : (
            <PurchaseActions
              payLabel={`Get ${plan.name} — ${formatPaise(total.totalPaise)}`}
              consultTopic={`${group} — ${plan.name}`}
              item={{
                purpose: plan.group,
                slug: plan.slug,
                title: `${group} — ${plan.name}`,
                subtitle: `Setup ${formatPaise(plan.setupPaise)} + first month ${formatPaise(plan.monthlyPaise)}`,
                ...total,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function PricingPage() {
  const [query, setQuery] = useState('');
  const services = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SERVICE_STARTER_PLANS;
    return SERVICE_STARTER_PLANS.filter(
      (s) => s.name.toLowerCase().includes(q) || s.baselineScope.some((b) => b.toLowerCase().includes(q))
    );
  }, [query]);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20 overflow-x-hidden"
    >
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="mb-6">
          <BackButton fallbackHref="/" label="Back to Home" inline />
        </div>

        {/* Hero */}
        <div className="text-center mb-10 max-w-3xl mx-auto flex flex-col items-center gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            Transparent Starting Prices
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-poppins text-[#121826] tracking-tight leading-[1.08]">
            Simple, Transparent Pricing
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] max-w-2xl mx-auto leading-relaxed">
            Every product and service has a published starting price and a clear baseline scope. Pay the starting plan online if
            it fits, or book a ₹49 consultation and we will quote your exact requirements.
          </p>
        </div>

        <QuickAnswer question={QUICK_ANSWERS[2].q} answer={QUICK_ANSWERS[2].a} className="mb-8 px-0 sm:px-0" />
        <CurrencyToggle className="mb-6" />

        {/* Jump links */}
        <nav aria-label="Pricing sections" className="flex flex-wrap justify-center gap-2 mb-16">
          {SECTIONS.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="px-4 py-2 rounded-full text-xs font-semibold border border-[var(--lit-border-light,#DFE7EF)] bg-white text-slate-700 hover:border-[#1565C0]/40 hover:text-[#1565C0] transition-colors"
            >
              {s.label}
            </a>
          ))}
        </nav>

        {/* Logic Super Intelligence Plans */}
        <section id="logic-si" className="scroll-mt-32 mb-24">
          <SectionHeading
            id="logic-si-heading"
            eyebrow="Logic Super Intelligence"
            title="AI Workspace Subscriptions (Included, Plus, Pro, Max, Team & Enterprise)"
            body="Uniting Logic Swift, Core, Prism, Forge and Apex with scanned PDF/exam solving, Tamil & English voice, API access, and transparent token budgets."
          />
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
            {LOGIC_PLANS.slice(0, 4).map((p) => {
              const isPopular = Boolean(p.highlight);
              return (
                <article
                  key={p.id}
                  className={`relative flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition-all duration-300 hover:-translate-y-1 ${
                    isPopular
                      ? 'border-[#0A0A0C] ring-2 ring-[#0A0A0C]/15 shadow-md'
                      : 'border-[var(--lit-border-light,#DFE7EF)] hover:border-[#1565C0]/40'
                  }`}
                >
                  {p.highlight ? (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0A0A0C] px-3 py-1 text-[10.5px] font-bold uppercase tracking-wider text-white">
                      {p.highlight}
                    </span>
                  ) : null}
                  <div>
                    <h3 className={`${p.id === 'included' ? 'text-[14px]' : 'text-lg'} flex min-h-[2.75rem] items-center justify-center font-bold font-poppins text-[#0A0A0C] text-center`}>{oneLineText(p.name)}</h3>
                    <p className="mt-3 text-center">
                      <span className="text-3xl font-bold font-poppins text-[#0A0A0C]">{p.priceLabel}</span>
                      <span className="block text-[11px] text-slate-500 mt-1">{p.period}</span>
                    </p>
                    <p className="mt-2 text-center text-xs font-semibold text-[#1565C0]">{p.usageLine}</p>
                    <ul className="mt-5 space-y-2">
                      {p.features.slice(0, 4).map((f) => (
                        <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
                          <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                          <span>{oneLineText(f)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    href={p.id === 'included' ? '/logic/new' : `/logic/plans?plan=${p.id}`}
                    className={`mt-6 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl text-sm font-semibold transition ${
                      isPopular
                        ? 'bg-[#0A0A0C] text-white hover:bg-[#1E293B]'
                        : 'border border-[#CBD5E1] bg-[#F8FAFC] text-[#0A0A0C] hover:bg-[#0A0A0C] hover:text-white'
                    }`}
                  >
                    {p.id === 'included' ? 'Open Logic' : `Choose ${p.name}`}
                  </Link>
                </article>
              );
            })}
          </div>
          <div className="mt-5 grid gap-5 grid-cols-1 md:grid-cols-2">
            {LOGIC_PLANS.slice(4).map((p) => (
              <article
                key={p.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[#F8FAFC] p-6 shadow-xs sm:flex-row sm:items-center sm:gap-6"
              >
                <div>
                  <h3 className="text-lg font-bold font-poppins text-[#0A0A0C]">{p.name}</h3>
                  <p className="mt-1 text-xs font-semibold text-[#1565C0]">{p.usageLine}</p>
                  <p className="mt-2 text-sm text-slate-600">{p.tagline}</p>
                </div>
                <Link
                  href="/console/contact-sales"
                  className="mt-4 inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-[#0D1B3E] px-5 text-sm font-semibold text-white transition hover:bg-[#162C5B] sm:mt-0"
                >
                  Contact Sales
                </Link>
              </article>
            ))}
          </div>
          <div className="mt-5 flex justify-center">
            <Link
              href="/logic/plans"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1565C0] hover:underline"
            >
              <span>Compare all Logic SI plans &amp; Enterprise quotas</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* ₹49 consultation */}
        <section id="consultation" className="scroll-mt-32 mb-24">
          <div className="rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-[#F5F9FD] p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="max-w-2xl text-center md:text-left">
              <p className="text-xs font-mono font-bold tracking-[0.18em] uppercase text-[#1565C0]">Not sure what you need?</p>
              <h2 className="mt-2 text-2xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">
                Book a consultation — {formatPaise(CONSULTATION_FEE_PAISE)}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Tell us your requirements, pay ₹49 online, and talk to a LIT technical lead. Within one business day
                after the call you receive an itemised quotation with a secure payment link.
              </p>
            </div>
            <Link href="/book-consultation" className="lit-btn lit-btn-primary shrink-0 justify-center">
              <CalendarCheck className="w-4 h-4" aria-hidden />
              <span>Book Consultation — ₹49</span>
            </Link>
          </div>
        </section>

        {/* Packages */}
        <section className="mb-24">
          <SectionHeading
            id="packages"
            eyebrow="Packages"
            title="Ready-made packages"
            body="Bundles of our most-requested services, priced below buying each part separately."
          />
          <div className="grid gap-6 grid-cols-1 md:grid-cols-3">
            {PACKAGE_PLANS.map((p) => {
              const price = withGst(p.startingPricePaise);
              const popular = p.slug === 'business-pro-pack';
              return (
                <article
                  key={p.slug}
                  className={`relative flex flex-col rounded-2xl border bg-white p-6 shadow-xs ${
                    popular ? 'border-[#6D4AFF] ring-2 ring-[#6D4AFF]/15' : 'border-[var(--lit-border-light,#DFE7EF)]'
                  }`}
                >
                  {popular ? (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#6D4AFF] px-3 py-1 text-[11px] font-semibold text-white">
                      Most popular
                    </span>
                  ) : null}
                  <h3 className="text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] text-center">
                    <Link href={`/packages/${p.slug}`} className="hover:text-[#1565C0]">
                      {p.name}
                    </Link>
                  </h3>
                  <p className="mt-3 text-center">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-500">from</span>
                    <span className="text-3xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]"><Price paise={p.startingPricePaise} /></span>
                    <span className="block text-[11px] text-slate-500 mt-1">{GST_PRICE_NOTE}</span>
                  </p>
                  <ul className="mt-5 space-y-2 flex-1">
                    {p.baselineScope.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-sm text-slate-700">
                        <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                  <PurchaseActions
                    className="mt-6"
                    payLabel={`Pay ${formatPaise(price.totalPaise)}`}
                    consultTopic={p.name}
                    item={{
                      purpose: 'service_starter',
                      slug: p.slug,
                      title: `${p.name} — Starting Plan`,
                      subtitle: p.baselineScope.join(' · '),
                      ...price,
                    }}
                  />
                  <Link href={`/packages/${p.slug}`} className="mt-3 text-center text-xs font-semibold text-[#1565C0] hover:underline">
                    Full specifications
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        {/* AI Agents */}
        <section className="mb-24">
          <SectionHeading
            id="ai-agents"
            eyebrow="AI Agents"
            title="AI Agent for your website and support"
            body="An AI assistant that answers from your approved content, captures leads and hands over to your team."
          />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto">
            {AGENT_PLANS.map((p) => (
              <PlanCard key={p.slug} plan={p} group="AI Agent" />
            ))}
          </div>
        </section>

        {/* Voice */}
        <section className="mb-24">
          <SectionHeading
            id="voice-agents"
            eyebrow="AI Voice Agents"
            title="AI Voice Agent for your phone line"
            body="Answers calls, qualifies leads, books appointments and escalates to a person when needed."
          />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto">
            {VOICE_PLANS.map((p) => (
              <PlanCard key={p.slug} plan={p} group="AI Voice Agent" />
            ))}
          </div>
        </section>

        {/* Chatbot channels */}
        <section className="mb-24">
          <SectionHeading
            id="chatbots"
            eyebrow="AI Chatbot & Agent Integrations"
            title="One price per channel"
            body="Add an AI chatbot to the apps your customers already use. Prices depend on your requirements; these are starting prices for one bot on one channel."
          />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {CHATBOT_CHANNELS.map((p) => (
              <PlanCard key={p.slug} plan={p} group="Chatbot" />
            ))}
          </div>
        </section>

        {/* Health Care */}
        <section className="mb-24">
          <SectionHeading
            id="healthcare"
            eyebrow="Health Care"
            title="Health Care platform for clinics and hospitals"
            body="Appointments, patient records, billing and department workflows, set up and configured for your organisation."
          />
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {HEALTHCARE_PLANS.map((p) => (
              <PlanCard key={p.slug} plan={p} group="Health Care" />
            ))}
          </div>
        </section>

        {/* All 20 services */}
        <section className="mb-24">
          <SectionHeading
            id="services"
            eyebrow={`All ${SERVICE_STARTER_PLANS.length} Services`}
            title="Starting price for every service"
            body={NO_UPPER_PRICE_NOTE}
          />
          <div className="max-w-md mx-auto mb-8 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search services (e.g. website, CRM, app)"
              aria-label="Search services"
              className="w-full pl-11 pr-4 py-3 rounded-full bg-white border border-[var(--lit-border-light,#DFE7EF)] text-sm focus:outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15"
            />
          </div>
          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => {
              const price = withGst(s.startingPricePaise);
              return (
                <article
                  key={s.slug}
                  className="relative flex flex-col rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs hover:border-[#1565C0]/40 hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="p-7 flex flex-col flex-1">
                    <div className="text-[10px] font-mono font-semibold tracking-[0.2em] text-[#1565C0] uppercase mb-2 text-center">Service</div>
                    <h3 className="text-lg sm:text-xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-4 text-center leading-snug">
                      <Link href={`/services/${s.slug}`} className="hover:text-[#1565C0]">
                        {s.name}
                      </Link>
                    </h3>
                    <div className="flex flex-col items-center gap-1 pb-6 mb-6 border-b border-[var(--lit-border-light,#DFE7EF)] text-center">
                      <div className="flex items-baseline gap-1">
                        <span className="text-sm text-slate-500 font-medium">from</span>
                        <span className="text-4xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] tracking-tight">
                          <Price paise={s.startingPricePaise} />
                        </span>
                        {s.unit === 'month' ? <span className="text-slate-500 text-sm font-medium">/mo</span> : null}
                      </div>
                      <span className="text-xs font-medium text-slate-500">Starting price · {GST_PRICE_NOTE}</span>
                    </div>
                    <ul className="space-y-3 flex-1">
                      {s.baselineScope.map((b) => (
                        <li key={b} className="flex items-start gap-3">
                          <div className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5 bg-slate-100 text-slate-600">
                            <Check className="w-2.5 h-2.5" />
                          </div>
                          <span className="text-xs sm:text-sm text-slate-700 leading-snug">{b}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-8 pt-6 border-t border-[var(--lit-border-light,#DFE7EF)]">
                      <PurchaseActions
                        layout="stack"
                        payLabel={`Pay ${formatPaise(price.totalPaise)}`}
                        consultTopic={s.name}
                        item={{
                          purpose: 'service_starter',
                          slug: s.slug,
                          title: `${s.name} — Starting Plan`,
                          subtitle: s.baselineScope.join(' · '),
                          ...price,
                        }}
                      />
                      <Link
                        href={`/services/${s.slug}#specs`}
                        className="mt-4 flex items-center justify-center gap-1 text-xs font-bold uppercase tracking-wider text-[var(--lit-navy,#0B2545)] hover:text-[#1565C0] transition-colors"
                      >
                        <span>View Specifications</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#1FA9A2]" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {services.length === 0 ? (
            <p className="text-center text-sm text-slate-500 mt-6">
              No service matches “{query}”. <Link href="/book-consultation" className="text-[#1565C0] underline">Book a consultation</Link> and tell us what you need.
            </p>
          ) : null}
        </section>

        {/* Maintenance */}
        <RepairBanner className="mx-auto -mt-12 mb-24 max-w-4xl" />

        <section id="maintenance" className="scroll-mt-32 mb-24">
          <div className="bg-gradient-to-r from-emerald-950 via-[#0B2545] to-[#134074] rounded-3xl p-8 sm:p-10 border border-emerald-500/30 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
            <div className="space-y-2 max-w-2xl">
              <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
                After launch
              </span>
              <h3 className="text-2xl font-bold font-poppins">Maintenance &amp; Care plans for every service</h3>
              <p className="text-sm text-slate-200 leading-relaxed">
                Fixed monthly prices for each of our {SERVICE_STARTER_PLANS.length} services, in three levels: Essential, Growth and Priority.
                Security updates, monitoring, fixes and small improvements, with GST shown upfront.
              </p>
            </div>
            <Link
              href="/maintenance/plans"
              className="shrink-0 px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-sm"
            >
              <span>View Maintenance Plans</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Maintenance at a glance: stacked cards on phones, full table from md up */}
          <div className="mt-8">
            <p className="text-xs text-slate-500 mb-4 text-center">Monthly price per service · {GST_PRICE_NOTE} · annual billing = 12 months</p>
            <ul className="block md:hidden space-y-3">
              {SERVICE_STARTER_PLANS.map((s) => (
                <li key={s.slug} className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4">
                  <p className="text-sm font-bold font-poppins text-[var(--lit-navy,#0B2545)]">{s.name}</p>
                  <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                    {(['essential', 'growth', 'priority'] as const).map((t) => (
                      <div key={t} className="rounded-xl bg-slate-50 px-2 py-2">
                        <dt className="text-[10px] uppercase tracking-wider text-slate-500">{t}</dt>
                        <dd className="text-sm font-bold text-[var(--lit-navy,#0B2545)]"><Price paise={s.maintenance[t]} /></dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
            <div className="hidden md:block overflow-x-auto rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="text-left font-semibold px-5 py-3">Service</th>
                    <th scope="col" className="text-right font-semibold px-5 py-3">Essential / mo</th>
                    <th scope="col" className="text-right font-semibold px-5 py-3">Growth / mo</th>
                    <th scope="col" className="text-right font-semibold px-5 py-3">Priority / mo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
                  {SERVICE_STARTER_PLANS.map((s) => (
                    <tr key={s.slug} className="hover:bg-slate-50/60">
                      <th scope="row" className="text-left font-semibold text-[var(--lit-navy,#0B2545)] px-5 py-3">{s.name}</th>
                      <td className="text-right tabular-nums px-5 py-3"><Price paise={s.maintenance.essential} /></td>
                      <td className="text-right tabular-nums px-5 py-3"><Price paise={s.maintenance.growth} /></td>
                      <td className="text-right tabular-nums px-5 py-3"><Price paise={s.maintenance.priority} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Security */}
        <section className="mb-24">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-3">Security &amp; Privacy</h2>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
              Designed with privacy and access control in mind. Actual compliance depends on deployment configuration, providers and contracts.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: Shield, title: 'Data Ownership', desc: 'Your business content and customer data stay under your control under the agreed processing terms.' },
              { icon: Lock, title: 'Secure Payments', desc: 'Card and UPI details are processed over encrypted payment sessions handled by Logic Intelligence Technologies. We never see or store your card details.' },
              { icon: FileCheck, title: 'Invoices', desc: 'Every payment produces an invoice and receipt, emailed instantly and kept in your client portal.' },
            ].map((item) => (
              <div key={item.title} className="flex flex-col items-center text-center bg-white border border-[var(--lit-border-light,#DFE7EF)] p-8 rounded-2xl shadow-xs hover:border-[#1565C0]/40 transition-all duration-300 group">
                <div className="w-12 h-12 rounded-xl bg-[#E7F3FF] border border-[#1565C0]/20 flex items-center justify-center mb-5 text-[#1565C0] group-hover:scale-105 transition-transform">
                  <item.icon className="w-5 h-5 text-[#1565C0]" />
                </div>
                <h3 className="text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-2">{oneLineText(item.title)}</h3>
                <p className="text-slate-600 leading-relaxed text-sm">{oneLineText(item.desc)}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQs */}
        <section className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-3">Frequently Asked Questions</h2>
            <p className="text-slate-600 text-sm sm:text-base">Pricing and billing, in plain words.</p>
          </div>
          <div className="space-y-4">
            {FAQS.map((faq) => (
              <div key={faq.q} className="bg-white border border-[var(--lit-border-light,#DFE7EF)] rounded-2xl p-6 shadow-xs">
                <div className="flex items-start gap-3.5">
                  <HelpCircle className="w-5 h-5 text-[#1565C0] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-2">{oneLineText(faq.q)}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{oneLineText(faq.a)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <p className="text-center text-xs text-slate-500 mt-16 max-w-3xl mx-auto leading-relaxed">
          All prices in Indian Rupees. {GST_REGISTERED ? "Prices exclude 18% GST unless stated." : "No GST is charged: LIT is not GST-registered yet."} Starting prices cover the baseline scope listed; work
          beyond it is quoted in writing before it begins. Third-party usage fees (for example Meta conversation charges) are billed at cost.
        </p>
      </div>
    </main>
  );
}

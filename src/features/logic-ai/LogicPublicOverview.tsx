import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, Globe, Mic, Sparkles, ShieldCheck } from "lucide-react";
import { LOGIC_MODELS } from "@/config/logic-models";
import { LOGIC_PLANS } from "@/config/logic-plans";
import { QUICK_ANSWERS } from "@/lib/seo/quick-answers";
import { QuickAnswer } from "@/components/seo/quick-answer";
import { COMPANY } from "@/config/company";
import { SITE, faqPage, logicSuperIntelligenceNode } from "@/lib/seo/schema";

const LOGIC_FAQS: Array<{ q: string; a: string }> = [
  {
    q: "What is Logic Super Intelligence?",
    a: "Logic Super Intelligence (Logic SI) is the AI assistant and multimodal workspace built by Logic Intelligence Technologies in Coimbatore, India, combining Logic Opus 0.1, Logic Cadence 0.1 and Logic Symphony 0.1.",
  },
  {
    q: "Are Logic Opus 0.1, Logic Cadence 0.1 and Logic Symphony 0.1 available on the account plan?",
    a: "Yes. All three models — Logic Opus 0.1, Logic Cadence 0.1 and Logic Symphony 0.1 — are accessible across Account Included, Plus (₹499/mo), Pro (₹1,099/mo), Max (₹4,999/mo) and Enterprise plans, with usage governed by transparent token budgets.",
  },
  {
    q: "Can Logic Super Intelligence read PDFs, scanned exam question papers and voice prompts?",
    a: "Yes. It extracts structured tables from digital PDFs, automatically renders scanned PDF pages for visual reading, accepts universal voice input across mobile and desktop browsers, and speaks replies aloud in a natural neural voice.",
  },
  {
    q: "How are usage limits measured?",
    a: "Session windows and weekly limits track real token consumption across chat, document analysis and research workflows. Upgrading to Plus, Pro or Max expands session and weekly token allowances.",
  },
];

export default function LogicPublicOverview() {
  const qa = QUICK_ANSWERS.find((q) => /Logic Super Intelligence/i.test(q.q)) ?? QUICK_ANSWERS[0];

  return (
    <main className="min-h-screen bg-white text-[#121826]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [logicSuperIntelligenceNode(), faqPage(`${SITE}/logic`, LOGIC_FAQS)],
          }),
        }}
      />

      <section className="border-b border-[#DFE7EF] bg-gradient-to-b from-[#F4F9FF] via-white to-white px-5 pb-14 pt-16 sm:px-8 sm:pt-24">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#BFDBFE] bg-[#E7F3FF] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1565C0]">
            <Sparkles className="h-3.5 w-3.5" />
            Logic Intelligence Technologies · Multimodal AI
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0B2545] sm:text-5xl sm:leading-[1.08]">
            Logic Super Intelligence
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#52677C] sm:text-base">
            One fast, multilingual AI workspace uniting{" "}
            <strong className="font-semibold text-[#121826]">Logic Opus 0.1</strong>,{" "}
            <strong className="font-semibold text-[#121826]">Logic Cadence 0.1</strong> and{" "}
            <strong className="font-semibold text-[#121826]">Logic Symphony 0.1</strong> — with PDF &amp; scanned document OCR, universal voice input, natural speech read-aloud, live web research and coding.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/logic/new"
              className="inline-flex items-center gap-2 rounded-full bg-[#1565C0] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0D47A1]"
            >
              <span>Launch Workspace</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-full border border-[#CBD5E1] bg-white px-6 py-3 text-sm font-semibold text-[#0B2545] transition hover:bg-[#F8FAFC]"
            >
              <span>View Token Plans</span>
            </Link>
          </div>
        </div>
      </section>

      <QuickAnswer question={qa.q} answer={qa.a} className="py-10" />

      <section className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <h2 className="text-xl font-bold tracking-tight text-[#0B2545] sm:text-2xl">
          Three Specialized AI Models Included
        </h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          {LOGIC_MODELS.map((m) => (
            <div key={m.id} className="rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-xs">
              <p className="text-base font-bold text-[#0B2545]">{m.label}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#52677C]">{m.description}</p>
              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#1565C0]">
                Available on all tiers
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <h2 className="text-xl font-bold tracking-tight text-[#0B2545] sm:text-2xl">
          Built for Real Work, Study &amp; Engineering
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: FileText, title: "PDF & Scanned OCR", body: "Extracts tables cleanly from PDFs and reads scanned exam & business documents visually." },
            { icon: Mic, title: "Cross-Device Voice", body: "Speak in English, Tamil or Tanglish on mobile, MacBook or desktop, plus natural neural TTS read-aloud." },
            { icon: Globe, title: "Live Research & Web", body: "Combines uploaded files with current news, exams, market rates, weather and Wikipedia knowledge." },
            { icon: ShieldCheck, title: "Grounded & Transparent", body: "Explicit source citations, human confirmation gates and DPDP-compliant privacy controls." },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-5">
              <item.icon className="h-5 w-5 text-[#1565C0]" />
              <h3 className="mt-3 text-sm font-bold text-[#0B2545]">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#52677C]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <h2 className="text-xl font-bold tracking-tight text-[#0B2545] sm:text-2xl">
          Token-Based Plans (INR)
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LOGIC_PLANS.slice(0, 4).map((plan) => (
            <div key={plan.id} className="rounded-2xl border border-[#DFE7EF] bg-white p-5">
              <p className="text-sm font-bold text-[#0B2545]">{plan.name}</p>
              <p className="mt-1 text-2xl font-extrabold text-[#1565C0]">{plan.priceLabel}</p>
              <p className="text-xs text-[#52677C]">{plan.period}</p>
              <ul className="mt-3 space-y-1.5 text-xs text-[#475569]">
                {plan.features.slice(0, 3).map((f) => (
                  <li key={f} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0EA5E9]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 pb-16 pt-8 sm:px-8">
        <h2 className="text-xl font-bold tracking-tight text-[#0B2545] sm:text-2xl">Frequently Asked Questions</h2>
        <div className="mt-4 space-y-3">
          {LOGIC_FAQS.map((f) => (
            <details key={f.q} className="rounded-2xl border border-[#DFE7EF] bg-white p-4" open>
              <summary className="cursor-pointer text-sm font-semibold text-[#0B2545]">{f.q}</summary>
              <p className="mt-2 text-sm leading-relaxed text-[#52677C]">{f.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-[#64748B]">
          Engineered by {COMPANY.legalName} ·{" "}
          <Link href="/ai-transparency" className="text-[#1565C0] hover:underline">AI Transparency</Link> ·{" "}
          <Link href="/privacy" className="text-[#1565C0] hover:underline">Privacy Policy</Link> ·{" "}
          <Link href="/book-consultation" className="text-[#1565C0] hover:underline">Book ₹49 Consultation</Link>
        </p>
      </section>
    </main>
  );
}

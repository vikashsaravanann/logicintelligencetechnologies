import Link from "next/link";
import { LOGIC_MODELS } from "@/config/logic-models";
import { LOGIC_PLANS } from "@/config/logic-plans";
import { QUICK_ANSWERS } from "@/lib/seo/quick-answers";
import { QuickAnswer } from "@/components/seo/quick-answer";
import { COMPANY } from "@/config/company";
import { SITE, faqPage, logicSuperIntelligenceNode } from "@/lib/seo/schema";
import { LogicPublicMotion } from "./LogicPublicMotion";
import { oneLineText } from "@/lib/brand-name";

const LOGIC_FAQS: Array<{ q: string; a: string }> = [
  {
    q: "What is Logic Super Intelligence?",
    a: "Logic Super Intelligence (Logic SI) is the AI assistant and multimodal workspace built by Logic Intelligence Technologies in Coimbatore, India, with five models: Logic Swift, Core, Prism, Forge and Apex 1.0.",
  },
  {
    q: "Which Logic models come with each plan?",
    a: "Logic Swift, Core, Prism and Forge come with every account. Plus gives larger token budgets, and Pro, Max, Team and Enterprise add Logic Apex 1.0.",
  },
  {
    q: "Can Logic Super Intelligence read PDFs, scanned exam question papers and voice prompts?",
    a: "Yes. It extracts structured tables from digital PDFs, automatically renders scanned PDF pages for visual reading, accepts universal voice input across mobile and desktop browsers, and speaks replies aloud in a natural neural voice.",
  },
  {
    q: "How are usage limits measured?",
    a: "Session windows and weekly limits track real token consumption across chat, document analysis and research workflows. Upgrading to Plus, Pro or Max expands session and weekly token allowances immediately.",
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

      <LogicPublicMotion
        models={LOGIC_MODELS}
        plans={LOGIC_PLANS.slice(0, 4)}
      />

      <QuickAnswer question={qa.q} answer={qa.a} className="py-8" />

      <section className="mx-auto max-w-4xl px-5 pb-16 pt-6 sm:px-8">
        <h2 className="text-xl font-bold tracking-tight text-[#0A0A0C] sm:text-2xl">Frequently Asked Questions</h2>
        <div className="mt-4 space-y-3">
          {LOGIC_FAQS.map((f) => (
            <details key={f.q} className="rounded-2xl border border-[#DFE7EF] bg-white p-4" open>
              <summary className="cursor-pointer text-sm font-semibold text-[#0A0A0C]">{oneLineText(f.q)}</summary>
              <p className="mt-2 text-sm leading-relaxed text-[#52677C]">{oneLineText(f.a)}</p>
            </details>
          ))}
        </div>
        <p className="mt-8 text-center text-xs text-[#64748B]">
          Engineered by {COMPANY.nameOnOneLine} ·{" "}
          <Link href="/ai-transparency" className="text-[#1565C0] hover:underline">AI Transparency</Link> ·{" "}
          <Link href="/privacy" className="text-[#1565C0] hover:underline">Privacy Policy</Link> ·{" "}
          <Link href="/logic/plans" className="text-[#1565C0] hover:underline">Plans &amp; Pricing</Link> ·{" "}
          <Link href="/book-consultation" className="text-[#1565C0] hover:underline">Book ₹49 Consultation</Link>
        </p>
      </section>
    </main>
  );
}

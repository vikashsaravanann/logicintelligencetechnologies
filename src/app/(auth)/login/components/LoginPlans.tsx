"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Check, ChevronDown, ChevronRight, Sparkles, Store } from "lucide-react";

const INDIVIDUAL_CARDS = [
  {
    id: "included",
    name: "Account",
    subtitle: "Included with LIT",
    price: "Included",
    note: "With your LIT account",
    cta: "Start with account",
    href: "#login-auth-card",
    features: [
      "Chat on web & desktop",
      "Access Logic Opus 0.1, Cadence 0.1 & Symphony 0.1",
      "Search the web & read PDFs, scanned exams & docs",
      "Export clean .md, .docx & .pdf files",
      "Developer quickstart API keys (up to 2)",
    ],
  },
  {
    id: "plus",
    name: "Plus",
    subtitle: "4× daily & weekly capacity",
    price: "₹499",
    note: "Per month · 30 days one-time payment",
    cta: "Get Plus",
    href: "/logic/plans",
    features: [
      "Everything in Account, plus:",
      "4× higher token capacity (750K tokens/wk)",
      "Faster 10-hour rolling session resets",
      "Full in-depth solutions & multi-page research",
      "5 custom assistants with tailored instructions",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    subtitle: "For everyday engineering & research",
    price: "₹1,099",
    note: "Per month · 30 days one-time payment",
    cta: "Get Pro",
    href: "/logic/plans",
    highlight: true,
    features: [
      "Everything in Plus, plus:",
      "10× token capacity (1.8M tokens/wk, 5-hr resets)",
      "Personal Intelligence long-term memory",
      "Task, Voice & Browser modes unlocked",
      "100 custom assistants & 10 developer API keys",
    ],
  },
  {
    id: "max",
    name: "Max",
    subtitle: "For teams & heavy daily builders",
    price: "₹4,999",
    note: "Per month · 30 days one-time payment",
    cta: "Get Max",
    href: "/logic/plans",
    features: [
      "Everything in Pro, plus:",
      "5× Pro capacity (9M tokens/wk, highest queue priority)",
      "25 scoped API keys & MCP full memory access",
      "First Beta access to Connectors & Mobile Apps",
      "Priority human engineering support",
    ],
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "What is Logic Super Intelligence and how does it work?",
    a: "Logic Super Intelligence is an AI assistant engineered by Logic Intelligence Technologies in Coimbatore, India. Powered by Logic Opus 0.1, Logic Cadence 0.1, and Logic Symphony 0.1, it combines grounded company knowledge, document vision OCR, live web search, coding & CLI prompt tools, and your LIT portal workspace.",
  },
  {
    q: "What should I use Logic Super Intelligence for?",
    a: "Use it for full-stack development, system architecture, generating ready-to-download .md/.docx/.pdf deliverables, solving 10th/12th/UG/PG exam papers and study plans, Tamil/Tanglish/English communication drafts, project estimations, and connecting MCP tools into Claude Code, Codex CLI, Cursor, and Antigravity.",
  },
  {
    q: "How much does it cost to use?",
    a: "Logic Opus 0.1, Cadence 0.1, and Symphony 0.1 are included with every verified Logic Intelligence Technologies account with rolling 12-hour session & weekly token limits. Plus (₹499/mo), Pro (₹1,099/mo), and Max (₹4,999/mo) expand your token budgets and unlock Personal Intelligence memory, 5-hour resets, and developer API limits.",
  },
  {
    q: "How do I install the Desktop app or connect MCP?",
    a: "Visit our Downloads hub (/downloads) for macOS (.dmg) and Windows (.exe/.msi) desktop packages, or open /docs/mcp & /console to create a scoped key and connect in seconds.",
  },
] as const;

export function LoginPlans({ onFocusEmail }: { onFocusEmail: () => void }) {
  const [group, setGroup] = useState<"individual" | "team">("individual");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
      {/* Explore plans */}
      <section className="py-10">
        <h2 className="text-center font-lora text-[clamp(2rem,4vw,2.75rem)] font-medium tracking-tight text-[#141413]">
          Explore plans
        </h2>
        <div className="mt-6 flex justify-center">
          <div
            role="tablist"
            aria-label="Plan category"
            className="inline-flex rounded-xl border border-[#DFE7EF] bg-[#F1F3F5] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={group === "individual"}
              onClick={() => setGroup("individual")}
              className={`rounded-lg px-4 py-2 text-[13.5px] font-medium transition ${
                group === "individual" ? "bg-white text-[#141413] shadow-2xs ring-1 ring-black/10" : "text-[#52677C] hover:text-[#141413]"
              }`}
            >
              Individual
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={group === "team"}
              onClick={() => setGroup("team")}
              className={`rounded-lg px-4 py-2 text-[13.5px] font-medium transition ${
                group === "team" ? "bg-white text-[#141413] shadow-2xs ring-1 ring-black/10" : "text-[#52677C] hover:text-[#141413]"
              }`}
            >
              Team and Enterprise
            </button>
          </div>
        </div>

        {group === "individual" ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {INDIVIDUAL_CARDS.map((card) => (
              <div
                key={card.id}
                className={`flex flex-col rounded-3xl border bg-white p-6 shadow-2xs transition hover:shadow-md ${
                  "highlight" in card && card.highlight ? "border-[#141413] ring-1 ring-[#141413]/15" : "border-[#DFE7EF]"
                }`}
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[#DFE7EF] bg-[#F7F9FC] text-[#141413]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="font-lora text-[26px] font-medium text-[#141413]">{card.name}</h3>
                <p className="text-[13px] text-[#52677C]">{card.subtitle}</p>
                <div className="mt-4 pb-4">
                  <p className="text-[22px] font-semibold tracking-tight text-[#141413]">{card.price}</p>
                  <p className="mt-0.5 text-[12px] text-[#52677C]">{card.note}</p>
                </div>
                {card.href.startsWith("#") ? (
                  <button
                    type="button"
                    onClick={onFocusEmail}
                    className="mb-5 w-full rounded-xl bg-[#141413] px-4 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-black"
                  >
                    {card.cta}
                  </button>
                ) : (
                  <Link
                    href={card.href}
                    className="mb-5 block w-full rounded-xl bg-[#141413] px-4 py-2.5 text-center text-[13.5px] font-semibold text-white transition hover:bg-black"
                  >
                    {card.cta}
                  </Link>
                )}
                <ul className="space-y-2.5 border-t border-[#ECEFF3] pt-4 text-[13px] text-[#334155]">
                  {card.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#141413]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className="mx-auto mt-8 grid max-w-4xl gap-6 md:grid-cols-2">
            {/* Team */}
            <div className="flex flex-col rounded-3xl border border-[#DFE7EF] bg-white p-7 shadow-2xs">
              <div className="flex items-start justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-[#DFE7EF] bg-[#F7F9FC] text-[#141413]">
                  <Store className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#F1F3F5] px-3 py-1 text-[11.5px] font-semibold text-[#52677C]">2–150 users</span>
              </div>
              <h3 className="mt-4 font-lora text-[28px] font-medium text-[#141413]">Team</h3>
              <p className="text-[13.5px] text-[#52677C]">Predictable shared workspace &amp; deployment bundles</p>
              <div className="mt-5 space-y-2 border-y border-[#ECEFF3] py-4 text-[13.5px]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-[#141413]">Business Pro Rollout</span>
                  <span className="font-mono font-bold text-[#141413]">From ₹34,999</span>
                </div>
                <p className="text-xs text-[#52677C]">Central portal, team support tickets, quotations, and shared workflows.</p>
              </div>
              <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-[#334155]">
                {[
                  "All Logic Super Intelligence models (Opus, Cadence, Symphony 0.1)",
                  "Shared team access to logic CLI, Desktop & Docs cookbook",
                  "MCP Server & Scoped Developer Keys up to 25 keys",
                  "Custom project onboarding via Logic Intelligence Technologies",
                  "Transparent INR billing with formal milestones (No GST until registered)",
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#141413]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/contact?topic=Logic%20Team%20Plan"
                className="mt-6 block w-full rounded-xl bg-[#141413] px-4 py-3 text-center text-[14px] font-semibold text-white hover:bg-black"
              >
                Get Team plan
              </Link>
            </div>

            {/* Enterprise */}
            <div className="flex flex-col rounded-3xl border border-[#DFE7EF] bg-white p-7 shadow-2xs">
              <div className="flex items-start justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-[#DFE7EF] bg-[#F7F9FC] text-[#141413]">
                  <Building2 className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#F1F3F5] px-3 py-1 text-[11.5px] font-semibold text-[#52677C]">20+ users</span>
              </div>
              <h3 className="mt-4 font-lora text-[28px] font-medium text-[#141413]">Enterprise</h3>
              <p className="text-[13.5px] text-[#52677C]">Flexible organisational token capacity &amp; private RAG</p>
              <div className="mt-5 space-y-2 border-y border-[#ECEFF3] py-4 text-[13.5px]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-[#141413]">Custom Organisational Agreement</span>
                  <span className="font-mono font-bold text-[#141413]">From ₹99,999</span>
                </div>
                <p className="text-xs text-[#52677C]">Custom token allowances, private Hybrid RAG knowledge &amp; SLA review.</p>
              </div>
              <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-[#334155]">
                {[
                  "Everything in Team, plus:",
                  "Private company SOP/catalog Hybrid RRF + CRAG index",
                  "SHA-256 verifiable digital service agreements",
                  "DPDP Act 2023 fail-closed RLS & audit trails",
                  "Dedicated technical point of contact in Coimbatore",
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#141413]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/contact?topic=Logic%20Enterprise%20Plan"
                className="mt-6 block w-full rounded-xl bg-[#141413] px-4 py-3 text-center text-[14px] font-semibold text-white hover:bg-black"
              >
                Get Enterprise plan
              </Link>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-[#52677C]">
          *Token consumption limits apply. Prices and plans are governed by Logic Intelligence Technologies Terms.
        </p>
      </section>

      {/* Frequently asked questions */}
      <section className="mx-auto mt-10 max-w-3xl">
        <h2 className="text-center font-lora text-[clamp(1.75rem,3.5vw,2.35rem)] font-medium text-[#141413]">
          Frequently asked questions
        </h2>
        <div className="mt-8 divide-y divide-[#DFE7EF] border-y border-[#DFE7EF]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15.5px] font-medium text-[#141413] hover:text-[#1565C0]"
                >
                  <span>{item.q}</span>
                  {isOpen ? <ChevronDown className="h-4 w-4 shrink-0 text-[#52677C]" /> : <ChevronRight className="h-4 w-4 shrink-0 text-[#52677C]" />}
                </button>
                {isOpen ? <p className="pb-4 text-[14px] leading-relaxed text-[#52677C]">{item.a}</p> : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

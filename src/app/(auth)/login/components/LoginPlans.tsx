"use client";

import { useState } from "react";
import Link from "next/link";
import { Building2, Check, ChevronDown, ChevronRight, Sparkles, Store } from "lucide-react";
import { oneLineText } from "@/lib/brand-name";

const INDIVIDUAL_CARDS = [
  {
    id: "included",
    name: "Account",
    subtitle: "Included with LIT",
    price: "Included",
    note: "With your LIT account",
    cta: "Start with account",
    isPurple: false as const,
    features: [
      "Chat on web, CLI & desktop",
      "Access Logic Swift, Core, Prism and Forge",
      "Analyze PDFs, specifications & cited live web research",
      "Structured Markdown, DOCX & PDF technical reports",
      "Developer quickstart API keys (up to 2 scoped keys)",
    ],
  },
  {
    id: "plus",
    name: "Plus",
    subtitle: "4× daily & weekly capacity",
    price: "₹499",
    note: "Per month · 30 days one-time payment",
    cta: "Get Plus",
    isPurple: true as const,
    features: [
      "Everything in Account, plus:",
      "4× higher token capacity (750K tokens/wk)",
      "Faster 10-hour rolling session resets",
      "Deep multi-document analysis & technical briefs",
      "5 custom assistants with tailored system instructions",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    subtitle: "For everyday engineering & research",
    price: "₹1,099",
    note: "Per month · 30 days one-time payment",
    cta: "Get Pro",
    isPurple: true as const,
    highlight: true,
    features: [
      "Everything in Plus, plus:",
      "10× token capacity (1.8M tokens/wk, 5-hr resets)",
      "Personal Intelligence persistent workspace memory",
      "Task, Voice & Browser modes unlocked",
      "100 custom assistants & 10 scoped developer API keys",
    ],
  },
  {
    id: "max",
    name: "Max",
    subtitle: "For teams & heavy daily builders",
    price: "₹4,999",
    note: "Per month · 30 days one-time payment",
    cta: "Get Max",
    isPurple: true as const,
    features: [
      "Everything in Pro, plus:",
      "5× Pro capacity (9M tokens/wk, highest queue priority)",
      "25 scoped API keys & full MCP memory access",
      "Priority Beta access to Connectors & Mobile Apps",
      "Priority engineering support from Coimbatore",
    ],
  },
] as const;

const FAQ_ITEMS = [
  {
    q: "What should I use Logic Super Intelligence for?",
    a: "Use Logic Super Intelligence for software architecture, full-stack TypeScript and Python development, accurate project scoping and technical estimations, cited multi-source research over PDFs/DOCX/spreadsheets, multilingual business communication in English, Tamil, and Tanglish, and connecting Universal MCP directly into Claude Code, OpenAI Codex CLI, Cursor, Antigravity, and VS Code.",
  },
  {
    q: "How much does it cost to use?",
    a: "Every verified Logic Intelligence Technologies account includes starter access to Logic Swift, Core, Prism and Forge under rolling 12-hour session and weekly token budgets. Upgrading to Plus (₹499/mo), Pro (₹1,099/mo), or Max (₹4,999/mo) increases weekly token throughput up to 9M tokens/wk, shortens reset windows to 5 hours, and, from Pro, unlocks Logic Apex 1.0, Personal Intelligence memory and up to 25 scoped developer API keys. Paid individual plans use clean 30-day one-time billing with no automatic debit surprises.",
  },
  {
    q: "How do I download and install the desktop app or connect MCP?",
    a: "Open Downloads (/downloads) to grab our macOS (.dmg) or Windows (.exe) installer, or run `curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash` (or `npm install -g https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz && logic login`) for terminal workflows. To connect MCP inside Claude Code, Codex, Cursor, Antigravity, or VS Code, authenticate via OAuth 2.1 or create a scoped `lsi_live_` key in Developer Console (/console) and add `https://www.logicintelligencetechnologies.in/api/mcp`.",
  },
  {
    q: "Which AI models power Logic Super Intelligence and how do they differ?",
    a: "Logic Swift 1.0 delivers low-latency responses for everyday engineering, drafting, and quick lookups. Logic Core 1.0 focuses on structured multi-step reasoning, clear technical documentation, and fluent Tamil/Tanglish synthesis. Logic Prism 1.0 is made for images and long documents, Logic Forge 1.0 for live web research and tools, and Logic Apex 1.0 (Pro and above) for deep architectural planning, large codebases, and exhaustive technical evaluations.",
  },
  {
    q: "How is my data protected (Privacy, RLS & DPDP Act 2023)?",
    a: "All workspaces, Personal Intelligence memories, API keys, and usage telemetry are isolated per account using fail-closed PostgreSQL Row Level Security (RLS). Prompts sent via Developer API keys (`lsi_live_`) or OAuth 2.1 MCP tokens are never used to train models and follow India's Digital Personal Data Protection Act 2023.",
  },
  {
    q: "Can engineering teams use Logic Super Intelligence via CLI, REST API, and SDKs?",
    a: "Yes. Teams can build against `/api/v1/messages`, `/api/v1/chat`, `/api/v1/files`, and `/api/v1/sessions`, ship with our official `@logic-intelligence/sdk` (TypeScript) and `logic-intelligence` (Python) libraries, run `logic` CLI across repositories, or provision shared Team (from ₹59,999) and Enterprise (from ₹1,49,999) deployments.",
  },
  {
    q: "When are native iOS and Android mobile apps launching?",
    a: "Logic Super Intelligence is installable today on iPhone Safari and Android Chrome via Share -> Add to Home Screen on `/logic`. Native iOS (TestFlight) and Android apps are open for early Beta waitlist requests on Downloads (/downloads).",
  },
] as const;

export function LoginPlans({
  onFocusEmail,
}: {
  onFocusEmail: (planId?: "plus" | "pro" | "max") => void;
}) {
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
                group === "individual"
                  ? "bg-white text-[#141413] shadow-2xs ring-1 ring-black/10"
                  : "text-[#52677C] hover:text-[#141413]"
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
                group === "team"
                  ? "bg-white text-[#141413] shadow-2xs ring-1 ring-black/10"
                  : "text-[#52677C] hover:text-[#141413]"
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
                  "highlight" in card && card.highlight
                    ? "border-[#6D4AFF] ring-1 ring-[#6D4AFF]/20"
                    : "border-[#DFE7EF]"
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
                <button
                  type="button"
                  onClick={() =>
                    onFocusEmail(card.isPurple ? (card.id as "plus" | "pro" | "max") : undefined)
                  }
                  className={
                    card.isPurple
                      ? "mb-5 w-full rounded-xl bg-[#6D4AFF] px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-xs transition hover:bg-[#5B3BE6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6D4AFF]"
                      : "mb-5 w-full rounded-xl bg-[#141413] px-4 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-black"
                  }
                >
                  {card.cta}
                </button>
                <ul className="space-y-2.5 border-t border-[#ECEFF3] pt-4 text-[13px] text-[#334155]">
                  {card.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#141413]" />
                      <span>{oneLineText(f)}</span>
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
                <span className="rounded-full bg-[#F1F3F5] px-3 py-1 text-[11.5px] font-semibold text-[#52677C]">
                  2–150 users
                </span>
              </div>
              <h3 className="mt-4 font-lora text-[28px] font-medium text-[#141413]">Team</h3>
              <p className="text-[13.5px] text-[#52677C]">Predictable shared workspace &amp; deployment bundles</p>
              <div className="mt-5 space-y-2 border-y border-[#ECEFF3] py-4 text-[13.5px]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-[#141413]">Business Pro Rollout</span>
                  <span className="font-mono font-bold text-[#141413]">From ₹59,999</span>
                </div>
                <p className="text-xs text-[#52677C]">
                  Central portal, team support tickets, quotations, and shared workflows.
                </p>
              </div>
              <ul className="mt-5 flex-1 space-y-2.5 text-[13px] text-[#334155]">
                {[
                  "Logic models Swift, Core, Prism and Forge (Apex from Pro)",
                  "Shared team access to logic CLI, Desktop & Docs cookbook",
                  "MCP Server & Scoped Developer Keys up to 25 keys",
                  "Custom project onboarding via Logic Intelligence Technologies",
                  "Transparent INR billing with formal milestones",
                ].map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#141413]" />
                    <span>{oneLineText(f)}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/contact?topic=Logic%20Team%20Plan"
                className="mt-6 block w-full rounded-xl bg-[#6D4AFF] px-4 py-3 text-center text-[14px] font-semibold text-white transition hover:bg-[#5B3BE6]"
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
                <span className="rounded-full bg-[#F1F3F5] px-3 py-1 text-[11.5px] font-semibold text-[#52677C]">
                  20+ users
                </span>
              </div>
              <h3 className="mt-4 font-lora text-[28px] font-medium text-[#141413]">Enterprise</h3>
              <p className="text-[13.5px] text-[#52677C]">Flexible organisational token capacity &amp; private RAG</p>
              <div className="mt-5 space-y-2 border-y border-[#ECEFF3] py-4 text-[13.5px]">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-[#141413]">Custom Organisational Agreement</span>
                  <span className="font-mono font-bold text-[#141413]">From ₹1,49,999</span>
                </div>
                <p className="text-xs text-[#52677C]">
                  Custom token allowances, private Hybrid RAG knowledge &amp; SLA review.
                </p>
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
                    <span>{oneLineText(f)}</span>
                  </li>
                ))}
              </ul>
              <Link
                href="/contact?topic=Logic%20Enterprise%20Plan"
                className="mt-6 block w-full rounded-xl bg-[#6D4AFF] px-4 py-3 text-center text-[14px] font-semibold text-white transition hover:bg-[#5B3BE6]"
              >
                Get Enterprise plan
              </Link>
            </div>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-[#52677C]">
          *Token consumption limits apply. Prices and plans are governed by Logic&nbsp;Intelligence&nbsp;Technologies Terms.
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
                  <span>{oneLineText(item.q)}</span>
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#52677C]" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#52677C]" />
                  )}
                </button>
                {isOpen ? <p className="pb-4 text-[14px] leading-relaxed text-[#52677C]">{oneLineText(item.a)}</p> : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

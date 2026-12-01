import type { Metadata } from "next";
import Link from "next/link";
import { COMPANY } from "@/config/company";
import { logicVoiceProductNode, breadcrumb } from "@/lib/seo/schema";
import BackButton from "@/components/navigation/back-button";
import LogicVoiceConsole from "@/components/logic-voice/logic-voice-console";
import {
  Mic,
  Brain,
  Sparkles,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  Zap,
  Terminal,
  Cpu,
  Layers,
  Lock,
  CheckCircle2,
  Clock,
  Key,
} from "lucide-react";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  "https://www.logicintelligencetechnologies.in";

export const metadata: Metadata = {
  title: "Logic Voice | Voice-First Personal AI Assistant | Logic Intelligence Technologies",
  description:
    "Logic Voice is an official product of Logic Intelligence Technologies. A voice-first personal AI assistant engineered for speech recognition, reasoning, planning, and approved tool execution.",
  alternates: { canonical: `${SITE_URL}/products/logic-voice` },
  openGraph: {
    title: "Logic Voice | Voice-First Personal AI Assistant",
    description:
      "A voice-first personal AI assistant by Logic Intelligence Technologies. Natural speech interaction, reasoning, planning, and approved tool execution.",
    url: `${SITE_URL}/products/logic-voice`,
    images: [{ url: COMPANY.bannerPath, width: 1200, height: 630, alt: "Logic Voice" }],
  },
};

export default function LogicVoiceProductPage() {
  return (
    <div className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <BackButton fallbackHref="/products" label="Back to Products" inline />
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              logicVoiceProductNode(),
              breadcrumb([
                { name: "Home", path: "/" },
                { name: "Products", path: "/products" },
                { name: "Logic Voice", path: "/products/logic-voice" },
              ]),
            ],
          }),
        }}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-16 sm:space-y-20">
        {/* Hero Section */}
        <section className="text-center pt-4 sm:pt-8 space-y-6 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold uppercase tracking-[0.16em] bg-[#1FA9A2]/10 text-[#0E7A74] border border-[#1FA9A2]/25 shadow-2xs">
            <Mic className="w-3.5 h-3.5 text-[#1FA9A2]" />
            <span>A Logic Intelligence Technologies Product · Personal AI OS</span>
          </div>

          <h1 className="text-[clamp(2.5rem,5.5vw,4.5rem)] font-bold text-[var(--lit-navy,#0B2545)] tracking-tight leading-[1.08] uppercase">
            Logic Voice
          </h1>

          <p className="text-xl sm:text-2xl font-serif italic text-[var(--lit-blue,#1565C0)] font-normal">
            Voice-first personal AI assistant &amp; intelligent automation
          </p>

          <p className="text-base sm:text-lg text-[var(--lit-text-muted,#52677C)] leading-relaxed max-w-3xl mx-auto font-normal">
            Logic Voice is engineered to allow users to interact naturally through speech. Built
            around low-latency speech recognition, contextual reasoning, multi-step goal planning,
            and approved tool execution with controlled authorization gates for consequential actions.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <a
              href="https://logicvoice.logicintelligencetechnologies.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[var(--lit-navy,#0B2545)] hover:bg-[#1565C0] text-white font-semibold text-xs tracking-wider uppercase transition-all duration-200 shadow-sm min-h-[48px]"
            >
              <Zap className="w-4 h-4 text-[#45D9D2]" />
              <span>Launch Logic Voice</span>
              <ExternalLink className="w-4 h-4 group-hover:translate-x-0.5 transition-transform text-[#45D9D2]" />
            </a>
            <a
              href="https://github.com/vikashsaravanann/logic-voice"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 rounded-xl border border-[#DFE7EF] bg-white hover:bg-[#F7F9FC] text-[var(--lit-navy,#0B2545)] font-mono text-xs tracking-wider uppercase transition-colors shadow-2xs min-h-[48px]"
            >
              <Terminal className="w-4 h-4 text-[#1FA9A2]" />
              <span>View GitHub Repository</span>
            </a>
          </div>
        </section>

        {/* Interactive Logic Voice Assistant & Reasoning Console */}
        <section className="relative rounded-3xl overflow-hidden border border-[#DFE7EF] shadow-sm bg-white p-2 sm:p-6">
          <LogicVoiceConsole />
          <div className="flex flex-wrap items-center justify-between gap-4 mt-5 px-3 text-xs font-mono text-[var(--lit-text-muted,#52677C)]">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#1FA9A2] animate-pulse" />
              <span>VOICE-FIRST REASONING &amp; MULTI-STEP PLANNING RUNTIME</span>
            </div>
            <div className="flex items-center gap-4">
              <span>ZERO UNAUTHORIZED TOOL MUTATIONS</span>
              <span>·</span>
              <span>SUB-400MS LATENCY TARGET</span>
            </div>
          </div>
        </section>

        {/* Core Pillars */}
        <section
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6"
          aria-label="Logic Voice Highlights"
        >
          {[
            {
              value: "Voice-First",
              label: "Speech understanding & vocal response",
              badgeColor: "bg-[#1FA9A2]/10 text-[#0E7A74] border-[#1FA9A2]/20",
              indicator: "bg-[#1FA9A2]",
            },
            {
              value: "Reasoning",
              label: "Multi-step planning & context memory",
              badgeColor: "bg-[#E7F3FF] text-[#1565C0] border-[#BFDBFE]",
              indicator: "bg-[#1565C0]",
            },
            {
              value: "Controlled",
              label: "Confirmations for sensitive tool actions",
              badgeColor: "bg-[#F1ECFF] text-[#7C3AED] border-[#DDD6FE]",
              indicator: "bg-[#7C3AED]",
            },
            {
              value: "Long-Term",
              label: "Personal AI Operating System direction",
              badgeColor: "bg-[#FFF4D9] text-[#B45309] border-[#FDE68A]",
              indicator: "bg-[#B45309]",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-white border border-[#DFE7EF] rounded-2xl p-6 sm:p-7 shadow-xs hover:border-[#1FA9A2]/40 transition-all duration-200"
            >
              <div className="flex items-center gap-2 mb-3">
                <span className={`w-2 h-2 rounded-full ${item.indicator}`} />
                <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-mono font-semibold uppercase ${item.badgeColor}`}>
                  {item.value}
                </span>
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono text-[var(--lit-navy,#0B2545)] mb-1">
                {item.value}
              </div>
              <div className="text-xs font-medium text-[var(--lit-text-muted,#52677C)]">
                {item.label}
              </div>
            </div>
          ))}
        </section>

        {/* Product Architecture & Capabilities */}
        <section className="space-y-10">
          <div className="text-center space-y-3">
            <span className="px-3.5 py-1 rounded-full border border-[#1FA9A2]/25 bg-[#1FA9A2]/10 text-[#0E7A74] text-xs font-mono font-semibold uppercase tracking-wider shadow-2xs">
              System Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-[var(--lit-navy,#0B2545)] tracking-tight">
              Architecture &amp; Product Direction
            </h2>
            <p className="text-sm sm:text-base text-[var(--lit-text-muted,#52677C)] max-w-2xl mx-auto">
              How Logic Voice operates deterministically across speech recognition, cognitive planning, and safety gates.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Mic,
                title: "Listening & Speech Recognition",
                desc: "Low-latency acoustic capture converting natural spoken commands into contextual input tokens without requiring manual typing.",
                accent: "bg-[#1FA9A2]/10 text-[#0E7A74] border-[#1FA9A2]/20",
              },
              {
                icon: Brain,
                title: "Natural-Language Reasoning & Planning",
                desc: "Understands intent, breaks down compound requests into executable stages, and maintains conversational context throughout the session.",
                accent: "bg-[#E7F3FF] text-[#1565C0] border-[#BFDBFE]",
              },
              {
                icon: ShieldCheck,
                title: "Controlled Authorization & Tool Boundaries",
                desc: "Consequential and sensitive actions strictly require explicit user confirmation before any tool or integration performs state modification.",
                accent: "bg-[#F1ECFF] text-[#7C3AED] border-[#DDD6FE]",
              },
              {
                icon: Sparkles,
                title: "Research & Knowledge Synthesis",
                desc: "Researches targeted information, synthesizes verified answers, and delivers concise summaries through clear vocal responses.",
                accent: "bg-[#FFF4D9] text-[#B45309] border-[#FDE68A]",
              },
              {
                icon: Cpu,
                title: "Intelligent Automation Workflows",
                desc: "Executes approved automation pipelines deterministically, eliminating repetitive operational digital tasks under user oversight.",
                accent: "bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]",
              },
              {
                icon: Layers,
                title: "Personal AI Operating System Vision",
                desc: "Being actively developed toward a unified, voice-first AI interface capable of understanding the user and acting through approved tools across services.",
                accent: "bg-[#FCEAF3] text-[#BE185D] border-[#FBCFE8]",
              },
            ].map((f) => (
              <div
                key={f.title}
                className="bg-white border border-[#DFE7EF] rounded-3xl p-7 sm:p-8 shadow-xs hover:border-[#1FA9A2]/40 hover:shadow-md transition-all duration-200 group flex flex-col justify-between"
              >
                <div>
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 border ${f.accent} group-hover:scale-105 transition-transform duration-200`}
                  >
                    <f.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-[var(--lit-navy,#0B2545)] mb-3 tracking-tight">
                    {f.title}
                  </h3>
                  <p className="text-sm text-[var(--lit-text-muted,#52677C)] leading-relaxed font-normal">
                    {f.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Technical Architecture Specs Strip */}
        <section className="bg-white border border-[#DFE7EF] rounded-3xl p-8 sm:p-10 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 divide-y md:divide-y-0 md:divide-x divide-[#DFE7EF]">
            <div className="space-y-2 md:pr-6">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#1565C0] uppercase">
                <Clock className="w-4 h-4" />
                <span>Audio Streaming</span>
              </div>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)]">
                WebSocket chunked audio streaming for low-latency conversational feedback.
              </p>
            </div>
            <div className="space-y-2 pt-4 md:pt-0 md:px-6">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#0E7A74] uppercase">
                <Brain className="w-4 h-4" />
                <span>Context Window</span>
              </div>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)]">
                Persistent multi-turn session memory with deterministic stage checkpoints.
              </p>
            </div>
            <div className="space-y-2 pt-4 md:pt-0 md:px-6">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#7C3AED] uppercase">
                <Key className="w-4 h-4" />
                <span>Zero-Trust Auth</span>
              </div>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)]">
                Sensitive tool mutations isolated behind cryptographically signed confirmation tokens.
              </p>
            </div>
            <div className="space-y-2 pt-4 md:pt-0 md:pl-6">
              <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#059669] uppercase">
                <CheckCircle2 className="w-4 h-4" />
                <span>Deterministic Exec</span>
              </div>
              <p className="text-sm text-[var(--lit-text-muted,#52677C)]">
                Strict JSON schema validations preventing hallucinated arguments or invalid API calls.
              </p>
            </div>
          </div>
        </section>

        {/* Defensible Capability Disclosure Notice */}
        <section className="rounded-3xl border border-[#DDD6FE] bg-[#F1ECFF]/40 p-8 sm:p-10 max-w-4xl mx-auto space-y-3">
          <div className="flex items-center gap-3 text-[#7C3AED]">
            <Lock className="w-5 h-5 shrink-0" />
            <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-[var(--lit-navy,#0B2545)]">
              Development &amp; Integration Governance
            </h3>
          </div>
          <p className="text-sm text-[var(--lit-text-muted,#52677C)] leading-relaxed font-normal">
            Logic Voice is actively evolving. In alignment with Logic Intelligence Technologies&apos;
            engineering principles, capabilities in active development are disclosed transparently.
            Integrations operate strictly via approved APIs and user authorization. We do not make
            unsupported claims regarding unverified third-party services or universal connectivity.
          </p>
        </section>

        {/* Unified Omnichannel AI Agents, Chatbots & Voice Shield Hub */}
        <section id="omnichannel-agents" className="my-16 space-y-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#1565C0]">
              Omnichannel AI Agents &amp; Chatbots
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#121826] tracking-tight">
              Deploy Autonomous Agents Across Every Messaging &amp; Voice Channel
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#52677C] leading-relaxed">
              Unified RAG knowledge grounding, cross-channel context sync, CRM webhooks, and agentic booking across Web, Voice, WhatsApp, Instagram, Messenger, Discord, and Telegram.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                name: "WhatsApp Business API",
                badge: "Meta Cloud API",
                desc: "Interactive product catalogs, automated appointment booking, transactional alerts, and seamless human escalation.",
              },
              {
                name: "Instagram DM Automation",
                badge: "Comment-to-DM",
                desc: "Instant story-reply & comment triggers that qualify leads in DMs and route warm prospects directly to your calendar.",
              },
              {
                name: "Facebook Messenger Bots",
                badge: "Ad-to-Messenger",
                desc: "Persistent menus, multilingual routing, and automated FAQ + lead capture integrated with your CRM.",
              },
              {
                name: "Discord Community Bots",
                badge: "Slash Commands & RAG",
                desc: "Role-gated technical support tickets, onboarding flows, and documentation Q&A grounded in your repo.",
              },
              {
                name: "Telegram Bots & Mini Apps",
                badge: "Webhooks & Inline UI",
                desc: "High-speed notifications, interactive inline keyboards, and subscription workflows inside Telegram.",
              },
              {
                name: "AI Website & Voice Agents",
                badge: "24/7 Conversion",
                desc: "Embedded website chat & sub-280ms inbound voice desk that qualifies leads and schedules consultations.",
              },
            ].map((ch) => (
              <div
                key={ch.name}
                className="rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-xs flex flex-col justify-between space-y-4"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#E7F3FF] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#1565C0]">
                    {ch.badge}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-[#121826]">{ch.name}</h3>
                  <p className="mt-2 text-xs sm:text-sm text-[#52677C] leading-relaxed">
                    {ch.desc}
                  </p>
                </div>
                <Link
                  href="/book-consultation"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#121826] hover:text-[#1565C0]"
                >
                  <span>Scope This Channel</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Integrated Voice Shield AI Security Section */}
        <section
          id="voice-shield"
          className="my-16 rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-10 space-y-6"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#047857]">
                <ShieldCheck className="w-4 h-4" />
                Voice Shield · AI Audio Security
              </span>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#121826]">
                Real-Time Deepfake &amp; Synthetic Voice Defense
              </h2>
              <p className="mt-2 text-sm text-[#52677C] leading-relaxed">
                Zero-persistence volatile RAM acoustic analysis protects executive approvals, clinical desks, and support lines from AI voice cloning and spoofing attacks.
              </p>
            </div>
            <Link
              href="/security"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#121826] px-5 py-3 text-xs font-bold text-white hover:bg-slate-800 shrink-0 transition-colors"
            >
              <span>Explore Security Architecture</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        <section className="rounded-3xl border border-[#DFE7EF] bg-white p-8 sm:p-12 text-center shadow-xs">
          <div className="max-w-2xl mx-auto space-y-5">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#121826]">
              Launch Logic Voice &amp; Omnichannel AI Agents
            </h2>
            <p className="text-[#52677C] text-sm sm:text-base leading-relaxed">
              Explore the official Logic Voice application, review the open codebase on GitHub, or book an engineering consultation.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              <a
                href="https://logicvoice.logicintelligencetechnologies.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#121826] text-white font-semibold text-xs tracking-wider uppercase hover:bg-slate-800 transition-colors duration-200 min-h-[48px] shadow-xs"
              >
                <span>Open Application</span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <Link
                href="/book-consultation"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl border border-[#CBD5E1] bg-white text-[#121826] font-semibold text-xs tracking-wider uppercase hover:bg-slate-50 transition-colors duration-200 min-h-[48px]"
              >
                <span>Book Consultation</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="https://github.com/vikashsaravanann/logic-voice"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] text-[#52677C] font-mono text-xs tracking-wider uppercase hover:text-[#121826] transition-colors duration-200 min-h-[48px]"
              >
                <span>GitHub Source</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="flex flex-wrap justify-center items-center gap-3 pt-6 border-t border-[#DFE7EF] text-[11px] font-mono text-[#64748B] uppercase">
              <span>Logic Intelligence Technologies</span>
              <span>·</span>
              <span>Omnichannel AI Agents</span>
              <span>·</span>
              <span>Voice-First Architecture</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

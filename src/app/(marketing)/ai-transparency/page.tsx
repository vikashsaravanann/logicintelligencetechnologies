import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";

export const metadata: Metadata = {
  title: "AI Transparency & Disclaimer | Logic Intelligence Technologies",
  description:
    "Which AI models power Logic Super Intelligence, Logic Voice, Groundline and our website assistant, how we use your data with them, and the limits of AI output.",
  alternates: { canonical: "/ai-transparency" },
};

const SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: "1. Where we use AI",
    body: (
      <ul className="list-disc space-y-2 pl-5">
        <li><strong>Logic Super Intelligence</strong> (<Link href="/logic/new" className="text-[#1565C0] hover:underline">/logic/new</Link>): a chat assistant for signed-in users.</li>
        <li><strong>Website assistant</strong>: the chat button at the bottom right of this site.</li>
        <li><strong>Groundline</strong> (<Link href="/groundline" className="text-[#1565C0] hover:underline">/groundline</Link>): reads visible facts from an image for your typed goal.</li>
        <li><strong>Logic Voice</strong> (<Link href="/logicvoice" className="text-[#1565C0] hover:underline">/logicvoice</Link>): speech recognition and request understanding for client deployments.</li>
        <li><strong>Client projects</strong>: chatbots, AI agents and voice agents we build for clients, under each project agreement.</li>
      </ul>
    ),
  },
  {
    title: "2. Which models we use",
    body: (
      <>
        <p>
          By default, Logic Super Intelligence and the website assistant use open-weight large language models run on LIT's managed inference infrastructure. Groundline uses a
          vision-capable model on the same infrastructure. The exact model can change as better ones become available; Logic Super Intelligence shows which model answered.
        </p>
        <p>
          In Logic Super Intelligence you can instead add your own API key for OpenAI, Anthropic (Claude), Google Gemini, NVIDIA or Groq. When you choose one of those
          models, your messages go directly from our server to that provider using your key, and that provider&apos;s terms and privacy policy apply.
        </p>
      </>
    ),
  },
  {
    title: "3. How your data is used",
    body: (
      <ul className="list-disc space-y-2 pl-5">
        <li>We send a provider only what is needed to answer your request: your message, recent conversation context, and your Logic Super Intelligence preferences.</li>
        <li>We do not sell your conversations, images or voice, and we never use them to train third-party AI models. LIT trains its own Logic models only on chats from people who turn on “Use my chats to improve Logic Super Intelligence” (off by default), with personal details removed first.</li>
        <li>Conversations are stored only if chat history is on (Settings › Privacy). You can export or delete them at any time.</li>
        <li>Groundline images are not stored after the result is returned.</li>
      </ul>
    ),
  },
  {
    title: "4. Limits of AI output",
    body: (
      <>
        <p>AI can be wrong, out of date or incomplete, and can state wrong things confidently. Always check important information.</p>
        <p>
          AI output from our products is <strong>not</strong> legal, medical, financial, tax or other professional advice. Prices, timelines and scope from
          Logic Super Intelligence are estimates; only a written quotation or agreement from {COMPANY.nameOnOneLine} is binding.
        </p>
      </>
    ),
  },
  {
    title: "5. Human control",
    body: (
      <p>
        Our products are designed so a person stays in charge: Logic Voice asks for approval before any action that changes data, Groundline only reads
        and never acts on other websites, and Logic Super Intelligence only replies in the chat. It does not send emails, make payments or change records for you.
      </p>
    ),
  },
  {
    title: "6. Safety rules",
    body: (
      <p>
        Our AI refuses some requests by design, such as medical interpretation in Groundline, and our{" "}
        <Link href="/acceptable-use" className="text-[#1565C0] hover:underline">Acceptable Use Policy</Link> lists what is not allowed. Daily limits and
        rate limits protect the service for everyone.
      </p>
    ),
  },
  {
    title: "7. Feedback and concerns",
    body: (
      <p>
        Use the thumbs up and down buttons on Logic Super Intelligence replies to tell us when an answer helped or went wrong. For anything else, including a reply you
        believe is harmful, email <a href={`mailto:${COMPANY.email}`} className="text-[#1565C0] hover:underline">{COMPANY.email}</a>.
      </p>
    ),
  },
];

export default function AiTransparencyPage() {
  return (
    <PageShell>
      <LegalPageHero
        eyebrow="Responsible AI"
        title="AI Transparency & Disclaimer"
        description="Which AI we use, what happens to your data, and what AI output can and cannot be relied on for."
      />
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 text-[#334155] sm:px-6 lg:px-8">
          <p className="border-b border-[#DFE7EF] pb-4 text-sm font-medium text-[#52677C]">Last updated: {LEGAL_LAST_UPDATED}</p>
          {SECTIONS.map((s) => (
            <section key={s.title} className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-8">
              <h2 className="text-lg font-bold text-[#121826]">{s.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed">{s.body}</div>
            </section>
          ))}
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}

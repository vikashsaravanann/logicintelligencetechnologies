import { Blocks, CalendarDays, Code2, Database, MessageCircle, Ticket, Webhook } from "lucide-react";
import { lvMetadata } from "@/features/logic-voice/content";
import { LvCardGrid, LvCta, LvHero, LvPage, LvSectionHeading } from "@/features/logic-voice/ui";

export const metadata = lvMetadata(
  "/logicvoice/integrations",
  "Integrations",
  "Logic Voice connects to code, calendar, database, automation and messaging tools through least-privilege connections.",
);

export default function LogicVoiceIntegrationsPage() {
  return (
    <LvPage>
      <LvHero
        eyebrow="Integrations"
        title="Connect the tools you already use"
        intro="Logic Voice connects only to services you authorise, with the smallest permissions needed. Credentials are encrypted and never shown to the AI model."
        secondary={{ href: "/logicvoice/docs", label: "Integration docs" }}
      />
      <section>
        <LvSectionHeading eyebrow="Connectors" title="Available connections" intro="We set these up for your team as part of a Logic Voice project." />
        <LvCardGrid
          cards={[
            { icon: Code2, title: "Code repositories", body: "Read pull requests, check results and commit history.", tag: "OAuth · read scopes" },
            { icon: CalendarDays, title: "Google Calendar", body: "Find free time and create events after you confirm.", tag: "Approval required" },
            { icon: Database, title: "Supabase / PostgreSQL", body: "Look up records and explain queries through a read-only role.", tag: "Read-only role" },
            { icon: Webhook, title: "n8n automation", body: "Trigger multi-step automations with signed requests.", tag: "Signed webhooks" },
            { icon: MessageCircle, title: "Slack and Discord", body: "Draft channel messages and summarise unread threads.", tag: "Approval required" },
            { icon: Ticket, title: "Jira and Linear", body: "Create issues, update status and check sprint priorities.", tag: "Approval required" },
          ]}
        />
      </section>
      <section className="mx-auto flex max-w-3xl flex-col items-center gap-3 rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 text-center sm:p-8">
        <Blocks className="h-7 w-7 text-[#1565C0]" aria-hidden />
        <h2 className="text-xl font-bold text-[#121826] sm:text-2xl">Your own internal systems</h2>
        <p className="text-sm leading-relaxed text-[#52677C]">
          Logic Voice supports the Model Context Protocol (MCP), so we can connect private company services securely as part of a custom project.
        </p>
      </section>
      <LvCta title="Need a connector we don't list?" body="Tell us which tools your team relies on and we will scope the connection with you." />
    </LvPage>
  );
}

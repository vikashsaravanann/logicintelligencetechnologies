import { CalendarClock, Code2, Database, FileSearch, Stethoscope } from "lucide-react";
import { lvMetadata } from "@/features/logic-voice/content";
import { LvCardGrid, LvCta, LvHero, LvPage, LvSectionHeading } from "@/features/logic-voice/ui";

export const metadata = lvMetadata(
  "/logicvoice/use-cases",
  "Use Cases",
  "How developers, managers, researchers and clinics can use Logic Voice for hands-free work with human approval.",
);

export default function LogicVoiceUseCasesPage() {
  return (
    <LvPage>
      <LvHero
        eyebrow="Use cases"
        title="Voice intelligence for busy roles"
        intro="Examples of how teams can use Logic Voice for hands-free work, with every change still checked by a person."
        secondary={{ href: "/logicvoice/integrations", label: "See integrations" }}
      />
      <section>
        <LvSectionHeading eyebrow="Scenarios" title="Where Logic Voice helps most" />
        <LvCardGrid
          columns={2}
          cards={[
            { icon: Code2, title: "Developer productivity", body: "Check failing tests, summarise pull requests and review recent commits while your editor stays full-screen.", points: ["“Which tests failed on the last run?”", "“Summarise this pull request before I review it”"], tag: "Code tools" },
            { icon: CalendarClock, title: "Calendar and meetings", body: "Find free slots, check conflicts and draft invites without opening several tabs.", points: ["“Find 45 minutes for a team sync tomorrow”", "Invites are sent only after you confirm"], tag: "Calendar" },
            { icon: FileSearch, title: "Research and notes", body: "Compare documents, pull out key points and turn them into tidy Markdown notes." },
            { icon: Database, title: "Database questions", body: "Ask plain-language questions about your data through a read-only connection.", points: ["“Show sign-ups from the last 24 hours by city”"] },
            { icon: Stethoscope, title: "Clinics and hospitals", body: "Hands-free note taking that works alongside Health Care, our hospital management platform. A clinician always reviews the notes." },
          ]}
        />
      </section>
      <LvCta title="Have a workflow in mind?" body="Tell us what your team does every day and we will show how Logic Voice fits." />
    </LvPage>
  );
}

import { Focus, ListChecks, ShieldCheck, Users } from "lucide-react";
import { lvMetadata } from "@/features/logic-voice/content";
import { LvCardGrid, LvCta, LvHero, LvPage, LvSectionHeading } from "@/features/logic-voice/ui";

export const metadata = lvMetadata(
  "/logicvoice/benefits",
  "Benefits",
  "Why teams choose Logic Voice: hands-free focus, structured actions, human approval and clear data boundaries.",
);

export default function LogicVoiceBenefitsPage() {
  return (
    <LvPage>
      <LvHero
        eyebrow="Benefits"
        title="Speed without giving up safety"
        intro="Voice tools often trade accuracy for speed, or safety for convenience. Logic Voice is designed to give you both."
        secondary={{ href: "/logicvoice/use-cases", label: "Explore use cases" }}
      />
      <section>
        <LvSectionHeading eyebrow="Why it matters" title="Four reasons teams use Logic Voice" />
        <LvCardGrid
          columns={2}
          cards={[
            { icon: Focus, title: "Stay in your flow", body: "Check status, look things up and draft notes by voice while your main work stays on screen.", points: ["Natural conversation pace", "Fewer switches between apps"] },
            { icon: ListChecks, title: "Structured actions", body: "Spoken requests become typed, checked parameters before anything runs.", points: ["Every parameter validated", "Preview before external changes"] },
            { icon: ShieldCheck, title: "Verifiable safety", body: "You always know what ran and why, because nothing runs silently.", points: ["No unapproved changes", "Emergency stop for running actions"] },
            { icon: Users, title: "Clear data boundaries", body: "Each organisation's data, credentials and history are kept apart.", points: ["Audio not stored as recordings", "Connection credentials encrypted"] },
          ]}
        />
      </section>
      <LvCta title="Find out what Logic Voice can do for you" body="Tell us about your team's tools and we will show where voice saves the most time." />
    </LvPage>
  );
}

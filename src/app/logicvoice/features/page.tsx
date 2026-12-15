import { AudioLines, Download, Hash, Keyboard, MessagesSquare, PanelBottom, ShieldCheck, Square, UserCheck } from "lucide-react";
import { lvMetadata } from "@/features/logic-voice/content";
import { LvCardGrid, LvCta, LvHero, LvPage, LvSectionHeading } from "@/features/logic-voice/ui";

export const metadata = lvMetadata(
  "/logicvoice/features",
  "Features",
  "Logic Voice features: fast speech recognition, a text input drawer, push-to-talk, conversation memory, approval gates and an emergency stop.",
);

export default function LogicVoiceFeaturesPage() {
  return (
    <LvPage>
      <LvHero
        eyebrow="Features"
        title="Natural voice with verifiable actions"
        intro="Logic Voice combines fast speech recognition with strict human approval, so you can work hands-free without giving up control."
        secondary={{ href: "/logicvoice/docs", label: "Read the docs" }}
      />
      <section>
        <LvSectionHeading eyebrow="Input" title="Talk or type, your choice" />
        <LvCardGrid
          cards={[
            { icon: AudioLines, title: "Fast speech recognition", body: "Live transcripts while you speak, so you always see what Logic Voice heard." },
            { icon: PanelBottom, title: "Text input drawer", body: "Paste code, notes or commands at any time. Voice is never the only way in." },
            { icon: Keyboard, title: "Push-to-talk and hotkeys", body: "Hold Space to talk and press Escape to stop, so nothing is triggered by accident." },
          ]}
        />
      </section>
      <section>
        <LvSectionHeading eyebrow="Context" title="Conversations that remember" />
        <LvCardGrid
          cards={[
            { icon: MessagesSquare, title: "Separate threads", body: "Every conversation belongs to your account only and never mixes with anyone else's." },
            { icon: Hash, title: "Topic continuity", body: "Say “the results we discussed earlier” and Logic Voice knows what you mean." },
            { icon: Download, title: "Export or delete", body: "Download a session as Markdown or JSON, or clear your history in one step." },
          ]}
        />
      </section>
      <section>
        <LvSectionHeading eyebrow="Control" title="Nothing changes without you" />
        <LvCardGrid
          cards={[
            { icon: UserCheck, title: "Approval cards", body: "Any action that writes, sends or deletes shows its full details and waits for your yes." },
            { icon: Square, title: "Emergency stop", body: "Stops running actions and clears anything waiting in the queue." },
            { icon: ShieldCheck, title: "Action log", body: "Every request, approval and denial is recorded with a timestamp you can review." },
          ]}
        />
      </section>
      <LvCta title="See Logic Voice on your own workflow" body="Book a short consultation and we will map Logic Voice to the tools your team uses every day." />
    </LvPage>
  );
}

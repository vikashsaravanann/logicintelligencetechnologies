import { AudioLines, Brain, Keyboard, Layers, Lock, MessageSquareText, ShieldCheck, Square, Workflow } from "lucide-react";
import JsonLd from "@/components/seo/json-ld";
import { logicVoiceProductNode } from "@/lib/seo/schema";
import { lvMetadata } from "@/features/logic-voice/content";
import { LvCardGrid, LvCta, LvHero, LvPage, LvSectionHeading, LvSteps } from "@/features/logic-voice/ui";

export const metadata = lvMetadata(
  "/logicvoice",
  "Voice-First AI Assistant with Human Approval",
  "Logic Voice is a voice-first AI assistant by Logic Intelligence Technologies. Speak naturally, review every action before it runs, and keep full control of your data.",
);

export default function LogicVoiceHomePage() {
  return (
    <LvPage>
      <JsonLd data={logicVoiceProductNode()} />
      <LvHero
        eyebrow="A Logic Intelligence Technologies product"
        title="Talk to your tools. Approve every action."
        intro="Logic Voice turns natural speech into structured, reviewable actions. Read-only questions are answered straight away; anything that changes data waits for your approval."
        secondary={{ href: "/logicvoice/how-it-works", label: "See how it works" }}
      />

      <section>
        <LvSectionHeading eyebrow="Built on three rules" title="Fast to talk to, safe to trust" />
        <LvCardGrid
          cards={[
            { icon: AudioLines, title: "Natural voice", body: "Fast speech recognition with live transcripts, push-to-talk and a text box whenever typing is easier." },
            { icon: ShieldCheck, title: "Human approval", body: "Every action that writes, sends or deletes stops at an approval card that shows exactly what will happen." },
            { icon: Lock, title: "Your data stays yours", body: "Each account is separated at the database level. Audio is transcribed and not kept as a recording." },
          ]}
        />
      </section>

      <section>
        <LvSectionHeading eyebrow="What it can do" title="Everything in one conversation" intro="Ask, plan and act across your work tools without switching tabs." />
        <LvCardGrid
          columns={3}
          cards={[
            { icon: MessageSquareText, title: "Conversation memory", body: "Refers back to what you said earlier in the session, so you never repeat context." },
            { icon: Workflow, title: "Structured actions", body: "Turns spoken requests into checked, typed parameters before anything runs." },
            { icon: Layers, title: "Connected tools", body: "Calendar, code, databases and automation tools through least-privilege connections." },
            { icon: Square, title: "Emergency stop", body: "One key stops every running action and clears pending requests." },
            { icon: Keyboard, title: "Keyboard first", body: "Hold Space to talk, press Escape to stop. Fully usable without a mouse." },
            { icon: Brain, title: "Reasoning you can read", body: "Results come back as clear cards on screen and a short spoken summary." },
          ]}
        />
      </section>

      <section>
        <LvSectionHeading eyebrow="The flow" title="From your voice to a verified result" />
        <LvSteps
          steps={[
            { title: "You speak", body: "Audio is captured in the browser and sent only once you start talking." },
            { title: "Logic Voice understands", body: "Speech becomes text in well under a second, then your request is matched to a supported action." },
            { title: "You approve", body: "Read-only requests run at once. Changes show an approval card with every parameter.", tag: "Human gate" },
            { title: "It runs and reports", body: "The action runs with scoped credentials and the result is shown and summarised." },
          ]}
        />
      </section>

      <LvCta
        title="Want Logic Voice for your team?"
        body="We set up Logic Voice and AI agents for businesses, connected to the tools you already use. Start with a short consultation."
      />
    </LvPage>
  );
}

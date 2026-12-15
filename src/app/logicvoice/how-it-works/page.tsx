import { lvMetadata } from "@/features/logic-voice/content";
import { LvCta, LvHero, LvPage, LvSectionHeading, LvSteps } from "@/features/logic-voice/ui";

export const metadata = lvMetadata(
  "/logicvoice/how-it-works",
  "How It Works",
  "How Logic Voice processes speech: browser audio capture, fast transcription, intent extraction, a human approval gate and scoped execution.",
);

export default function LogicVoiceHowItWorksPage() {
  return (
    <LvPage>
      <LvHero
        eyebrow="How it works"
        title="How Logic Voice handles every request"
        intro="A step-by-step look at what happens between the moment you speak and the moment an action runs."
        secondary={{ href: "/logicvoice/security", label: "Security details" }}
      />
      <section>
        <LvSectionHeading eyebrow="Pipeline" title="Five steps, one human gate" />
        <LvSteps
          steps={[
            { title: "Audio capture in your browser", body: "The microphone is used only after you allow it. Voice activity detection waits for speech, so background noise is not sent anywhere.", tag: "Browser" },
            { title: "Fast transcription", body: "Speech is sent over an encrypted connection and turned into text in well under a second. The audio is not kept as a recording." },
            { title: "Understanding your request", body: "A language model matches the transcript to a supported action and pulls out its details, such as dates, names or search terms, into checked fields." },
            { title: "Approval gate", body: "Read-only questions run straight away. Anything that creates, changes, sends or deletes shows an approval card with every detail, and waits.", tag: "Human gate" },
            { title: "Scoped execution and results", body: "Once approved, the action runs with least-privilege credentials. The result is shown on screen and summarised out loud." },
          ]}
        />
      </section>
      <section className="mx-auto max-w-3xl rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 text-center sm:p-8">
        <h2 className="text-xl font-bold text-[#121826] sm:text-2xl">How the rules are applied</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#52677C]">
          Every action has a policy. Actions marked as needing approval pause before any network call is made, and only continue once you confirm.
          Read actions, such as checking a status, run immediately. Write actions, such as creating a calendar event, always ask first.
        </p>
      </section>
      <LvCta title="Ready to try it?" body="Try Logic AI in your browser, or book a consultation to set up Logic Voice for your team." />
    </LvPage>
  );
}

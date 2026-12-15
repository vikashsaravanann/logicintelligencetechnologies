import Link from "next/link";
import { ClipboardList, KeyRound, Lock, Square, Timer, UserCheck } from "lucide-react";
import { COMPANY } from "@/config/company";
import { lvMetadata } from "@/features/logic-voice/content";
import { LvCardGrid, LvCta, LvHero, LvPage, LvSectionHeading } from "@/features/logic-voice/ui";

export const metadata = lvMetadata(
  "/logicvoice/security",
  "Security",
  "How Logic Voice protects your data: account isolation, human approval, an emergency stop, encrypted credentials, an action log and session controls.",
);

export default function LogicVoiceSecurityPage() {
  return (
    <LvPage>
      <LvHero
        eyebrow="Security"
        title="Security built into every voice turn"
        intro="Voice assistants bring new risks: prompt injection, overheard audio and actions running out of control. Logic Voice is designed with several layers of protection against each."
        secondary={{ href: "/privacy", label: "Privacy policy" }}
      />
      <section>
        <LvSectionHeading eyebrow="Protections" title="Six layers of control" />
        <LvCardGrid
          cards={[
            { icon: Lock, title: "Account isolation", body: "Every database query is limited to your own account with row-level security." },
            { icon: UserCheck, title: "Human approval", body: "Actions that change anything need your explicit confirmation on screen or by voice." },
            { icon: Square, title: "Emergency stop", body: "Stops running actions, closes live connections and clears pending requests." },
            { icon: KeyRound, title: "Encrypted credentials", body: "Connection tokens are encrypted with AES-256-GCM and never sent to the browser or the AI model." },
            { icon: ClipboardList, title: "Action log", body: "Every request, approval, denial and run is recorded so you can see exactly what happened." },
            { icon: Timer, title: "Session controls", body: "Session time limits, sign-out on every device and automatic lock when idle." },
          ]}
        />
      </section>
      <section className="mx-auto max-w-3xl rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 text-center sm:p-8">
        <h2 className="text-xl font-bold text-[#121826] sm:text-2xl">Report a vulnerability</h2>
        <p className="mt-3 text-sm leading-relaxed text-[#52677C]">
          Found a possible security issue in Logic Voice? Email{" "}
          <a href={`mailto:${COMPANY.email}?subject=Logic%20Voice%20security%20report`} className="font-semibold text-[#1565C0] underline-offset-2 hover:underline">
            {COMPANY.email}
          </a>{" "}
          with steps to reproduce. We acknowledge reports within 2 working days and will not take action against researchers acting in good faith.
          See our <Link href="/security" className="font-semibold text-[#1565C0] underline-offset-2 hover:underline">company security page</Link> for more.
        </p>
      </section>
      <LvCta title="Security questions before you start?" body="Book a consultation and we will walk your team through how Logic Voice handles your data." />
    </LvPage>
  );
}

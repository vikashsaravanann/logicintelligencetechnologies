import Link from "next/link";
import { lvMetadata } from "@/features/logic-voice/content";
import { LvCta, LvHero, LvPage } from "@/features/logic-voice/ui";

export const metadata = lvMetadata(
  "/logicvoice/docs",
  "Documentation",
  "Logic Voice documentation: quickstart, speech architecture, push-to-talk, action policies, the emergency stop, keyboard shortcuts and supported browsers.",
);

const SECTIONS = [
  { id: "quickstart", title: "1. Quickstart" },
  { id: "architecture", title: "2. Speech architecture" },
  { id: "push-to-talk", title: "3. Push-to-talk" },
  { id: "policies", title: "4. Action policies" },
  { id: "emergency-stop", title: "5. Emergency stop" },
  { id: "shortcuts", title: "6. Keyboard shortcuts" },
  { id: "browsers", title: "7. Devices and browsers" },
];

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-1.5 py-0.5 font-mono text-[12px] text-[#121826]">{children}</kbd>;
}

function DocSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-[#DFE7EF] bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-bold text-[#121826] sm:text-2xl">{title}</h2>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#334155] sm:text-[15px]">{children}</div>
    </section>
  );
}

export default function LogicVoiceDocsPage() {
  return (
    <LvPage>
      <LvHero
        eyebrow="Documentation"
        title="Logic Voice documentation"
        intro="How to set up speech input, how action policies work, and the shortcuts that keep you in control."
        primary={{ href: "#quickstart", label: "Start with the quickstart" }}
        secondary={{ href: "/logicvoice/security", label: "Security" }}
      />
      <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="On this page" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex flex-wrap justify-center gap-2 lg:flex-col lg:gap-1">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="block rounded-lg px-3 py-2 text-[13px] font-semibold text-[#52677C] hover:bg-[#E7F3FF] hover:text-[#1565C0]">
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-5">
          <DocSection id="quickstart" title="1. Quickstart">
            <p>Logic Voice is set up for your organisation by Logic Intelligence Technologies. Once your workspace is ready:</p>
            <ol className="list-decimal space-y-2 pl-5">
              <li><strong>Sign in</strong> with your Logic Intelligence Technologies account. Each user gets a private, separated workspace.</li>
              <li><strong>Allow the microphone</strong> when your browser asks, and choose your input device and sensitivity in settings.</li>
              <li><strong>Hold <Kbd>Space</Kbd> and speak</strong>, for example: &ldquo;List the pull requests waiting for my review.&rdquo; Logic Voice transcribes it, prepares the action and shows an approval card before anything runs.</li>
            </ol>
            <p>Want to try conversational AI right now? Use <Link href="/logic/new" className="font-semibold text-[#1565C0] hover:underline">Logic AI</Link> in your browser.</p>
          </DocSection>
          <DocSection id="architecture" title="2. Speech architecture">
            <ul className="list-disc space-y-2 pl-5">
              <li><strong>Voice activity detection</strong> runs in your browser. Audio below the speech threshold never leaves your device.</li>
              <li><strong>Transcription</strong>: speech is sent over an encrypted connection to a fast speech-to-text model and is not stored as a recording.</li>
              <li><strong>Intent resolution</strong>: the transcript is matched to a supported action and its parameters are checked against a schema.</li>
            </ul>
          </DocSection>
          <DocSection id="push-to-talk" title="3. Push-to-talk">
            <p>Open microphones can pick up nearby conversations, so Logic Voice uses push-to-talk by default.</p>
            <ul className="list-disc space-y-2 pl-5">
              <li>Recording starts only while your chosen key (default <Kbd>Space</Kbd>) is held down.</li>
              <li>Releasing the key ends the recording and starts transcription.</li>
              <li>Very short presses are ignored, which prevents accidental triggers.</li>
            </ul>
          </DocSection>
          <DocSection id="policies" title="4. Action policies">
            <p>Every action Logic Voice can take declares a policy. Actions that change data or touch sensitive information must require approval:</p>
            <pre className="overflow-x-auto rounded-xl bg-[#0B2545] p-4 font-mono text-[12px] leading-relaxed text-[#E2E8F0]">
{`{
  "name": "calendar.create_event",
  "kind": "write",
  "requires_approval": true,
  "scopes": ["calendar.events"]
}`}
            </pre>
            <p>Read actions such as &ldquo;check status&rdquo; run immediately. Write actions always pause for your confirmation.</p>
          </DocSection>
          <DocSection id="emergency-stop" title="5. Emergency stop">
            <p>Press <Kbd>Esc</Kbd> at any time while an action is running. Logic Voice cancels outgoing requests, stops background work and releases any temporary access it was given.</p>
          </DocSection>
          <DocSection id="shortcuts" title="6. Keyboard shortcuts">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[320px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DFE7EF] text-[12px] uppercase tracking-[0.08em] text-[#52677C]">
                    <th className="py-2 pr-4">Keys</th>
                    <th className="py-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F6]">
                  <tr><td className="py-2 pr-4"><Kbd>Space</Kbd> (hold)</td><td className="py-2">Push-to-talk</td></tr>
                  <tr><td className="py-2 pr-4"><Kbd>Esc</Kbd></td><td className="py-2">Emergency stop</td></tr>
                  <tr><td className="py-2 pr-4"><Kbd>Enter</Kbd></td><td className="py-2">Approve the open approval card</td></tr>
                  <tr><td className="py-2 pr-4"><Kbd>Backspace</Kbd> or <Kbd>D</Kbd></td><td className="py-2">Deny the open approval card</td></tr>
                  <tr><td className="py-2 pr-4"><Kbd>Ctrl</Kbd>/<Kbd>Cmd</Kbd> + <Kbd>K</Kbd></td><td className="py-2">Open the text command palette</td></tr>
                  <tr><td className="py-2 pr-4"><Kbd>M</Kbd></td><td className="py-2">Mute or unmute the microphone</td></tr>
                </tbody>
              </table>
            </div>
          </DocSection>
          <DocSection id="browsers" title="7. Devices and browsers">
            <p>Logic Voice works in current versions of Chrome, Edge, Safari and Firefox on desktop and mobile. A secure (HTTPS) page and microphone permission are required. A wired or Bluetooth headset gives the best accuracy.</p>
          </DocSection>
        </div>
      </div>
      <LvCta title="Questions about setting it up?" body="Our team can configure Logic Voice, its connections and its policies for you." />
    </LvPage>
  );
}

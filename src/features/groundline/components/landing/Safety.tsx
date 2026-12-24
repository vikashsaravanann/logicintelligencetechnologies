import { Camera, Eye, FlaskConical, Lock, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { GlassPanel } from "@/features/groundline/components/design/GlassPanel";
import { Reveal } from "@/features/groundline/components/design/Reveal";
import { SectionHeading } from "@/features/groundline/components/design/SectionHeading";
import { cn } from "@/features/groundline/lib/utils";

const POINTS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Camera,
    title: "Explicit camera consent",
    body: "The camera only turns on when you ask it to, and stops when you leave. Frames are never streamed or uploaded automatically.",
  },
  {
    icon: Eye,
    title: "You stay in control",
    body: "Every extracted field is yours to review, correct, or reject before anything moves forward.",
  },
  {
    icon: ShieldCheck,
    title: "No purchases, no real submissions",
    body: "Groundline never buys anything and never submits to an outside service. It returns information for you to check.",
  },
  {
    icon: FlaskConical,
    title: "Every result is labelled",
    body: "Each result is marked LIVE with the name of the AI model that produced it. If the model is unavailable, you see an error and never an invented result.",
  },
  {
    icon: Lock,
    title: "Credentials stay on the backend",
    body: "No API key ever reaches the browser. The frontend holds no secrets of any kind.",
  },
];

export function Safety() {
  return (
    <section id="safety" className="scroll-mt-24 px-4 pt-24">
      <div className="mx-auto max-w-6xl">
        <Reveal>
          <GlassPanel className="overflow-hidden bg-gl-purple-light/50 p-8 sm:p-12">
            <SectionHeading
              eyebrow="Safety first"
              title="Built to keep a human in the loop"
              subtitle="Groundline is designed so you always know what it sees, what it's doing, and what it would do next — before anything happens."
            />
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
              {POINTS.map((p, i) => (
                <div
                  key={p.title}
                  className={cn(
                    "flex flex-col items-center gap-2 rounded-2xl bg-white/70 p-5 text-center lg:col-span-2",
                    i === 3 && "lg:col-start-2",
                    i === 4 &&
                      "sm:col-span-2 sm:w-1/2 sm:justify-self-center lg:col-start-4 lg:w-full",
                  )}
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gl-purple-secondary text-gl-purple-accent">
                    <p.icon className="h-5 w-5" />
                  </span>
                  <h3 className="text-base font-semibold text-gl-ink">{p.title}</h3>
                  <p className="text-sm leading-relaxed text-gl-ink-soft">{p.body}</p>
                </div>
              ))}
            </div>
          </GlassPanel>
        </Reveal>
      </div>
    </section>
  );
}

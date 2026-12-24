import { CheckCircle2, ScanLine, ShieldCheck } from "lucide-react";

import { GlassPanel } from "@/features/groundline/components/design/GlassPanel";
import { StatusPill } from "@/features/groundline/components/design/StatusPill";

/** Shows the steps of a Studio result. It describes what comes back and never shows an invented result. */
export function HeroPreview() {
  return (
    <div className="relative">
      <GlassPanel className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-center gap-3 text-center">
          <StatusPill tone="blue" icon={<ScanLine className="h-3.5 w-3.5" />}>
            What you get back
          </StatusPill>
        </div>

        {/* the photo */}
        <div className="relative mt-4 flex min-h-[136px] items-center justify-center overflow-hidden rounded-2xl border border-gl-line bg-gl-cloud p-5">
          <p className="text-center text-sm font-semibold text-gl-ink-soft">Your photo of a label, bill or product</p>
          <div className="pointer-events-none absolute inset-4 rounded-xl border-2 border-dashed border-gl-blue-accent/60" />
        </div>

        {/* extracted-field card */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          {[
            { k: "Model number", v: "Read from your photo" },
            { k: "Warranty", v: "Read from your photo" },
          ].map((f) => (
            <div key={f.k} className="surface rounded-xl p-3 text-center">
              <p className="text-[11px] uppercase tracking-wide text-gl-muted">{f.k}</p>
              <p className="mt-0.5 text-sm font-semibold text-gl-ink">{f.v}</p>
            </div>
          ))}
        </div>

        {/* action-preparation preview + human review indicator */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-xl bg-gl-blue-light/70 p-3 text-center">
          <div className="flex items-center justify-center gap-2 text-sm text-gl-navy">
            <CheckCircle2 className="h-4 w-4" />
            Check, correct or confirm each field
          </div>
          <StatusPill tone="neutral" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
            You decide
          </StatusPill>
        </div>
      </GlassPanel>
    </div>
  );
}

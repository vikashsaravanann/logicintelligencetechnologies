import React from "react";
import { BackButton } from "@/components/navigation/back-button";
import { oneLineText } from "@/lib/brand-name";
import { NameFit } from "@/components/ui/name-fit";

export interface LegalPageHeroProps {
  eyebrow: string;
  title: string;
  description?: string;
}

/**
 * Centered editorial hero modeled on CSC Circle's legal pages:
 * centered dash + uppercase mono eyebrow, bold title, and optional subtitle.
 */
export function LegalPageHero({ eyebrow, title, description }: LegalPageHeroProps) {
  return (
    <section className="border-b border-[#DFE7EF] bg-white pt-28 sm:pt-32 pb-14 sm:pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <BackButton fallbackHref="/" label="Back to Home" inline />
        </div>
        <div className="flex flex-col items-center text-center gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] text-[#1565C0] uppercase">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            {eyebrow}
          </span>
          <h1 className="max-w-3xl text-3xl sm:text-5xl font-extrabold tracking-tight text-[#121826] leading-[1.08]">
            <NameFit>{title}</NameFit>
          </h1>
          {description ? (
            <p className="max-w-2xl text-sm sm:text-base text-[#52677C] leading-relaxed">
              {oneLineText(description)}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

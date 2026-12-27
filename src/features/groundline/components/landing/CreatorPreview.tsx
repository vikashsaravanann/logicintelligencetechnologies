import Link from "next/link";
import { ArrowRight, Code2 } from "lucide-react";

import { GlassPanel } from "@/features/groundline/components/design/GlassPanel";
import { Reveal } from "@/features/groundline/components/design/Reveal";
import { companyProfile } from "@/features/groundline/content/creator";
import { oneLineText } from "@/lib/brand-name";
import { NameFit } from "@/components/ui/name-fit";

export function CreatorPreview() {
  return (
    <section className="px-4 pt-24 sm:pt-32">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <GlassPanel className="grid gap-8 p-7 text-center sm:p-10 md:grid-cols-[auto_1fr] md:items-center md:text-left">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-[30px] bg-gradient-to-br from-gl-blue-light via-gl-purple-light to-gl-pink-light text-gl-navy md:mx-0">
              <Code2 className="h-10 w-10" aria-hidden="true" />
            </div>
            <div className="flex flex-col items-center gap-3 md:items-start">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gl-purple-accent">Built by</span>
              <h2 className="text-2xl font-bold tracking-tight text-gl-ink sm:text-3xl"><NameFit>{companyProfile.company}</NameFit></h2>
              <p className="max-w-2xl text-sm leading-relaxed text-gl-ink-soft">{oneLineText(companyProfile.introduction)}</p>
              <p className="text-xs text-gl-muted">{companyProfile.location} · Founded by {companyProfile.founder}, {companyProfile.founderTitle}</p>
              <Link href="/groundline/about" className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-gl-navy hover:text-gl-purple-accent">
                About Groundline <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </GlassPanel>
        </Reveal>
      </div>
    </section>
  );
}

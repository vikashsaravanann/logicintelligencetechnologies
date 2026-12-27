import { StatusPill } from "@/features/groundline/components/design/StatusPill";
import { oneLineText } from "@/lib/brand-name";
import { NameFit } from "@/components/ui/name-fit";

export function DocsShell({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  activeHref?: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 pb-24 pt-10 sm:px-6 sm:pt-14 lg:px-8">
      <header className="glass-panel mx-auto w-full rounded-[32px] p-6 text-center sm:p-10">
        <StatusPill tone="purple" className="mx-auto w-fit">
          {eyebrow.toUpperCase()}
        </StatusPill>
        <h1 className="mt-4 text-balance text-3xl font-extrabold leading-[1.08] tracking-tight text-gl-ink sm:text-4xl lg:text-5xl">
          <NameFit>{title}</NameFit>
        </h1>
        <p className="mx-auto mt-3 max-w-3xl text-pretty text-sm leading-relaxed text-gl-ink-soft sm:text-base">
          {oneLineText(subtitle)}
        </p>
      </header>

      <div className="min-w-0 w-full space-y-8">{children}</div>
    </div>
  );
}

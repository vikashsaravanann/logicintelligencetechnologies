import type { ReactNode } from "react";
import { cn } from "@/features/groundline/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  as: Heading = "h2",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  align?: "left" | "center";
  /** "h1" for the heading of a whole page. */
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" && "items-center text-center",
        className,
      )}
    >
      {eyebrow && (
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-gl-purple-accent">
          {eyebrow}
        </span>
      )}
      <Heading className="text-balance text-3xl font-bold tracking-tight text-gl-ink sm:text-4xl">
        {title}
      </Heading>
      {subtitle && (
        <p
          className={cn(
            "max-w-2xl text-base leading-relaxed text-gl-ink-soft",
            align === "center" && "mx-auto",
          )}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

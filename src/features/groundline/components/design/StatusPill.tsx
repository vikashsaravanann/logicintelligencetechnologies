import type { ReactNode } from "react";
import { cn } from "@/features/groundline/lib/utils";

type Tone =
  | "neutral"
  | "blue"
  | "purple"
  | "pink"
  | "success"
  | "warning"
  | "danger"
  | "mock"
  | "live";

const TONES: Record<Tone, string> = {
  neutral: "bg-gl-cloud text-gl-ink-soft border-gl-line",
  blue: "bg-gl-blue-light text-gl-navy border-transparent",
  purple: "bg-gl-purple-light text-gl-purple-accent border-transparent",
  pink: "bg-gl-pink-light text-gl-pink-accent border-transparent",
  success: "bg-[#e6f4ee] text-gl-success border-transparent",
  warning: "bg-gl-gold-light text-gl-warning border-transparent",
  danger: "bg-[#fbe9ec] text-gl-danger border-transparent",
  // MOCK uses a distinctive violet-blue label so fixtures stay obvious and
  // visually separate from both the gold caution state and green LIVE state.
  mock: "bg-gl-mock text-white border-transparent",
  live: "bg-gl-success text-white border-transparent",
};

export function StatusPill({
  tone = "neutral",
  children,
  icon,
  className,
  role,
}: {
  tone?: Tone;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
  role?: string;
}) {
  return (
    <span
      role={role}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
        TONES[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

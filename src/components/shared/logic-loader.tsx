import Image from "next/image";
import { oneLineText } from "@/lib/brand-name";

/**
 * Centered circular conic-ring orbital loading screen across Mobile, Tablet, Laptop, Desktop and TV viewports:
 * - Clean Light Mode surface (`#FFFFFF` / `#0B2545` text) by default for bright seamless transitions.
 * - Explicit dark override ONLY when `[data-logic-theme="dark"]` is active in workspace/portals.
 * - `variant="logic"` -> Logic Super Intelligence (`lit-logic-voice-256.png`)
 * - `variant="company"` -> Logic Intelligence Technologies (`lit-company-uploaded.png`)
 */
export default function LogicLoader({
  label,
  overlay = false,
  compact = false,
  variant = "logic",
}: {
  label?: string;
  overlay?: boolean;
  compact?: boolean;
  variant?: "logic" | "company";
}) {
  const logoSrc =
    variant === "company"
      ? "/images/logos/circular/lit-company-uploaded.png"
      : "/images/logos/circular/lit-logic-voice-256.png";
  const resolvedLabel =
    label ??
    (variant === "company"
      ? "Logic Intelligence Technologies"
      : "Logic Super Intelligence");

  return (
    <div
      role="status"
      aria-live="polite"
      className={`${
        overlay
          ? "fixed inset-0 z-[100] bg-white/95 backdrop-blur-md [[data-logic-theme='dark']_&]:bg-[#090B10]/92"
          : compact
            ? "my-auto flex w-full flex-1 min-h-[42dvh] py-12"
            : "min-h-dvh w-full bg-white [[data-logic-theme='dark']_&]:bg-[#090B10]"
      } flex flex-col items-center justify-center gap-5 px-4 text-center`}
    >
      <div className="relative grid h-20 w-20 place-items-center sm:h-24 sm:w-24 2xl:h-28 2xl:w-28">
        <span className="absolute inset-0 animate-[lit-ring_1.1s_linear_infinite] rounded-full [background:conic-gradient(from_0deg,transparent_0deg,#1FA9A2_120deg,#1565C0_240deg,transparent_360deg)] [mask:radial-gradient(farthest-side,transparent_calc(100%-4px),#000_calc(100%-3px))]" />
        <span className="absolute inset-2 animate-[lit-pulse_1.6s_ease-in-out_infinite] rounded-full bg-[#1FA9A2]/15" />
        <span className="relative h-14 w-14 overflow-hidden rounded-full bg-white shadow-[0_8px_24px_-8px_rgba(11,37,69,0.28)] sm:h-16 sm:w-16 2xl:h-20 2xl:w-20">
          <Image src={logoSrc} alt="" fill sizes="80px" className="object-cover" priority />
        </span>
      </div>
      <p className="text-[14px] sm:text-[15px] font-semibold tracking-tight text-[#0B2545] [[data-logic-theme='dark']_&]:text-[#F8FAFC]">
        {oneLineText(resolvedLabel)}
        <span className="inline-block w-5 text-left after:animate-[lit-ellipsis_1.2s_steps(4,end)_infinite] after:content-['']" />
      </p>
      <style>{`
        @keyframes lit-ring{to{transform:rotate(360deg)}}
        @keyframes lit-pulse{0%,100%{transform:scale(.92);opacity:.6}50%{transform:scale(1.08);opacity:1}}
        @keyframes lit-ellipsis{0%{content:''}25%{content:'.'}50%{content:'..'}75%{content:'...'}}
        @media (prefers-reduced-motion: reduce){[class*="lit-ring"],[class*="lit-pulse"]{animation-duration:3s!important}}
      `}</style>
    </div>
  );
}

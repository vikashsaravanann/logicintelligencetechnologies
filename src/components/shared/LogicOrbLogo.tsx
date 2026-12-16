"use client";

import Image from "next/image";

/**
 * Circular animated Logic Super Intelligence / Logic Voice logo orb
 * with smooth rotating orbital ring (respects prefers-reduced-motion).
 */
export function LogicOrbLogo({
  size = 56,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={`relative mx-auto flex items-center justify-center rounded-full ${className}`}
      style={{ width: size + 10, height: size + 10 }}
    >
      <span
        aria-hidden
        className="lit-orbit-ring-spin pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,rgba(21,101,192,0.72),rgba(31,169,162,0.55),rgba(109,74,255,0.7),rgba(21,101,192,0.12),rgba(21,101,192,0.72))] p-[2px]"
      >
        <span className="block h-full w-full rounded-full bg-[var(--lit-white,#FFFFFF)] dark:bg-[#0D0D10]" />
      </span>
      <span
        className="lit-orbit-spin relative flex items-center justify-center overflow-hidden rounded-full bg-white shadow-[0_8px_22px_rgba(11,37,69,0.14)] ring-1 ring-black/5"
        style={{ width: size, height: size }}
      >
        <Image
          src="/images/logos/circular/lit-logic-voice-256.png"
          alt="Logic Super Intelligence"
          width={size}
          height={size}
          priority
          className="h-full w-full rounded-full object-cover"
        />
      </span>
    </div>
  );
}

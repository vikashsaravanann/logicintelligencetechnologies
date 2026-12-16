"use client";

import Image from "next/image";

export type AvatarStyleId =
  | "photo"
  | "kinetic-orb"
  | "glass-monogram"
  | "aurora-wave"
  | "geometric-pulse"
  | "logo";

export type AvatarAccentId = "cobalt" | "violet" | "teal" | "aurora";

export type AvatarConfig = {
  style?: AvatarStyleId;
  accent?: AvatarAccentId;
  animated?: boolean;
  activityHalo?: boolean;
};

const ACCENT_GRADIENTS: Record<AvatarAccentId, string> = {
  cobalt: "from-[#0B2545] via-[#1565C0] to-[#38BDF8]",
  violet: "from-[#4B2FD6] via-[#6D4AFF] to-[#A855F7]",
  teal: "from-[#0F766E] via-[#1FA9A2] to-[#38BDF8]",
  aurora: "from-[#1565C0] via-[#6D4AFF] to-[#1FA9A2]",
};

export function initialsFromName(name: string | null | undefined, email?: string | null): string {
  const src = (name || "").trim() || (email || "").split("@")[0] || "U";
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return src.slice(0, 2).toUpperCase();
}

/**
 * Shared 60fps GPU-composited Liquid Glass & Kinetic User Avatar.
 * Respects `prefers-reduced-motion` cleanly and adds refined Pro/Max tier halos.
 */
export function LogicUserAvatar({
  photoUrl,
  name,
  email,
  config,
  size = 40,
  tier = "account",
  planId = "free",
  active = false,
  className = "",
}: {
  photoUrl?: string | null;
  name?: string | null;
  email?: string | null;
  config?: AvatarConfig | null;
  size?: number;
  tier?: "account" | "client" | "plan" | string;
  planId?: string;
  active?: boolean;
  className?: string;
}) {
  const accent: AvatarAccentId = config?.accent ?? "cobalt";
  const requestedStyle: AvatarStyleId =
    config?.style ?? (photoUrl ? "photo" : "glass-monogram");
  const effectiveStyle: AvatarStyleId =
    requestedStyle === "photo" && !photoUrl ? "glass-monogram" : requestedStyle;
  const animated = config?.animated !== false;
  const showActivity = active && config?.activityHalo !== false;
  const initials = initialsFromName(name, email);
  const isPremium = tier === "plan" && (planId === "pro" || planId === "max" || planId === "enterprise");

  return (
    <span
      className={`group relative inline-flex shrink-0 items-center justify-center rounded-full select-none transition-transform duration-200 hover:scale-[1.03] ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Premium Pro/Max halo or active speaking/thinking pulse */}
      {(isPremium || showActivity) && (
        <span
          aria-hidden
          className={`pointer-events-none absolute -inset-[2.5px] rounded-full ${
            showActivity && animated
              ? "animate-pulse bg-gradient-to-tr from-[#38BDF8] via-[#6D4AFF] to-[#1FA9A2] opacity-85"
              : "bg-gradient-to-tr from-[#6D4AFF] via-[#38BDF8] to-[#1FA9A2] opacity-80"
          }`}
        />
      )}

      <span
        className={`relative grid h-full w-full place-items-center overflow-hidden rounded-full bg-gradient-to-br ${
          ACCENT_GRADIENTS[accent]
        } text-white ring-1 ring-white/50 dark:ring-white/20`}
      >
        {effectiveStyle === "photo" && photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl} alt={name || "Profile photo"} className="h-full w-full object-cover" />
        ) : effectiveStyle === "logo" ? (
          <Image
            src="/images/logos/circular/lit-logic-voice-256.png"
            alt="Logic Super Intelligence"
            width={size}
            height={size}
            className={`h-full w-full object-cover ${animated ? "motion-safe:animate-[spin_18s_linear_infinite]" : ""}`}
          />
        ) : effectiveStyle === "kinetic-orb" ? (
          <>
            <span
              aria-hidden
              className={`absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.65),transparent_55%),conic-gradient(from_45deg,#38BDF8,#6D4AFF,#1FA9A2,#38BDF8)] ${
                animated ? "motion-safe:animate-[spin_9s_linear_infinite]" : ""
              }`}
            />
            <span className="relative z-10 h-[38%] w-[38%] rounded-full bg-white/35 backdrop-blur-xs shadow-[0_0_14px_rgba(255,255,255,0.8)]" />
          </>
        ) : effectiveStyle === "aurora-wave" ? (
          <>
            <span
              aria-hidden
              className={`absolute inset-0 bg-gradient-to-tr from-[#0EA5E9] via-[#6D4AFF] to-[#1FA9A2] ${
                animated ? "motion-safe:animate-[pulse_4s_ease-in-out_infinite]" : ""
              }`}
            />
            <span
              className="relative z-10 font-semibold tracking-tight text-white drop-shadow-xs"
              style={{ fontSize: Math.max(11, Math.round(size * 0.36)) }}
            >
              {initials}
            </span>
          </>
        ) : effectiveStyle === "geometric-pulse" ? (
          <>
            <svg viewBox="0 0 64 64" aria-hidden className="absolute inset-0 h-full w-full opacity-55">
              <circle cx="32" cy="32" r="24" fill="none" stroke="white" strokeWidth="1.5" strokeDasharray="6 4" />
              <circle cx="32" cy="32" r="15" fill="none" stroke="white" strokeWidth="1.2" opacity="0.7" />
            </svg>
            <span
              className="relative z-10 font-bold tracking-tight text-white"
              style={{ fontSize: Math.max(11, Math.round(size * 0.36)) }}
            >
              {initials}
            </span>
          </>
        ) : (
          /* Liquid Glass Monogram (default crisp preset) */
          <>
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.45),transparent_55%)]"
            />
            <span
              className="relative z-10 font-semibold tracking-tight text-white"
              style={{ fontSize: Math.max(11, Math.round(size * 0.36)) }}
            >
              {initials}
            </span>
          </>
        )}
      </span>
    </span>
  );
}

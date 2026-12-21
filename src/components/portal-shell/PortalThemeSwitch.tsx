"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useLogicTheme, useSyncDocumentTheme, type LogicThemeMode } from "@/features/logic-ai/logic-theme";
import type { ReactNode } from "react";

const MODES: { id: LogicThemeMode; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

/** Wraps a full-screen portal in /logic's unified data-logic-theme attribute (`logic:theme`). */
export function PortalThemeRoot({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const { resolved } = useLogicTheme("system");
  // Theme the whole page while the portal is open, so pop-ups and the page edges match.
  useSyncDocumentTheme(resolved);

  return (
    <div
      data-logic-theme={resolved}
      className={`lit-portal-shell max-w-full overflow-x-clip ${className}`}
    >
      {children}
    </div>
  );
}

/** Compact Settings-style segmented theme switcher for Portal headers & drawers. */
export function PortalThemePill({ compact = false }: { compact?: boolean }) {
  const { mode, setMode } = useLogicTheme("system");

  return (
    <div
      role="group"
      aria-label="Portal color theme"
      className="inline-flex items-center rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-0.5"
    >
      {MODES.map((m) => {
        const Icon = m.icon;
        const active = mode === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            aria-pressed={active}
            title={`${m.label} theme`}
            className={`inline-flex items-center gap-1 rounded-[9px] px-2 py-1 text-[11px] font-medium transition ${
              active
                ? "bg-[var(--lit-pill-active-bg,#FFFFFF)] text-[var(--lit-pill-active-fg,#0B2545)] shadow-2xs"
                : "text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-ink,#121826)]"
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {!compact && <span className="hidden xl:inline">{m.label}</span>}
          </button>
        );
      })}
    </div>
  );
}

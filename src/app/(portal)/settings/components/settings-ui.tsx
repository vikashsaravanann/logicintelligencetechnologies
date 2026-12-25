"use client";

import { errorText } from "@/lib/ui/error-text";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { Check, Loader2 } from "lucide-react";
import { triggerSensory } from "@/lib/sensory/useSensory";

/** A settings card: heading, optional description, then rows. */
export function Panel({ title, description, children, footer }: { title: string; description?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="lit-liquid-inner overflow-hidden rounded-2xl">
      <header className="border-b border-[var(--lit-border-light,#DFE7EF)]/80 px-5 py-4 sm:px-6">
        <h2 className="text-[15px] font-semibold text-[var(--lit-navy,#0B2545)]">{title}</h2>
        {description ? <p className="mt-1 text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{description}</p> : null}
      </header>
      <div className="divide-y divide-[var(--lit-border-light,#DFE7EF)]/75">{children}</div>
      {footer ? <div className="border-t border-[var(--lit-border-light,#DFE7EF)]/80 px-5 py-3 sm:px-6">{footer}</div> : null}
    </section>
  );
}

/** Label + hint on the left, control on the right; stacks on phones. */
export function Row({ label, hint, children, htmlFor }: { label: string; hint?: ReactNode; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6">
      <div className="min-w-0">
        <label htmlFor={htmlFor} className="block text-[14px] font-medium text-[var(--lit-ink,#121826)]">
          {label}
        </label>
        {hint ? <p className="mt-0.5 text-[12.5px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{hint}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        triggerSensory("toggle_flip");
        onChange(!checked);
      }}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-[var(--lit-blue,#1565C0)]" : "bg-slate-300 dark:bg-white/20"}`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-[22px]" : "translate-x-0.5"}`} />
    </button>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="lit-liquid-inner inline-flex rounded-xl p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => {
            triggerSensory("row_select");
            onChange(o.value);
          }}
          className={`min-w-[72px] rounded-[10px] px-3 py-1.5 text-[13px] font-medium transition-colors ${value === o.value ? "bg-[var(--lit-pill-active-bg,#FFFFFF)] text-[var(--lit-pill-active-fg,#0B2545)] shadow-xs" : "text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)]"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const inputClass =
  "w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3.5 py-2.5 text-[14px] text-[var(--lit-ink,#121826)] placeholder:text-[var(--lit-text-muted,#52677C)] focus:border-[var(--lit-blue,#1565C0)] focus:bg-[var(--lit-field-focus,#FFFFFF)] focus:outline-none focus:ring-2 focus:ring-[var(--lit-blue,#1565C0)]/20";

export const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] transition-opacity hover:opacity-90 disabled:opacity-50";
export const ghostButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--lit-navy,#0B2545)] transition-colors hover:bg-[var(--lit-cloud,#F7F9FC)] disabled:opacity-50";

type SaveState = "idle" | "saving" | "saved" | "error";

/** PATCH /api/settings with a partial object; reports a small saved/error state. */
export function useSettingsSave() {
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const save = useCallback(async (patch: Record<string, unknown>) => {
    setState("saving");
    setError(null);
    try {
      const res = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
      if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not save");
      setState("saved");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), 1800);
      return true;
    } catch (e) {
      setState("error");
      setError(errorText(e, "Could not save"));
      return false;
    }
  }, []);
  return { state, error, save };
}

export function SaveStatus({ state, error }: { state: SaveState; error: string | null }) {
  if (state === "saving") return <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--lit-text-muted)]"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…</span>;
  if (state === "saved") return <span className="inline-flex items-center gap-1.5 text-[12.5px] text-emerald-700"><Check className="h-3.5 w-3.5" /> Saved</span>;
  if (state === "error") return <span role="alert" className="text-[12.5px] text-red-600">{error}</span>;
  return null;
}

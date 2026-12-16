"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

/** One status pill for every tab, coloured by meaning. */
export function StatusPill({ status }: { status: string | null | undefined }) {
  const s = (status || "pending").toLowerCase().replace(/_/g, " ");
  const tone = /(paid|fulfilled|completed|resolved|closed|confirmed|active|accepted|signed|delivered|submitted)/.test(s)
    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
    : /(fail|cancel|expired|rejected|refunded|revoked|overdue)/.test(s)
      ? "bg-rose-50 text-rose-700 border-rose-200"
      : "bg-amber-50 text-amber-700 border-amber-200";
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${tone}`}>
      {s}
    </span>
  );
}

/** Section card with a centred heading. */
export function Section({ title, icon: Icon, count, children }: { title: string; icon: LucideIcon; count?: number; children: ReactNode }) {
  return (
    <section className="rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:p-7 shadow-xs">
      <header className="mb-5 flex flex-col items-center gap-2 text-center">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--lit-light-blue,#E7F3FF)] text-[var(--lit-blue,#1565C0)]">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <h3 className="text-lg font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">
          {title}
          {typeof count === "number" ? <span className="ml-2 text-sm font-semibold text-[var(--lit-text-muted,#52677C)]">({count})</span> : null}
        </h3>
      </header>
      {children}
    </section>
  );
}

export function EmptyNote({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-5 py-8 text-center">
      <p className="max-w-md text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">{children}</p>
      {action}
    </div>
  );
}

/** A row: title + meta on the left, value/status/action on the right; stacks and centres on phones. */
export function Row({ title, meta, right }: { title: ReactNode; meta?: ReactNode; right?: ReactNode }) {
  return (
    <li className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-4 py-3.5 text-center sm:flex-row sm:justify-between sm:text-left">
      <div className="min-w-0">
        <p className="break-words text-sm font-bold text-[var(--lit-navy,#0B2545)]">{title}</p>
        {meta ? <p className="mt-0.5 text-[11px] text-[var(--lit-text-muted,#52677C)]">{meta}</p> : null}
      </div>
      {right ? <div className="flex shrink-0 flex-wrap items-center justify-center gap-2">{right}</div> : null}
    </li>
  );
}

export const linkBtn =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 text-xs font-semibold text-[var(--lit-navy,#0B2545)] transition-colors hover:border-[var(--lit-blue,#1565C0)] hover:text-[var(--lit-blue,#1565C0)]";

export const primaryBtn =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-5 text-sm font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] transition-colors hover:opacity-90 disabled:opacity-50";

export function fmtDate(v: string | null | undefined): string {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function fmtRupees(paise: number | null | undefined): string {
  return `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
/**
 * Shared building blocks for the Super Admin portal, so every page uses the
 * same button sizes, header layout, stat tiles and cards.
 *
 * Buttons: one height (h-10, or h-9 for "sm"), one radius, one type scale.
 * Use `adminButton()` for <Link>/<a>/<button> className so links and buttons match.
 */
import Link from "next/link";
import type { ComponentType, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success" | "info";
type Size = "md" | "sm";

const BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-center font-semibold leading-tight max-[380px]:whitespace-normal transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0]/40 disabled:opacity-50 disabled:pointer-events-none";
const SIZES: Record<Size, string> = {
  md: "min-h-10 px-4 py-1.5 text-[13px]",
  sm: "min-h-9 px-3 py-1 text-xs",
};
const VARIANTS: Record<Variant, string> = {
  primary: "bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)] hover:opacity-90",
  secondary:
    "border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-navy,#0B2545)] hover:border-[#1565C0] hover:text-[#1565C0]",
  ghost: "text-[var(--lit-navy,#0B2545)] hover:bg-[var(--lit-cloud,#F1F5F9)]",
  danger: "border border-red-200 bg-[var(--lit-white,#FFFFFF)] text-red-700 hover:bg-red-50",
  success: "border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  info: "border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100",
};

export function adminButton(variant: Variant = "secondary", size: Size = "md", extra = ""): string {
  return `${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${extra}`.trim();
}

type ActionTone = "neutral" | "info" | "success" | "danger";
const ACTION_TONES: Record<ActionTone, string> = {
  neutral: "border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-navy,#0B2545)] hover:border-[var(--lit-teal,#1FA9A2)]",
  info: "border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  danger: "border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100",
};

/** Row action buttons (Inspect, Confirm, Email, Complete, Cancel, Delete): identical size, centred icon + label. */
export function actionButton(tone: ActionTone = "neutral", extra = ""): string {
  return `inline-flex h-8 min-w-[92px] items-center justify-center gap-1.5 rounded-lg border px-3 text-[11px] font-bold uppercase tracking-wider shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0]/40 disabled:opacity-50 disabled:pointer-events-none ${ACTION_TONES[tone]} ${extra}`.trim();
}

export function AdminButtonLink({
  href,
  children,
  variant = "secondary",
  size = "md",
  icon: Icon,
}: {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  icon?: ComponentType<{ className?: string }>;
}) {
  return (
    <Link href={href} className={adminButton(variant, size)}>
      {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
      {children}
    </Link>
  );
}

/** Page title row: title + one-line description on the left, up to ~3 actions on the right. */
export function AdminPageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  back?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-[var(--lit-border-light,#DFE7EF)] pb-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {back ? <div className="mb-3">{back}</div> : null}
        <h1 className="text-2xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-[28px]">{title}</h1>
        {description ? <p className="mt-1 max-w-2xl text-sm text-[var(--lit-text-muted,#52677C)]">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2 md:justify-end">{actions}</div> : null}
    </header>
  );
}

/** KPI tile. Equal height in a grid; optional link makes the whole tile clickable. */
export function AdminStat({
  label,
  value,
  hint,
  href,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
  tone?: "default" | "good" | "warn" | "bad";
}) {
  const toneRing = {
    default: "",
    good: "before:bg-emerald-500",
    warn: "before:bg-amber-500",
    bad: "before:bg-red-500",
  }[tone];
  const body = (
    <div
      className={`relative flex h-full flex-col justify-between rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 sm:p-5 ${
        tone !== "default" ? `before:absolute before:left-0 before:top-4 before:h-6 before:w-1 before:rounded-r ${toneRing}` : ""
      } ${href ? "transition-colors hover:border-[#1565C0]/50" : ""}`}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)] max-[360px]:text-[10px] max-[360px]:tracking-normal">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--lit-navy,#0B2545)]">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">{hint}</p> : null}
    </div>
  );
  return href ? (
    <Link href={href} className="block h-full">
      {body}
    </Link>
  ) : (
    body
  );
}

export function AdminCard({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white ${className}`}>
      {title || action ? (
        <div className="flex items-center justify-between gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-3 sm:px-5">
          {title ? <h2 className="text-sm font-bold text-[var(--lit-navy,#0B2545)]">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function AdminEmpty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--lit-border-light,#DFE7EF)] bg-slate-50/60 px-6 py-12 text-center">
      <p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{title}</p>
      {body ? <p className="mt-1 max-w-md text-xs text-[var(--lit-text-muted,#52677C)]">{body}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

const PILL_TONES = {
  neutral: "bg-slate-100 text-slate-700",
  blue: "bg-[#EFF6FF] text-[#1565C0]",
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-800",
  red: "bg-red-50 text-red-700",
} as const;

export function AdminPill({ children, tone = "neutral" }: { children: ReactNode; tone?: keyof typeof PILL_TONES }) {
  return (
    <span className={`inline-flex h-6 items-center whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold ${PILL_TONES[tone]}`}>
      {children}
    </span>
  );
}

/** Map any free-text status to a pill tone. */
export function statusTone(status: string | null | undefined): keyof typeof PILL_TONES {
  const s = (status || "").toLowerCase();
  if (/(paid|active|accepted|signed|confirmed|resolved|closed|delivered|approved|won|sent|completed|verified)/.test(s)) return "green";
  if (/(fail|reject|cancel|expired|lost|bounced|revoked|overdue|error)/.test(s)) return "red";
  if (/(pending|review|queued|draft|waiting|open|new|scheduled|created|in_progress|in progress)/.test(s)) return "amber";
  return "neutral";
}

/** Horizontal tab bar built from links (server-friendly). Scrolls sideways on phones instead of wrapping unevenly. */
export function AdminTabs({
  tabs,
  active,
}: {
  tabs: { id: string; label: string; href: string; count?: number }[];
  active: string;
}) {
  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1" aria-label="Filter">
      {tabs.map((t) => {
        const on = t.id === active;
        return (
          <Link
            key={t.id}
            href={t.href}
            aria-current={on ? "page" : undefined}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors ${
              on
                ? "bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)]"
                : "border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-navy,#0B2545)] hover:border-[#1565C0]"
            }`}
          >
            {t.label}
            {typeof t.count === "number" ? (
              <span className={`rounded-full px-1.5 text-[10px] ${on ? "bg-white/20" : "bg-slate-100 text-slate-600"}`}>{t.count}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export interface AdminColumn<T> {
  /** Column heading (also the label on phone cards). */
  label: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
  /** Leave this column out of the phone card. */
  hideOnMobile?: boolean;
}

/**
 * One table for every admin list. Desktop: a normal table. Phones: each row
 * becomes a card (first column as the title, the rest as label/value pairs,
 * right-aligned columns as the card's action row), so nothing scrolls sideways.
 */
export function AdminTable<T>({
  rows,
  columns,
  rowKey,
  empty,
}: {
  rows: T[];
  columns: AdminColumn<T>[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
}) {
  if (rows.length === 0) return <>{empty ?? <AdminEmpty title="Nothing here yet" />}</>;
  const [first, ...rest] = columns;
  const actions = rest.filter((c) => c.align === "right");
  const details = rest.filter((c) => c.align !== "right" && !c.hideOnMobile);
  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[11px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
            <tr>
              {columns.map((c) => (
                <th key={c.label} scope="col" className={`px-4 py-3 ${c.align === "right" ? "text-right" : ""}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
            {rows.map((r) => (
              <tr key={rowKey(r)} className="align-middle transition-colors hover:bg-[var(--lit-cloud,#F7F9FC)]/70">
                {columns.map((c) => (
                  <td key={c.label} className={`px-4 py-3 ${c.align === "right" ? "text-right" : ""}`}>
                    {c.align === "right" ? <div className="flex flex-wrap items-center justify-end gap-1.5">{c.cell(r)}</div> : c.cell(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)} className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4">
            <div className="text-sm">{first.cell(r)}</div>
            {details.length ? (
              <dl className="mt-3 space-y-1.5 text-xs">
                {details.map((c) => (
                  <div key={c.label} className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-[var(--lit-text-muted,#52677C)]">{c.label}</dt>
                    <dd className="min-w-0 text-right text-[var(--lit-navy,#0B2545)]">{c.cell(r)}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {actions.length ? (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--lit-border-light,#DFE7EF)] pt-3">
                {actions.map((c) => (
                  <div key={c.label} className="contents">
                    {c.cell(r)}
                  </div>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}

/** Search box that submits as ?q= (works without JavaScript). Keeps other filters via hidden fields. */
export function AdminSearch({
  placeholder,
  defaultValue,
  keep = {},
}: {
  placeholder: string;
  defaultValue?: string;
  keep?: Record<string, string | undefined>;
}) {
  return (
    <form method="get" role="search" className="flex w-full gap-2 sm:max-w-sm">
      {Object.entries(keep).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 min-w-0 flex-1 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 text-sm text-[var(--lit-navy,#0B2545)] placeholder:text-slate-400 focus:border-[#1565C0] focus:outline-none focus:ring-2 focus:ring-[#1565C0]/15"
      />
      <button type="submit" className={adminButton("secondary", "sm")}><FormPendingSpinner />
        Search
      </button>
    </form>
  );
}

/** Same pill look as AdminTabs, for tab bars that switch in the browser (buttons, not links). */
export function tabButtonClass(on: boolean): string {
  return `inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-xs font-semibold transition-colors ${
    on
      ? "bg-[var(--lit-btn-solid-bg,#0B2545)] text-[var(--lit-btn-solid-fg,#FFFFFF)]"
      : "border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-navy,#0B2545)] hover:border-[#1565C0]"
  }`;
}

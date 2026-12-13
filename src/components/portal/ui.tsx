/**
 * Shared building blocks for the Super Admin portal, so every page uses the
 * same button sizes, header layout, stat tiles and cards.
 *
 * Buttons: one height (h-10, or h-9 for "sm"), one radius, one type scale.
 * Use `adminButton()` for <Link>/<a>/<button> className so links and buttons match.
 */
import Link from "next/link";
import type { ComponentType, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "md" | "sm";

const BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0]/40 disabled:opacity-50 disabled:pointer-events-none";
const SIZES: Record<Size, string> = {
  md: "h-10 px-4 text-[13px]",
  sm: "h-9 px-3 text-xs",
};
const VARIANTS: Record<Variant, string> = {
  primary: "bg-[var(--lit-navy,#0B2545)] text-white hover:bg-[#13365f]",
  secondary:
    "border border-[var(--lit-border-light,#DFE7EF)] bg-white text-[var(--lit-navy,#0B2545)] hover:border-[#1565C0] hover:text-[#1565C0]",
  ghost: "text-[var(--lit-navy,#0B2545)] hover:bg-slate-100",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
};

export function adminButton(variant: Variant = "secondary", size: Size = "md", extra = ""): string {
  return `${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${extra}`.trim();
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
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">{label}</p>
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
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold ${PILL_TONES[tone]}`}>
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
                ? "bg-[var(--lit-navy,#0B2545)] text-white"
                : "border border-[var(--lit-border-light,#DFE7EF)] bg-white text-[var(--lit-navy,#0B2545)] hover:border-[#1565C0]"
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

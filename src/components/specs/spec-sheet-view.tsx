import { GST_REGISTERED, GST_PRICE_NOTE } from "@/config/tax";
import { CurrencyToggle, Price } from "@/components/pricing/currency";
import Link from "next/link";
import type { ReactNode } from "react";
import { CheckCircle2, ClipboardList, CreditCard, Plug, ShieldCheck, TrendingUp, Wrench } from "lucide-react";
import PurchaseActions from "@/components/checkout/purchase-actions";
import {
  MAINTENANCE_TIERS,
  NO_UPPER_PRICE_NOTE,
  formatPaise,
  withGst,
  type MaintenanceTier,
  type ServiceStarterPlan,
} from "@/config/catalog";
import { STARTER_PAYMENT_TERMS, type SpecSheet } from "@/data/specSheets";
import { oneLineText } from "@/lib/brand-name";

interface SpecSheetViewProps {
  /** "Package Specifications" or "Service Specifications". */
  eyebrow: string;
  title: string;
  subtitle: string;
  plan: ServiceStarterPlan;
  sheet: SpecSheet;
  /** Animation shown above the heading. */
  hero?: ReactNode;
  /** Extra sections (tech stack, process, FAQs) shown after the specification. */
  children?: ReactNode;
}

const card = "rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-sm";
const sectionTitle = "text-2xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] tracking-tight";

/**
 * One specification layout for every package and every service, so prices,
 * inclusions, timelines and the Pay / Book Consultation buttons always sit in
 * the same place and line up the same way on every screen size.
 */
export default function SpecSheetView({ eyebrow, title, subtitle, plan, sheet, hero, children }: SpecSheetViewProps) {
  const price = withGst(plan.startingPricePaise);
  const perMonth = plan.unit === "month";

  return (
    <>
      {/* Heading, price and the two buttons */}
      <section className="text-center max-w-4xl mx-auto">
        {hero ? <div className="mb-10 max-w-2xl mx-auto">{hero}</div> : null}

        <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0] mb-4">
          <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
          {eyebrow}
          <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
        </span>

        <h1 className="text-3xl sm:text-5xl font-extrabold font-poppins text-[#121826] mb-4 tracking-tight leading-[1.08] text-balance">
          {oneLineText(title)}
        </h1>
        <p className="text-base sm:text-lg text-slate-600 max-w-3xl mx-auto mb-7 leading-relaxed text-pretty">{oneLineText(subtitle)}</p>

        <CurrencyToggle className="mb-5" />
        <div className="mb-2">
          <span className="block text-xs uppercase tracking-wider text-slate-500 font-mono mb-1">Starting from</span>
          <span className="text-4xl sm:text-5xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">
            <Price paise={plan.startingPricePaise} />
            {perMonth ? <span className="text-xl font-semibold text-slate-500">/mo</span> : null}
          </span>
          <span className="block text-sm text-slate-600 mt-2">
            {GST_REGISTERED ? `+ 18% GST (${formatPaise(price.totalPaise)} total)` : GST_PRICE_NOTE} · {sheet.delivery}
          </span>
        </div>
        <p className="text-xs text-slate-500 max-w-xl mx-auto mb-8">{NO_UPPER_PRICE_NOTE}</p>

        <div className="max-w-xl mx-auto">
          <PurchaseActions
            layout="row"
            payLabel={`Pay ${formatPaise(price.totalPaise)}`}
            consultTopic={title}
            item={{
              purpose: "service_starter",
              slug: plan.slug,
              title: `${plan.name} — Starting Plan`,
              subtitle: plan.baselineScope.join(" · "),
              ...price,
            }}
          />
        </div>

        <p className="mt-6 text-sm text-slate-600 max-w-2xl mx-auto">
          <span className="font-semibold text-[var(--lit-navy,#0B2545)]">Best for:</span> {sheet.bestFor}
        </p>
      </section>

      {/* What's included */}
      <section className="pt-14 pb-6 max-w-4xl mx-auto">
        <div className={`${card} p-6 sm:p-10`}>
          <h2 className={`${sectionTitle} mb-2 text-center`}>What&apos;s Included</h2>
          <p className="text-sm text-slate-500 text-center mb-8">Everything below is included in the starting price.</p>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            {sheet.inclusions.map((item) => (
              <li key={item.title} className="flex items-start gap-4">
                <span className="mt-0.5 rounded-full p-1 bg-[#E7F3FF] border border-[#1565C0]/20 shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-[#1565C0]" aria-hidden />
                </span>
                <span>
                  <span className="block text-base font-bold font-poppins text-[var(--lit-navy,#0B2545)]">{oneLineText(item.title)}</span>
                  <span className="block text-slate-600 text-sm leading-relaxed mt-1">{oneLineText(item.desc)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Integrations + what changes the price */}
      {sheet.integrations?.length || sheet.priceDrivers?.length ? (
        <section className="py-6 max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
          {sheet.integrations?.length ? (
            <div className={`${card} p-6 sm:p-8`}>
              <h2 className="flex items-center gap-2 text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-5">
                <Plug className="w-5 h-5 text-[#1FA9A2]" aria-hidden />
                Integrations Available
              </h2>
              <ul className="space-y-3">
                {sheet.integrations.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 text-[#1FA9A2] shrink-0" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {sheet.priceDrivers?.length ? (
            <div className={`${card} p-6 sm:p-8`}>
              <h2 className="flex items-center gap-2 text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-5">
                <TrendingUp className="w-5 h-5 text-[#1565C0]" aria-hidden />
                What Changes the Price
              </h2>
              <ul className="space-y-3">
                {sheet.priceDrivers.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                    <span aria-hidden className="mt-2 h-1.5 w-1.5 rounded-full bg-[#1565C0] shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-xs text-slate-500">{NO_UPPER_PRICE_NOTE}</p>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* What we need + payment terms */}
      <section className="py-6 max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className={`${card} p-6 sm:p-8`}>
          <h2 className="flex items-center gap-2 text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-5">
            <ClipboardList className="w-5 h-5 text-[#1565C0]" aria-hidden />
            What We Need From You
          </h2>
          <ul className="space-y-3">
            {sheet.whatYouNeed.map((need) => (
              <li key={need} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 rounded-full bg-[#1565C0] shrink-0" />
                {need}
              </li>
            ))}
          </ul>
        </div>
        <div className={`${card} p-6 sm:p-8`}>
          <h2 className="flex items-center gap-2 text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-5">
            <CreditCard className="w-5 h-5 text-[#6D4AFF]" aria-hidden />
            Payment Terms
          </h2>
          <ul className="space-y-3">
            {STARTER_PAYMENT_TERMS.map((term) => (
              <li key={term} className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed">
                <ShieldCheck className="w-4 h-4 mt-0.5 text-[#6D4AFF] shrink-0" aria-hidden />
                {term}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Timeline */}
      <section className="py-8 max-w-4xl mx-auto">
        <h2 className={`${sectionTitle} mb-8 text-center`}>Delivery Timeline</h2>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {sheet.timeline.map((step, i) => (
            <li key={step.day} className="flex gap-4 p-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-xs">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E7F3FF] text-sm font-bold text-[#1565C0]">
                {i + 1}
              </span>
              <span>
                <strong className="block text-[#1565C0] font-mono text-xs uppercase tracking-wider font-semibold mb-1">{step.day}</strong>
                <span className="text-slate-700 text-sm leading-relaxed">{oneLineText(step.desc)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Maintenance after launch */}
      <section className="py-8 max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <h2 className={`${sectionTitle} mb-2 flex items-center justify-center gap-2`}>
            <Wrench className="w-6 h-6 text-[#6D4AFF]" aria-hidden />
            Maintenance After Launch
          </h2>
          <p className="text-sm text-slate-600 max-w-2xl mx-auto">
            Optional fixed monthly plans. You can add one when you pay, or any time after handover.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(Object.keys(MAINTENANCE_TIERS) as MaintenanceTier[]).map((tier) => {
            const t = MAINTENANCE_TIERS[tier];
            return (
              <div key={tier} className={`${card} flex flex-col p-6 text-center`}>
                <h3 className="text-base font-bold font-poppins text-[var(--lit-navy,#0B2545)]">{t.name}</h3>
                <p className="mt-2 text-3xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">
                  <Price paise={plan.maintenance[tier]} />
                  <span className="text-sm font-medium text-slate-500">/mo</span>
                </p>
                <p className="text-xs text-slate-500 mt-1">{GST_REGISTERED ? "+ GST · " : ""}{t.response}</p>
                <ul className="mt-4 space-y-2 text-left">
                  {t.features.slice(0, 4).map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2 className="w-4 h-4 mt-0.5 text-[#1FA9A2] shrink-0" aria-hidden />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="mt-5 text-center text-sm">
          <Link href="/maintenance/plans" className="font-semibold text-[#6D4AFF] hover:underline">
            Compare all maintenance plans
          </Link>
        </p>
      </section>

      {children}
    </>
  );
}

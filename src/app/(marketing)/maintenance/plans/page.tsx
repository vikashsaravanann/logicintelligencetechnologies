'use client';
import { CurrencyToggle, Price } from "@/components/pricing/currency";
import { GST_REGISTERED, GST_PRICE_NOTE } from "@/config/tax";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, HelpCircle, Lock, ShieldCheck } from 'lucide-react';
import BackButton from '@/components/navigation/back-button';
import { RepairBanner } from '@/components/repair/repair-banner';
import CheckoutDialog, { type CheckoutItem } from '@/components/checkout/checkout-dialog';
import {
  MAINTENANCE_TIERS,
  SERVICE_STARTER_PLANS,
  formatPaise,
  maintenancePrice,
  withGst,
  type BillingCycle,
  type MaintenanceTier,
} from '@/config/catalog';

const TIERS: MaintenanceTier[] = ['essential', 'growth', 'priority'];

const FAQS = [
  {
    q: 'Can I take a plan for a website or app LIT did not build?',
    a: 'Yes. Choose the service that best matches it. In the first week we review the code and hosting; if it needs repair work before it can be maintained, we quote that separately.',
  },
  {
    q: 'What is not included?',
    a: 'New features, redesigns and large changes. Growth and Priority include monthly hours for small improvements; anything bigger is quoted separately.',
  },
  {
    q: 'How does billing work?',
    a: 'Monthly plans are paid each month; annual plans are paid once for 12 months. Every payment produces an invoice and receipt by email.',
  },
  {
    q: 'Can I switch level later?',
    a: 'Yes. Upgrades apply from the next billing period. Tell your account contact or email support.',
  },
];

export default function PublicMaintenancePlansPage() {
  const [serviceSlug, setServiceSlug] = useState(SERVICE_STARTER_PLANS[0].slug);
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  const [checkout, setCheckout] = useState<CheckoutItem | null>(null);

  // Deep link: /maintenance/plans#business-website selects that service.
  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (hash && SERVICE_STARTER_PLANS.some((s) => s.slug === hash)) setServiceSlug(hash);
  }, []);

  const service = SERVICE_STARTER_PLANS.find((s) => s.slug === serviceSlug) ?? SERVICE_STARTER_PLANS[0];

  function choose(tier: MaintenanceTier) {
    const price = maintenancePrice(service.slug, tier, cycle);
    if (!price) return;
    setCheckout({
      purpose: 'maintenance',
      slug: service.slug,
      tier,
      cycle,
      intake: 'maintenance',
      title: `${MAINTENANCE_TIERS[tier].name} — ${service.name}`,
      subtitle: `${cycle === 'annual' ? 'Annual plan (12 months)' : 'Monthly plan'} · ${MAINTENANCE_TIERS[tier].response}`,
      ...price,
    });
  }

  return (
    <main id="main-content" tabIndex={-1} className="min-h-screen bg-white text-[var(--lit-ink,#121826)] pt-28 sm:pt-36 pb-24 overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="mb-6">
          <BackButton fallbackHref="/" label="Back to Home" inline />
        </div>

        <div className="text-center mb-12 max-w-3xl mx-auto flex flex-col items-center gap-4">
          <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.18em] uppercase text-[#1565C0]">
            <span aria-hidden className="h-px w-6 bg-[#1565C0]/60" />
            After launch
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-poppins text-[#121826] tracking-tight leading-[1.08]">
            Maintenance &amp; Care Plans
          </h1>
          <p className="text-sm sm:text-base text-[#52677C] max-w-2xl mx-auto leading-relaxed">
            Fixed monthly prices for each of our {SERVICE_STARTER_PLANS.length} services. Pick your service, choose a level, and we keep it
            secure, updated and running.
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-end justify-center gap-4 mb-12 max-w-3xl mx-auto">
          <div className="flex-1">
            <label htmlFor="mp-service" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Your service
            </label>
            <select
              id="mp-service"
              value={serviceSlug}
              onChange={(e) => setServiceSlug(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white border border-[var(--lit-border-light,#DFE7EF)] text-sm text-slate-900 focus:outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15"
            >
              {SERVICE_STARTER_PLANS.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="bg-white border border-[var(--lit-border-light,#DFE7EF)] rounded-full p-1.5 inline-flex shadow-xs self-center">
            {(['monthly', 'annual'] as BillingCycle[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCycle(c)}
                aria-pressed={cycle === c}
                className={`px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold tracking-wide transition-all duration-200 ${
                  cycle === c ? 'bg-[var(--lit-navy,#0B2545)] text-white shadow-sm' : 'text-slate-600 hover:text-[var(--lit-navy,#0B2545)]'
                }`}
              >
                {c === 'monthly' ? 'Monthly' : 'Annual'}
              </button>
            ))}
          </div>
        </div>

        <CurrencyToggle className="mb-8" />

        {/* Tier cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          {TIERS.map((tier) => {
            const t = MAINTENANCE_TIERS[tier];
            const price = maintenancePrice(service.slug, tier, cycle)!;
            const popular = tier === 'growth';
            return (
              <div
                key={tier}
                className={`relative flex flex-col rounded-2xl border bg-white p-7 transition-all duration-300 hover:-translate-y-1 ${
                  popular ? 'border-[#1FA9A2] ring-2 ring-[#1FA9A2]/20 shadow-md lit-liquid-glass' : 'border-[var(--lit-border-light,#DFE7EF)] shadow-xs'
                }`}
              >
                {popular ? (
                  <div className="absolute -top-3.5 inset-x-0 flex justify-center">
                    <div className="bg-[var(--lit-navy,#0B2545)] text-white text-[10px] font-bold tracking-widest uppercase px-4 py-1 rounded-full shadow-sm">
                      Most Popular
                    </div>
                  </div>
                ) : null}
                <h2 className="text-xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] text-center">{t.name}</h2>
                <p className="text-xs text-center text-[#1565C0] font-semibold mt-1">{t.response}</p>
                <div className="text-center my-6 pb-6 border-b border-[var(--lit-border-light,#DFE7EF)]">
                  <p className="text-4xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">
                    <Price paise={price.basePaise} />
                    <span className="text-sm font-medium text-slate-500">/{cycle === 'annual' ? 'yr' : 'mo'}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {GST_REGISTERED ? (
                      <>+ GST {formatPaise(price.gstPaise, { decimals: true })} = <strong>{formatPaise(price.totalPaise, { decimals: true })}</strong></>
                    ) : (
                      GST_PRICE_NOTE
                    )}
                  </p>
                </div>
                <ul className="space-y-3 flex-1">
                  {t.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-slate-700">
                      <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={() => choose(tier)} className="lit-btn-pay w-full mt-8">
                  <Lock className="w-4 h-4" aria-hidden />
                  <span>Pay {formatPaise(price.totalPaise)} securely</span>
                </button>
              </div>
            );
          })}
        </div>

        <RepairBanner className="mx-auto -mt-8 mb-16 max-w-4xl" />

        {/* All services table */}
        <section className="mb-20">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold font-poppins text-[var(--lit-navy,#0B2545)]">Monthly prices for every service</h2>
            <p className="text-sm text-slate-600 mt-2">{GST_REGISTERED ? "Prices before 18% GST." : "No GST is charged."} Tap a service to select it above.</p>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]">
                  <th className="text-left p-4 text-slate-600 font-semibold">Service</th>
                  {TIERS.map((t) => (
                    <th key={t} className="p-4 text-center text-[var(--lit-navy,#0B2545)] font-bold">
                      {MAINTENANCE_TIERS[t].name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
                {SERVICE_STARTER_PLANS.map((s) => (
                  <tr key={s.slug} id={s.slug} className={`scroll-mt-40 ${s.slug === serviceSlug ? 'bg-blue-50/40' : 'hover:bg-slate-50/60'}`}>
                    <td className="p-4">
                      <button
                        type="button"
                        onClick={() => {
                          setServiceSlug(s.slug);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-left font-medium text-slate-800 hover:text-[#1565C0]"
                      >
                        {s.name}
                      </button>
                    </td>
                    {TIERS.map((t) => (
                      <td key={t} className="p-4 text-center">
                        <span className="font-semibold text-slate-900"><Price paise={s.maintenance[t]} /></span>
                        <span className="block text-[11px] text-slate-500">
                          {GST_REGISTERED ? `${formatPaise(withGst(s.maintenance[t]).totalPaise, { decimals: true })} incl. GST` : "per month"}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="max-w-4xl mx-auto mb-16">
          <h2 className="text-2xl font-bold font-poppins text-[var(--lit-navy,#0B2545)] text-center mb-8">Questions</h2>
          <div className="space-y-4">
            {FAQS.map((f) => (
              <div key={f.q} className="bg-white border border-[var(--lit-border-light,#DFE7EF)] rounded-2xl p-6 shadow-xs">
                <div className="flex items-start gap-3.5">
                  <HelpCircle className="w-5 h-5 text-[#1565C0] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold font-poppins text-[var(--lit-navy,#0B2545)] mb-2">{f.q}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{f.a}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Need something larger than a care plan? <Link href="/book-consultation" className="text-[#1565C0] underline">Book a ₹49 consultation</Link>.
        </p>
      </div>
      <CheckoutDialog item={checkout} onClose={() => setCheckout(null)} />
    </main>
  );
}

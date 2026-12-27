"use client";
import { GST_REGISTERED, GST_STATUS_NOTE } from "@/config/tax";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { whatsappChatUrl } from "@/config/company";
import { ArrowLeft, CheckCircle2, Loader2, Lock, ShieldCheck, Wrench } from "lucide-react";
import {
  MAINTENANCE_TIERS,
  formatPaise,
  maintenancePrice,
  type BillingCycle,
  type MaintenanceTier,
  type PurchasePurpose,
} from "@/config/catalog";
import { isInAppBrowser, openCashfreeCheckout, preloadCashfree } from "@/lib/payments/client/cashfree-browser";
import { useLogicTheme } from "@/features/logic-ai/logic-theme";

export interface CheckoutItem {
  purpose: Exclude<PurchasePurpose, "consultation">;
  slug: string;
  title: string;
  /** Short line under the title, for example the baseline scope. */
  subtitle?: string;
  basePaise: number;
  gstPaise: number;
  totalPaise: number;
  tier?: "essential" | "growth" | "priority";
  cycle?: "monthly" | "annual";
  paymentToken?: string;
  /** Maintenance plans collect the site/app being maintained and access details. */
  intake?: "project" | "maintenance" | "none";
  /** Known client details (for example from a quotation) used to prefill the form. */
  prefill?: Partial<Record<"name" | "email" | "phone" | "company" | "gstin" | "address" | "city" | "state" | "postalCode", string>>;
}

interface CheckoutDialogProps {
  item: CheckoutItem | null;
  onClose: () => void;
}

const inputClass =
  "w-full px-4 py-3 rounded-xl bg-white border border-[var(--lit-border-light,#DFE7EF)] text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15 transition-all";
const labelClass = "block text-xs font-semibold text-slate-700";

/**
 * One checkout form for every online payment. The browser sends what the
 * client is buying and their details; the server sets the price.
 */
export default function CheckoutDialog({ item, onClose }: CheckoutDialogProps) {
  const { resolved: portalTheme } = useLogicTheme("system");
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inApp, setInApp] = useState(false);
  // Optional Maintenance & Care plan, offered with service starting plans only.
  const [addonTier, setAddonTier] = useState<MaintenanceTier | null>(null);
  const [addonCycle, setAddonCycle] = useState<BillingCycle>("monthly");
  const titleId = useId();
  const firstFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
    setInApp(isInAppBrowser());
  }, []);

  useEffect(() => {
    if (!item) return;
    void preloadCashfree();
    setError(null);
    setBusy(false);
    setAddonTier(null);
    setAddonCycle("monthly");
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => firstFieldRef.current?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item]);

  if (!mounted || !item) return null;

  const offersAddon = item.purpose === "service_starter";
  const addonPrice = offersAddon && addonTier ? maintenancePrice(item.slug, addonTier, addonCycle) : null;
  const totals = {
    base: item.basePaise + (addonPrice?.basePaise ?? 0),
    gst: item.gstPaise + (addonPrice?.gstPaise ?? 0),
    total: item.totalPaise + (addonPrice?.totalPaise ?? 0),
  };
  const money = (paise: number) => formatPaise(paise, { decimals: true });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!item) return;
    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          purpose: item.purpose,
          slug: item.slug,
          tier: item.tier,
          cycle: item.cycle,
          paymentToken: item.paymentToken,
          maintenanceAddon: offersAddon && addonTier ? { tier: addonTier, cycle: addonCycle } : undefined,
          customer: {
            name: get("name"),
            email: get("email"),
            phone: get("phone"),
            company: get("company"),
            gstin: get("gstin"),
          },
          billing: { address: get("address"), city: get("city"), state: get("state"), postalCode: get("postalCode") },
          requirements: {
            summary: get("summary") || undefined,
            timeline: get("timeline") || undefined,
            siteUrl: get("siteUrl") || undefined,
            stack: get("stack") || undefined,
            accessContact: get("accessContact") || undefined,
          },
          acceptTerms: f.get("acceptTerms") === "on",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        paymentSessionId?: string;
        mode?: "sandbox" | "production";
      };
      if (!res.ok || !data.ok || !data.paymentSessionId || !data.mode) {
        setError(data.error ?? "The payment could not be started. Please try again.");
        setBusy(false);
        return;
      }
      const sdkError = await openCashfreeCheckout(data.paymentSessionId, data.mode);
      if (sdkError) {
        setError(sdkError);
        setBusy(false);
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
      setBusy(false);
    }
  }

  const isMaintenance = item.intake === "maintenance";
  const field = "space-y-1.5";

  return createPortal(
    <div
      data-logic-theme={portalTheme}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className={`fixed inset-0 z-[100] flex flex-col overscroll-contain ${
        portalTheme === "dark" ? "dark bg-[#050608] text-white" : "bg-[#F7F9FC]"
      }`}
    >
      {/* Header: back, brand, secure badge. Stays visible while the form scrolls. */}
      <header className="shrink-0 border-b border-[var(--lit-border-light,#DFE7EF)] bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 w-full max-w-2xl items-center justify-between gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-[var(--lit-navy,#0B2545)] hover:bg-slate-100 disabled:opacity-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back
          </button>
          <span className="truncate text-sm font-bold text-[var(--lit-navy,#0B2545)]">Logic&nbsp;Intelligence&nbsp;Technologies</span>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-600">
            <Lock className="h-3.5 w-3.5 text-[#6D4AFF]" aria-hidden />
            <span className="hidden min-[400px]:inline">Secure payment</span>
          </span>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <form onSubmit={handleSubmit} className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8">
          <div>
            <p className="text-sm font-semibold text-[#6D4AFF]">Review and pay</p>
            <h2 id={titleId} className="mt-1 text-2xl font-bold leading-tight text-[var(--lit-navy,#0B2545)]">
              {item.title}
            </h2>
            {item.subtitle ? <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.subtitle}</p> : null}
          </div>

          <section aria-labelledby="co-you" className="rounded-2xl bg-white ring-1 ring-[var(--lit-border-light,#DFE7EF)]">
            <h3 id="co-you" className="border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-3 text-sm font-bold text-[var(--lit-navy,#0B2545)] sm:px-5">
              Your details
            </h3>
            <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5">
              <div className={field}>
                <label className={labelClass} htmlFor="co-name">Full name *</label>
                <input ref={firstFieldRef} id="co-name" name="name" defaultValue={item.prefill?.name ?? ""} required minLength={2} maxLength={100} autoComplete="name" className={inputClass} />
              </div>
              <div className={field}>
                <label className={labelClass} htmlFor="co-company">Company / organisation</label>
                <input id="co-company" name="company" defaultValue={item.prefill?.company ?? ""} maxLength={160} autoComplete="organization" className={inputClass} />
              </div>
              <div className={field}>
                <label className={labelClass} htmlFor="co-email">Email *</label>
                <input id="co-email" name="email" defaultValue={item.prefill?.email ?? ""} type="email" required maxLength={254} autoComplete="email" className={inputClass} />
              </div>
              <div className={field}>
                <label className={labelClass} htmlFor="co-phone">Phone (WhatsApp) *</label>
                <input id="co-phone" name="phone" defaultValue={item.prefill?.phone ?? ""} type="tel" required minLength={10} maxLength={20} autoComplete="tel" inputMode="tel" className={inputClass} />
              </div>
              <div className={`${field} sm:col-span-2`}>
                <label className={labelClass} htmlFor="co-gstin">GSTIN (optional, for a B2B invoice)</label>
                <input id="co-gstin" name="gstin" defaultValue={item.prefill?.gstin ?? ""} maxLength={15} placeholder="33ABCDE1234F1Z5" className={`${inputClass} uppercase`} />
              </div>
              <div className={`${field} sm:col-span-2`}>
                <label className={labelClass} htmlFor="co-address">Billing address</label>
                <input id="co-address" name="address" defaultValue={item.prefill?.address ?? ""} maxLength={300} autoComplete="street-address" className={inputClass} />
              </div>
              <div className={field}>
                <label className={labelClass} htmlFor="co-city">City</label>
                <input id="co-city" name="city" defaultValue={item.prefill?.city ?? ""} maxLength={80} autoComplete="address-level2" className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className={field}>
                  <label className={labelClass} htmlFor="co-state">State</label>
                  <input id="co-state" name="state" defaultValue={item.prefill?.state ?? ""} maxLength={80} autoComplete="address-level1" className={inputClass} />
                </div>
                <div className={field}>
                  <label className={labelClass} htmlFor="co-pin">PIN code</label>
                  <input id="co-pin" name="postalCode" defaultValue={item.prefill?.postalCode ?? ""} maxLength={12} autoComplete="postal-code" inputMode="numeric" className={inputClass} />
                </div>
              </div>
            </div>
          </section>

          {item.intake === "none" ? null : (
            <section aria-labelledby="co-project" className="rounded-2xl bg-white ring-1 ring-[var(--lit-border-light,#DFE7EF)]">
              <h3 id="co-project" className="border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-3 text-sm font-bold text-[var(--lit-navy,#0B2545)] sm:px-5">
                {isMaintenance ? "What we will maintain" : "About your project"}
              </h3>
              {isMaintenance ? (
                <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:p-5">
                  <div className={`${field} sm:col-span-2`}>
                    <label className={labelClass} htmlFor="co-site">Website or app URL *</label>
                    <input id="co-site" name="siteUrl" required maxLength={300} placeholder="https://yourbusiness.in" className={inputClass} />
                  </div>
                  <div className={field}>
                    <label className={labelClass} htmlFor="co-stack">Built with (if known)</label>
                    <input id="co-stack" name="stack" maxLength={300} placeholder="e.g. Next.js + Supabase, WordPress" className={inputClass} />
                  </div>
                  <div className={field}>
                    <label className={labelClass} htmlFor="co-access">Technical contact</label>
                    <input id="co-access" name="accessContact" maxLength={300} placeholder="Name and phone of whoever has access" className={inputClass} />
                  </div>
                  <div className={`${field} sm:col-span-2`}>
                    <label className={labelClass} htmlFor="co-summary">Anything we should know?</label>
                    <textarea id="co-summary" name="summary" rows={3} maxLength={3000} className={inputClass} placeholder="Current issues, hosting provider, priorities…" />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 p-4 sm:p-5">
                  <div className={field}>
                    <label className={labelClass} htmlFor="co-summary">What do you need? *</label>
                    <textarea
                      id="co-summary"
                      name="summary"
                      required
                      minLength={10}
                      rows={4}
                      maxLength={3000}
                      className={inputClass}
                      placeholder="Describe your business and what you want built. Mention pages, features or integrations you need."
                    />
                  </div>
                  <div className={field}>
                    <label className={labelClass} htmlFor="co-timeline">Preferred timeline</label>
                    <select id="co-timeline" name="timeline" className={inputClass} defaultValue="">
                      <option value="">No fixed deadline</option>
                      <option value="Within 2 weeks">Within 2 weeks</option>
                      <option value="Within 1 month">Within 1 month</option>
                      <option value="1–3 months">1–3 months</option>
                    </select>
                  </div>
                </div>
              )}
            </section>
          )}

          {offersAddon ? (
            <section aria-labelledby="co-care" className="rounded-2xl bg-white ring-1 ring-[var(--lit-border-light,#DFE7EF)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-3 sm:px-5">
                <h3 id="co-care" className="flex items-center gap-2 text-sm font-bold text-[var(--lit-navy,#0B2545)]">
                  <Wrench className="h-4 w-4 text-[#6D4AFF]" aria-hidden />
                  Add a maintenance plan <span className="font-normal text-slate-500">(optional)</span>
                </h3>
                <div role="radiogroup" aria-label="Billing cycle" className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                  {(["monthly", "annual"] as const).map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={addonCycle === c}
                      onClick={() => setAddonCycle(c)}
                      className={`h-8 rounded-lg px-3 transition-colors ${addonCycle === c ? "bg-white text-[var(--lit-navy,#0B2545)] shadow-sm" : "text-slate-500"}`}
                    >
                      {c === "monthly" ? "Monthly" : "Yearly"}
                    </button>
                  ))}
                </div>
              </div>
              <div role="radiogroup" aria-labelledby="co-care" className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
                <button
                  type="button"
                  role="radio"
                  aria-checked={addonTier === null}
                  onClick={() => setAddonTier(null)}
                  className={`flex min-h-[5.5rem] flex-col items-start justify-center rounded-xl border-2 p-4 text-left transition-colors ${
                    addonTier === null ? "border-[#6D4AFF] bg-[#F1ECFF]" : "border-[var(--lit-border-light,#DFE7EF)] bg-white hover:border-slate-300"
                  }`}
                >
                  <span className="text-sm font-bold text-[var(--lit-navy,#0B2545)]">No maintenance plan</span>
                  <span className="mt-1 text-xs text-slate-500">You can add one any time after handover.</span>
                </button>
                {(Object.keys(MAINTENANCE_TIERS) as MaintenanceTier[]).map((tier) => {
                  const price = maintenancePrice(item.slug, tier, addonCycle);
                  if (!price) return null;
                  const t = MAINTENANCE_TIERS[tier];
                  const on = addonTier === tier;
                  return (
                    <button
                      key={tier}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setAddonTier(tier)}
                      className={`flex min-h-[5.5rem] flex-col items-start justify-center rounded-xl border-2 p-4 text-left transition-colors ${
                        on ? "border-[#6D4AFF] bg-[#F1ECFF]" : "border-[var(--lit-border-light,#DFE7EF)] bg-white hover:border-slate-300"
                      }`}
                    >
                      <span className="flex w-full items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-[var(--lit-navy,#0B2545)]">{t.name}</span>
                        <span className="text-sm font-bold text-[#6D4AFF]">
                          {formatPaise(price.basePaise)}
                          <span className="text-xs font-medium text-slate-500">/{addonCycle === "annual" ? "yr" : "mo"}</span>
                        </span>
                      </span>
                      <span className="mt-1 text-xs text-slate-500">{t.response}</span>
                      <span className="mt-0.5 text-xs text-slate-500">{t.features[1] ?? t.features[0]}</span>
                    </button>
                  );
                })}
              </div>
              <p className="px-4 pb-4 text-xs text-slate-500 sm:px-5">
                {GST_REGISTERED ? "Prices exclude 18% GST. " : ""}The first {addonCycle === "annual" ? "year" : "month"} is paid now; the plan starts on the day we hand over your project.{" "}
                <Link href="/maintenance/plans" target="_blank" className="font-semibold text-[#6D4AFF] underline">
                  Compare plans
                </Link>
              </p>
            </section>
          ) : null}

          <section aria-label="Price breakdown" className="rounded-2xl bg-white ring-1 ring-[var(--lit-border-light,#DFE7EF)]">
            <dl className="divide-y divide-[var(--lit-border-light,#DFE7EF)] text-sm">
              <div className="flex items-start justify-between gap-4 px-4 py-3 sm:px-5">
                <dt className="text-slate-600">{item.title}</dt>
                <dd className="shrink-0 font-medium text-[var(--lit-navy,#0B2545)]">{money(item.basePaise)}</dd>
              </div>
              {addonPrice && addonTier ? (
                <div className="flex items-start justify-between gap-4 px-4 py-3 sm:px-5">
                  <dt className="text-slate-600">
                    {MAINTENANCE_TIERS[addonTier].name} ({addonCycle === "annual" ? "first year" : "first month"})
                  </dt>
                  <dd className="shrink-0 font-medium text-[var(--lit-navy,#0B2545)]">{money(addonPrice.basePaise)}</dd>
                </div>
              ) : null}
              {GST_REGISTERED ? (
                <div className="flex items-start justify-between gap-4 px-4 py-3 sm:px-5">
                  <dt className="text-slate-600">GST (18%)</dt>
                  <dd className="shrink-0 font-medium text-[var(--lit-navy,#0B2545)]">{money(totals.gst)}</dd>
                </div>
              ) : (
                <div className="px-4 py-3 sm:px-5 text-xs text-slate-500">{GST_STATUS_NOTE}</div>
              )}
            </dl>
          </section>

          <div className="flex items-end justify-between gap-4 rounded-2xl bg-[#121826] px-5 py-4 text-white">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-white/70">Total payable</p>
              <p className="mt-0.5 text-xs text-white/70">{GST_REGISTERED ? "Including GST · " : ""}Invoice and receipt emailed</p>
            </div>
            <p className="text-2xl font-extrabold tracking-tight sm:text-3xl">{money(totals.total)}</p>
          </div>

          <label className="flex items-start gap-3 text-xs leading-relaxed text-slate-600">
            <input type="checkbox" name="acceptTerms" required className="mt-0.5 h-4 w-4 shrink-0 accent-[#6D4AFF]" />
            <span>
              I agree to the <Link href="/terms" className="text-[#6D4AFF] underline" target="_blank">terms of service</Link> and{" "}
              <Link href="/refund-policy" className="text-[#6D4AFF] underline" target="_blank">refund policy</Link>. I understand this is the
              starting scope; anything beyond it is quoted separately.
            </span>
          </label>

          {inApp ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              You are inside an app browser. If UPI apps do not open, use the menu to open this page in Chrome or Safari.
            </p>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {error}
              <span className="mt-1 block text-rose-700/90">
                Your details are kept. Try again, or{" "}
                <a
                  href={whatsappChatUrl("Hi Logic Intelligence Technologies, my online payment could not be started on your website. Could you help me complete it?")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline"
                >
                  message us on WhatsApp
                </a>
                .
              </span>
            </p>
          ) : null}

          <div className="flex flex-col gap-3">
            <button
              type="submit"
              disabled={busy}
              className="lit-btn-pay w-full whitespace-nowrap"
            >
              {busy ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden /> : <Lock className="h-4 w-4 shrink-0" aria-hidden />}
              <span className="whitespace-nowrap">{busy ? "Opening secure payment…" : `Pay ${money(totals.total)} securely`}</span>
            </button>
            <Link
              href={`/book-consultation?topic=${encodeURIComponent(item.title)}`}
              className="lit-btn-consult w-full whitespace-nowrap"
            >
              Need something custom? Book Consultation — ₹49
            </Link>
          </div>

          <ul className="space-y-1.5 pb-[env(safe-area-inset-bottom)] text-xs text-slate-600">
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 shrink-0 text-[#6D4AFF]" aria-hidden />UPI, cards, netbanking and wallets, processed securely by Logic&nbsp;Intelligence&nbsp;Technologies</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-[#6D4AFF]" aria-hidden />Your invoice and receipt are emailed as soon as payment is confirmed</li>
          </ul>
        </form>
      </div>
    </div>,
    document.body
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Loader2, Lock, ShieldCheck, X } from "lucide-react";
import { formatPaise, type PurchasePurpose } from "@/config/catalog";
import { isInAppBrowser, openCashfreeCheckout, preloadCashfree } from "@/lib/payments/client/cashfree-browser";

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
const labelClass = "block text-xs font-semibold text-slate-700 mb-1.5";

/**
 * One checkout form for every online payment. The browser sends what the
 * client is buying and their details; the server sets the price.
 */
export default function CheckoutDialog({ item, onClose }: CheckoutDialogProps) {
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inApp, setInApp] = useState(false);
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

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-6">
      <button
        type="button"
        aria-label="Close checkout"
        className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm cursor-default"
        onClick={() => !busy && onClose()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative w-full sm:max-w-2xl max-h-[94vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl border border-[var(--lit-border-light,#DFE7EF)]"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-6 sm:px-8 pt-6 pb-4 bg-white/95 backdrop-blur border-b border-[var(--lit-border-light,#DFE7EF)]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1565C0]">Secure checkout</p>
            <h2 id={titleId} className="mt-1 text-lg font-bold font-poppins text-[var(--lit-navy,#0B2545)]">
              {item.title}
            </h2>
            {item.subtitle ? <p className="mt-1 text-xs text-slate-500 leading-relaxed">{item.subtitle}</p> : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 sm:px-8 py-6 space-y-6">
          <section className="rounded-2xl bg-[#F5F9FD] border border-[var(--lit-border-light,#DFE7EF)] p-4 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Amount</span>
              <span>{formatPaise(item.basePaise, { decimals: true })}</span>
            </div>
            <div className="flex justify-between text-slate-600 mt-1">
              <span>GST (18%)</span>
              <span>{formatPaise(item.gstPaise, { decimals: true })}</span>
            </div>
            <div className="flex justify-between mt-2 pt-2 border-t border-[var(--lit-border-light,#DFE7EF)] font-bold text-[var(--lit-navy,#0B2545)]">
              <span>Total payable now</span>
              <span>{formatPaise(item.totalPaise, { decimals: true })}</span>
            </div>
          </section>

          <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <legend className="sr-only">Your details</legend>
            <div>
              <label className={labelClass} htmlFor="co-name">Full name *</label>
              <input ref={firstFieldRef} id="co-name" name="name" defaultValue={item.prefill?.name ?? ""} required minLength={2} maxLength={100} autoComplete="name" className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="co-company">Company / organisation</label>
              <input id="co-company" name="company" defaultValue={item.prefill?.company ?? ""} maxLength={160} autoComplete="organization" className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="co-email">Email *</label>
              <input id="co-email" name="email" defaultValue={item.prefill?.email ?? ""} type="email" required maxLength={254} autoComplete="email" className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="co-phone">Phone (WhatsApp) *</label>
              <input id="co-phone" name="phone" defaultValue={item.prefill?.phone ?? ""} type="tel" required minLength={10} maxLength={20} autoComplete="tel" inputMode="tel" className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="co-gstin">GSTIN (optional, for a B2B invoice)</label>
              <input id="co-gstin" name="gstin" defaultValue={item.prefill?.gstin ?? ""} maxLength={15} placeholder="33ABCDE1234F1Z5" className={`${inputClass} uppercase`} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="co-address">Billing address</label>
              <input id="co-address" name="address" defaultValue={item.prefill?.address ?? ""} maxLength={300} autoComplete="street-address" className={inputClass} />
            </div>
            <div>
              <label className={labelClass} htmlFor="co-city">City</label>
              <input id="co-city" name="city" defaultValue={item.prefill?.city ?? ""} maxLength={80} autoComplete="address-level2" className={inputClass} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass} htmlFor="co-state">State</label>
                <input id="co-state" name="state" defaultValue={item.prefill?.state ?? ""} maxLength={80} autoComplete="address-level1" className={inputClass} />
              </div>
              <div>
                <label className={labelClass} htmlFor="co-pin">PIN code</label>
                <input id="co-pin" name="postalCode" defaultValue={item.prefill?.postalCode ?? ""} maxLength={12} autoComplete="postal-code" inputMode="numeric" className={inputClass} />
              </div>
            </div>
          </fieldset>

          {item.intake === "none" ? null : isMaintenance ? (
            <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <legend className="text-xs font-bold uppercase tracking-wider text-[#1565C0] mb-3">What we will maintain</legend>
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="co-site">Website or app URL *</label>
                <input id="co-site" name="siteUrl" required maxLength={300} placeholder="https://yourbusiness.in" className={inputClass} />
              </div>
              <div>
                <label className={labelClass} htmlFor="co-stack">Built with (if known)</label>
                <input id="co-stack" name="stack" maxLength={300} placeholder="e.g. Next.js + Supabase, WordPress" className={inputClass} />
              </div>
              <div>
                <label className={labelClass} htmlFor="co-access">Technical contact</label>
                <input id="co-access" name="accessContact" maxLength={300} placeholder="Name and phone of whoever has access" className={inputClass} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="co-summary">Anything we should know?</label>
                <textarea id="co-summary" name="summary" rows={3} maxLength={3000} className={inputClass} placeholder="Current issues, hosting provider, priorities…" />
              </div>
            </fieldset>
          ) : (
            <fieldset className="grid grid-cols-1 gap-4">
              <legend className="text-xs font-bold uppercase tracking-wider text-[#1565C0] mb-3">About your project</legend>
              <div>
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
              <div>
                <label className={labelClass} htmlFor="co-timeline">Preferred timeline</label>
                <select id="co-timeline" name="timeline" className={inputClass} defaultValue="">
                  <option value="">No fixed deadline</option>
                  <option value="Within 2 weeks">Within 2 weeks</option>
                  <option value="Within 1 month">Within 1 month</option>
                  <option value="1–3 months">1–3 months</option>
                </select>
              </div>
            </fieldset>
          )}

          <label className="flex items-start gap-3 text-xs text-slate-600 leading-relaxed">
            <input type="checkbox" name="acceptTerms" required className="mt-0.5 h-4 w-4 accent-[#1565C0]" />
            <span>
              I agree to the <Link href="/terms" className="text-[#1565C0] underline" target="_blank">terms of service</Link> and{" "}
              <Link href="/refund-policy" className="text-[#1565C0] underline" target="_blank">refund policy</Link>. I understand this is the
              starting scope; anything beyond it is quoted separately.
            </span>
          </label>

          {inApp ? (
            <p className="rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs p-3">
              You are inside an app browser. If UPI apps do not open, use the menu to open this page in Chrome or Safari.
            </p>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm p-3">
              {error}
            </p>
          ) : null}

          <div className="flex flex-col sm:flex-row gap-3">
            <button type="submit" disabled={busy} className="lit-btn lit-btn-primary flex-1 justify-center">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              <span>{busy ? "Opening secure payment…" : `Pay ${formatPaise(item.totalPaise, { decimals: true })}`}</span>
            </button>
            <Link
              href={`/book-consultation?topic=${encodeURIComponent(item.title)}`}
              className="lit-btn lit-btn-secondary flex-1 justify-center"
            >
              Need something custom? Book Consultation — ₹49
            </Link>
          </div>

          <p className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Payments are processed by Cashfree Payments. UPI, cards, netbanking and wallets accepted.
          </p>
        </form>
      </div>
    </div>,
    document.body
  );
}

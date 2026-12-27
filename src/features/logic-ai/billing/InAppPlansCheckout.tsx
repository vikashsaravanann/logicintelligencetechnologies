"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Check, CheckCircle2, Loader2, Lock, Sparkles, X } from "lucide-react";
import { LOGIC_PLANS, type LogicPlan, type LogicPlanId } from "@/config/logic-plans";
import { formatPaise, withGst } from "@/config/catalog";
import { openCashfreeCheckout, preloadCashfree } from "@/lib/payments/client/cashfree-browser";
import { SPRING_FLUID } from "@/lib/sensory/motionTokens";
import { triggerSensory } from "@/lib/sensory/useSensory";
import { useLogicTheme } from "../logic-theme";
import { useOpenWebsitePlans } from "../desktop/useDesktopShell";
import { oneLineText } from "@/lib/brand-name";

type Prefill = { name: string; email: string; phone: string };

/**
 * Pure Distraction-Free In-App Plans & Prefilled Cashfree Checkout Modal:
 * Renders ONLY Subscription Plans -> 1-Tap Prefilled Billing -> Cashfree Checkout -> Live Activation.
 * Zero website header, zero footer, zero FAQs, zero external clutter.
 */
export function InAppPlansCheckout({
  open,
  currentPlanId,
  initialSelectedPlan,
  prefill,
  onClose,
  onActivated,
}: {
  open: boolean;
  currentPlanId: LogicPlanId;
  initialSelectedPlan?: "plus" | "pro" | "max" | null;
  prefill: Prefill;
  onClose: () => void;
  onActivated: (newPlanId: LogicPlanId) => void;
}) {
  const openWebsitePlans = useOpenWebsitePlans();
  const reduce = useReducedMotion();
  const { resolved: portalTheme } = useLogicTheme("system");
  const [mounted, setMounted] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<"plus" | "pro" | "max" | null>(
    initialSelectedPlan ?? null,
  );
  const [name, setName] = useState(prefill.name || "");
  const [phone, setPhone] = useState(prefill.phone || "");
  const [gstin, setGstin] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [activatedPlan, setActivatedPlan] = useState<LogicPlanId | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setSelectedPlanId(initialSelectedPlan ?? null);
    setName((prev) => prev || prefill.name || "");
    setPhone((prev) => prev || prefill.phone || "");
    setError(null);
    setBusy(false);
    setVerifying(false);
    setActivatedPlan(null);
  }, [open, initialSelectedPlan, prefill.name, prefill.phone]);

  useEffect(() => {
    if (selectedPlanId) void preloadCashfree();
  }, [selectedPlanId]);

  if (!mounted || !open) return null;

  const purchasablePlans = LOGIC_PLANS.filter((p) => p.pricePaise !== null && p.id !== "enterprise");
  const selectedPlan: LogicPlan | undefined = selectedPlanId
    ? LOGIC_PLANS.find((p) => p.id === selectedPlanId)
    : undefined;
  const priceBreakdown = selectedPlan?.pricePaise != null ? withGst(selectedPlan.pricePaise) : null;

  async function verifyAndUnlock(orderRef: string) {
    setVerifying(true);
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const res = await fetch(`/api/billing/subscription/verify?ref=${encodeURIComponent(orderRef)}`, {
          cache: "no-store",
        });
        const data = (await res.json().catch(() => ({}))) as {
          paid?: boolean;
          planId?: LogicPlanId | null;
        };
        if (data.paid && data.planId) {
          triggerSensory("auth_success");
          setActivatedPlan(data.planId);
          onActivated(data.planId);
          setVerifying(false);
          return;
        }
      } catch {
        /* retry briefly while webhook settles */
      }
      await new Promise((r) => setTimeout(r, 1200));
    }
    setVerifying(false);
    setError("Payment is processing. Your plan will unlock automatically in moments.");
  }

  async function startCashfreePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPlanId || !priceBreakdown) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/billing/subscription/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPlanId,
          name: name.trim() || prefill.email.split("@")[0] || "Logic SI Member",
          phone: phone.trim(),
          gstin: gstin.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        orderReference?: string;
        paymentSessionId?: string;
        mode?: "sandbox" | "production";
      };
      if (!res.ok || !data.paymentSessionId || !data.orderReference) {
        setError(data.error || "Could not start Cashfree checkout.");
        setBusy(false);
        return;
      }

      const cfError = await openCashfreeCheckout(
        data.paymentSessionId,
        data.mode ?? "production",
      );
      setBusy(false);
      if (cfError) {
        setError(cfError);
        return;
      }
      await verifyAndUnlock(data.orderReference);
    } catch {
      setError("Network issue while contacting Cashfree. Please try again.");
      setBusy(false);
    }
  }

  return createPortal(
    <div
      data-logic-theme={portalTheme}
      role="dialog"
      aria-modal="true"
      aria-label="Logic Super Intelligence Subscription Plans"
      className={`fixed inset-0 z-[145] flex items-start justify-center overflow-y-auto bg-[#0A0A0C]/45 p-3 backdrop-blur-md sm:items-center sm:p-6 ${portalTheme === "dark" ? "dark" : ""}`}
    >
      <motion.div
        initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={SPRING_FLUID}
        className="lit-liquid-surface relative my-auto w-full max-w-[920px] rounded-[28px] p-5 text-[#0A0A0C] shadow-2xl sm:p-7 dark:text-white"
      >
        {/* Top In-App Modal Controls */}
        <div className="mb-5 flex items-center justify-between gap-3">
          {selectedPlan && !activatedPlan ? (
            <button
              type="button"
              onClick={() => {
                triggerSensory("row_select");
                setSelectedPlanId(null);
                setError(null);
              }}
              className="lit-liquid-circle inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Plans</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.24))] px-3 py-1 text-[11px] font-semibold text-[#0A0A0C] dark:text-sky-200">
              <Sparkles className="h-3.5 w-3.5" />
              Logic Super Intelligence Plans
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              triggerSensory("drawer_close");
              onClose();
            }}
            aria-label="Close"
            className="lit-liquid-circle grid h-10 w-10 shrink-0 place-items-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {activatedPlan ? (
          <div className="flex flex-col items-center py-8 text-center">
            <div className="grid h-16 w-16 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h2 className="mt-4 text-2xl font-bold capitalize">
              {activatedPlan} Plan Activated
            </h2>
            <p className="mt-2 max-w-md text-sm text-[var(--lit-text-muted,#52677C)]">
              Welcome to expanded token limits, all five models (Swift, Core, Prism, Forge and Apex 1.0), and instant receipt delivery.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="lit-send-contrast mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full px-7 text-xs font-bold"
            >
              Return to Chat
            </button>
          </div>
        ) : !selectedPlan ? (
          <>
            <div className="mb-5 text-center sm:text-left">
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                Upgrade your workspace
              </h2>
              <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)] sm:text-sm">
                Instant 30-day access via Logic&nbsp;Intelligence&nbsp;Technologies · Opens full-screen checkout.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {purchasablePlans.map((plan) => {
                const isCurrent = currentPlanId === plan.id;
                const featured = Boolean(plan.highlight);
                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col justify-between rounded-3xl p-5 transition-all ${
                      featured
                        ? "border-2 border-[#0A0A0C] bg-white/95 shadow-lg dark:border-[#7DD3FC] dark:bg-[#141620]"
                        : "lit-liquid-inner border border-[var(--lit-border-light,#DFE7EF)]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-bold">{plan.name}</h3>
                        {isCurrent ? (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                            Active
                          </span>
                        ) : featured ? (
                          <span className="rounded-full bg-[#0A0A0C] px-2.5 py-0.5 text-[10px] font-bold text-white dark:bg-[#7DD3FC] dark:text-[#0A0A0C]">
                            Popular
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-3 flex items-baseline gap-1">
                        <span className="text-3xl font-bold">{plan.priceLabel}</span>
                        <span className="text-xs text-[var(--lit-text-muted,#52677C)]">/ 30 days</span>
                      </div>
                      <p className="mt-1 text-[11.5px] font-medium text-[#0284C7] dark:text-sky-300">
                        {plan.usageLine}
                      </p>

                      <ul className="mt-4 space-y-2 text-xs text-[var(--lit-ink,#121826)]/85 dark:text-white/85">
                        {plan.features.slice(0, 4).map((f) => (
                          <li key={f} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>{oneLineText(f)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        triggerSensory("tab_switch");
                        onClose();
                        openWebsitePlans(plan.id);
                      }}
                      className={`mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-full px-4 text-xs font-bold transition ${
                        featured
                          ? "lit-send-contrast"
                          : "border border-[#0A0A0C]/20 bg-white text-[#0A0A0C] hover:bg-slate-50 dark:border-white/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/15"
                      }`}
                    >
                      {isCurrent ? `Extend ${plan.name}` : `Get ${plan.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <form onSubmit={(e) => void startCashfreePayment(e)} className="mx-auto max-w-md space-y-4">
            <div>
              <h2 className="text-xl font-bold">Confirm {selectedPlan.name} Checkout</h2>
              <p className="mt-0.5 text-xs text-[var(--lit-text-muted,#52677C)]">
                Account: <strong className="text-[#0A0A0C] dark:text-white">{prefill.email}</strong>
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="lit-field w-full rounded-2xl px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Phone Number (for UPI / SMS Receipt)</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="lit-field w-full rounded-2xl px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">GSTIN (optional, printed on your invoice)</label>
                <input
                  type="text"
                  maxLength={15}
                  placeholder="Optional 15-character GSTIN"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  className="lit-field w-full rounded-2xl px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>

            {priceBreakdown ? (
              <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-fade-sky,rgba(125,211,252,0.16))] p-3.5 text-xs">
                <div className="flex justify-between">
                  <span>{selectedPlan.name} (30 Days)</span>
                  <span className="font-semibold">{formatPaise(priceBreakdown.basePaise, { decimals: true })}</span>
                </div>
                {priceBreakdown.gstPaise > 0 ? (
                  <div className="mt-1 flex justify-between text-[var(--lit-text-muted,#52677C)]">
                    <span>GST (18%)</span>
                    <span>{formatPaise(priceBreakdown.gstPaise, { decimals: true })}</span>
                  </div>
                ) : null}
                <div className="mt-2 flex justify-between border-t border-black/10 pt-2 text-sm font-bold dark:border-white/10">
                  <span>Total Payable</span>
                  <span>{formatPaise(priceBreakdown.totalPaise, { decimals: true })}</span>
                </div>
              </div>
            ) : null}

            {error ? (
              <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-300">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={busy || verifying || !priceBreakdown}
              className="lit-send-contrast inline-flex min-h-[46px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-xs font-bold disabled:opacity-50"
            >
              {busy || verifying ? (
                <>
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                  <span className="whitespace-nowrap">{verifying ? "Activating plan live…" : "Opening secure checkout…"}</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap">
                    Pay {priceBreakdown ? formatPaise(priceBreakdown.totalPaise, { decimals: true }) : ""} securely
                  </span>
                </>
              )}
            </button>
          </form>
        )}
      </motion.div>
    </div>,
    document.body,
  );
}

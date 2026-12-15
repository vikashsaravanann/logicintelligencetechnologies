"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Check } from "lucide-react";
import CheckoutDialog, { type CheckoutItem } from "@/components/checkout/checkout-dialog";
import { LOGIC_PLANS, type LogicPlan } from "@/config/logic-plans";
import { withGst } from "@/config/catalog";

type Props = {
  current: { planId: string; limit: number; until: string | null };
  prefill: { name: string; email: string; phone: string; company: string };
};

/** Plan cards in the style of Claude's and ChatGPT's plan pages, in LIT's design. */
export default function PlansClient({ current, prefill }: Props) {
  const [checkout, setCheckout] = useState<CheckoutItem | null>(null);
  const until = current.until ? new Date(current.until).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : null;

  const buy = (plan: LogicPlan) => {
    if (plan.pricePaise === null) return;
    setCheckout({
      purpose: "logic_plan",
      slug: plan.id,
      title: `Logic Super Intelligence ${plan.name}`,
      subtitle: `${plan.messagesPerDay?.toLocaleString("en-IN")} messages a day for 30 days`,
      ...withGst(plan.pricePaise),
      intake: "none",
      prefill: { name: prefill.name, email: prefill.email, phone: prefill.phone, company: prefill.company },
    });
  };

  return (
    <div className="min-h-dvh bg-[var(--lit-cloud,#F7F9FC)]">
      <header className="mx-auto flex max-w-[1240px] items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/logic/new" className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-[13.5px] font-semibold text-[var(--lit-navy,#0B2545)] hover:bg-white">
          <ArrowLeft className="h-4 w-4" /> Back to chat
        </Link>
        <span className="inline-flex items-center gap-2">
          <Image src="/images/logos/products/logic-voice.webp" alt="" width={28} height={28} className="h-7 w-7 rounded-full object-cover" />
          <span className="whitespace-nowrap text-[14px] font-bold text-[var(--lit-navy,#0B2545)]">Logic Super Intelligence</span>
        </span>
      </header>

      <main className="mx-auto max-w-[1240px] px-4 pb-16 pt-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-[clamp(26px,3.4vw,38px)] font-semibold tracking-tight text-[var(--lit-navy,#0B2545)]">Plans that grow with you</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
            Every plan runs on {""}<strong className="font-semibold text-[var(--lit-ink)]">Logic Opus 0.1</strong>. Paid plans last 30 days from payment and are charged in INR through Cashfree. No auto-debit: renew when you want to.
          </p>
          <p className="mt-4 inline-flex rounded-full bg-white px-4 py-1.5 text-[13px] text-[var(--lit-ink)] ring-1 ring-[var(--lit-border-light,#DFE7EF)]">
            Your plan: <strong className="ml-1 font-semibold">{LOGIC_PLANS.find((p) => p.id === current.planId)?.name ?? "Logic Intelligence Technologies account"}</strong>
            <span className="ml-1 text-[var(--lit-text-muted)]">· {current.limit.toLocaleString("en-IN")} messages a day{until ? ` · until ${until}` : ""}</span>
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {LOGIC_PLANS.map((plan) => {
            const isCurrent = plan.id === current.planId;
            return (
              <section
                key={plan.id}
                className={`relative flex flex-col rounded-2xl bg-white p-5 ${plan.highlight ? "ring-2 ring-[var(--lit-blue,#1565C0)]" : "ring-1 ring-[var(--lit-border-light,#DFE7EF)]"}`}
              >
                {plan.highlight ? (
                  <span className="absolute -top-3 left-5 rounded-full bg-[var(--lit-blue,#1565C0)] px-2.5 py-0.5 text-[11px] font-semibold text-white">Most popular</span>
                ) : null}
                <h2 className="text-[17px] font-semibold text-[var(--lit-navy,#0B2545)]">{plan.id === "included" ? "LIT account" : plan.name}</h2>
                <p className="mt-1 min-h-[40px] text-[13px] leading-snug text-[var(--lit-text-muted)]">{plan.tagline}</p>
                <p className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-[30px] font-semibold tracking-tight text-[var(--lit-ink,#121826)]">{plan.priceLabel}</span>
                  <span className="text-[12.5px] text-[var(--lit-text-muted)]">{plan.period}</span>
                </p>
                <div className="mt-4">
                  {plan.id === "enterprise" ? (
                    <Link href="/contact?topic=enterprise-logic-super-intelligence" className="flex h-10 w-full items-center justify-center rounded-xl border border-[var(--lit-navy,#0B2545)] text-[13.5px] font-semibold text-[var(--lit-navy)] hover:bg-[var(--lit-cloud)]">
                      Contact sales
                    </Link>
                  ) : plan.pricePaise === null ? (
                    <span className="flex h-10 w-full items-center justify-center rounded-xl bg-[var(--lit-cloud)] text-[13.5px] font-semibold text-[var(--lit-text-muted)]">{isCurrent ? "Your current plan" : "Included"}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => buy(plan)}
                      className={`flex h-10 w-full items-center justify-center rounded-xl text-[13.5px] font-semibold transition-opacity hover:opacity-90 ${plan.highlight ? "bg-[var(--lit-blue,#1565C0)] text-white" : "bg-[var(--lit-navy,#0B2545)] text-white"}`}
                    >
                      {isCurrent ? "Renew for 30 days" : `Get ${plan.name}`}
                    </button>
                  )}
                </div>
                <ul className="mt-5 space-y-2.5 border-t border-[var(--lit-border-light,#DFE7EF)] pt-4">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2 text-[13px] leading-snug text-[var(--lit-ink,#121826)]">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--lit-teal,#1FA9A2)]" /> {f}
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <p className="mx-auto mt-8 max-w-2xl text-center text-[12.5px] leading-relaxed text-[var(--lit-text-muted)]">
          Limits reset at midnight IST. Buying a higher plan starts it today; renewing the same plan early adds 30 days to your end date. Refunds follow our <Link href="/refund-policy" className="underline">Refund Policy</Link>. Prices include all taxes; GST is not charged until LIT registers for GST.
        </p>
      </main>
      <CheckoutDialog item={checkout} onClose={() => setCheckout(null)} />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BellRing, CheckCircle2, CreditCard, Loader2, ShieldCheck, Wallet } from "lucide-react";
import { openCashfreeCheckout, preloadCashfree } from "@/lib/payments/client/cashfree-browser";

export type LedgerRow = {
  id: string;
  entry_type: "topup" | "promo_grant" | "usage_debit" | "refund" | "adjustment";
  amount_paise: number;
  balance_after_paise: number;
  description: string;
  created_at: string;
};
export type RateRow = { id: string; name: string; inputPaise1m: number; outputPaise1m: number };

type AutoReload = { enabled: boolean; thresholdRupees: number; amountRupees: number; monthlyCapRupees: number };

const inr = (paise: number, decimals = true) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: decimals ? 2 : 0, maximumFractionDigits: decimals ? 2 : 0 }).format(paise / 100);

const ENTRY_LABEL: Record<LedgerRow["entry_type"], string> = {
  topup: "Top-up",
  promo_grant: "Credit",
  usage_debit: "API usage",
  refund: "Refund",
  adjustment: "Adjustment",
};

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[14px] text-slate-900 outline-none transition focus:border-[#0B94DE] focus:ring-2 focus:ring-[#0B94DE]/20";

export function AddFundsClient(props: {
  email: string;
  defaultName: string;
  defaultPhone: string;
  planName: string;
  balancePaise: number;
  heldPaise: number;
  justAdded: boolean;
  initialRupees?: string;
  packs: ReadonlyArray<number>;
  minRupees: number;
  maxRupees: number;
  autoReload: AutoReload;
  ledger: LedgerRow[];
  rates: RateRow[];
}) {
  const router = useRouter();
  const [rupees, setRupees] = useState<string>(props.initialRupees ?? String(props.packs[1] ?? 1000));
  const [name, setName] = useState(props.defaultName);
  const [phone, setPhone] = useState(props.defaultPhone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(props.justAdded ? "Payment received. Your credits are in your wallet." : null);
  const [ar, setAr] = useState<AutoReload>(props.autoReload);
  const [arMsg, setArMsg] = useState<string | null>(null);

  const amount = Number(rupees);
  const amountOk = /^[1-9]\d*$/.test(rupees) && amount >= props.minRupees && amount <= props.maxRupees;
  const phoneOk = /^[+0-9 ()-]{10,20}$/.test(phone.trim());

  const sortedRates = useMemo(() => {
    const order = ["swift", "core", "prism", "forge", "apex"];
    const rank = (id: string) => { const i = order.indexOf(id); return i < 0 ? order.length : i; };
    return [...props.rates].sort((a, b) => rank(a.id) - rank(b.id));
  }, [props.rates]);

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (!amountOk || !phoneOk || busy) return;
    setError(null);
    setDone(null);
    setBusy(true);
    void preloadCashfree();
    try {
      const res = await fetch("/api/billing/subscription/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topupRupees: amount, name: name.trim() || props.email.split("@")[0] || "Logic Console user", phone: phone.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; orderReference?: string; paymentSessionId?: string; mode?: "sandbox" | "production" };
      if (!res.ok || !data.paymentSessionId || !data.orderReference) {
        setError(data.error || "Could not start the payment. Please try again.");
        setBusy(false);
        return;
      }
      const cfError = await openCashfreeCheckout(data.paymentSessionId, data.mode ?? "production");
      if (cfError) {
        setError(cfError);
        setBusy(false);
        return;
      }
      // Confirm with Cashfree, then refresh the balance and history.
      for (let i = 0; i < 6; i++) {
        const v = await fetch(`/api/billing/subscription/verify?ref=${encodeURIComponent(data.orderReference)}`, { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => ({}));
        if ((v as { paid?: boolean }).paid) {
          setDone(`${inr(amount * 100, false)} added to your wallet.`);
          router.refresh();
          break;
        }
        await new Promise((r) => setTimeout(r, 1500));
      }
    } catch {
      setError("Network issue while contacting Cashfree. Please try again.");
    }
    setBusy(false);
  }

  async function saveAutoReload() {
    setArMsg(null);
    const res = await fetch("/api/logic/wallet-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(ar),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setArMsg(res.ok ? "Saved." : data.error || "Could not save.");
  }

  return (
    <div data-logic-theme="light" className="min-h-dvh bg-[#F6F9FC] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/console" className="inline-flex items-center gap-2 text-[13px] font-medium text-slate-600 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4" /> Logic Console
          </Link>
          <div className="flex items-center gap-2">
            <Image src="/images/logos/circular/lit-company-256.png" alt="Logic Intelligence Technologies" width={28} height={28} className="h-7 w-7 rounded-full" />
            <span className="hidden text-[13px] font-semibold sm:inline">Logic&nbsp;Intelligence&nbsp;Technologies</span>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl items-start gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:py-10">
        <section className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Add funds</h1>
            <p className="mt-1 text-[14px] text-slate-600">
              Prepaid credits for the Logic Super Intelligence API. Your {props.planName} plan&apos;s API allowance is used first; credits cover calls after that.
            </p>
          </div>

          {done && (
            <div role="status" className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[14px] text-emerald-800">
              <CheckCircle2 className="h-5 w-5 shrink-0" /> {done}
            </div>
          )}

          <form onSubmit={pay} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div>
              <div className="text-[13px] font-semibold text-slate-800">Amount</div>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {props.packs.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setRupees(String(p))}
                    aria-pressed={rupees === String(p)}
                    className={`h-11 rounded-xl border px-2 text-[14px] font-semibold tabular-nums transition ${
                      rupees === String(p) ? "border-[#6D4AFF] bg-[#6D4AFF] text-white shadow-sm shadow-[#6D4AFF]/30" : "border-slate-200 bg-white text-slate-800 hover:border-[#6D4AFF]/50 hover:text-[#6D4AFF]"
                    }`}
                  >
                    {inr(p * 100, false)}
                  </button>
                ))}
              </div>
              <label className="mt-3 block text-[12.5px] font-medium text-slate-600">
                Or enter an amount (₹{props.minRupees.toLocaleString("en-IN")} – ₹{props.maxRupees.toLocaleString("en-IN")})
                <input inputMode="numeric" value={rupees} onChange={(e) => setRupees(e.target.value.replace(/[^\d]/g, ""))} className={`${inputCls} mt-1 tabular-nums`} aria-invalid={!amountOk} />
              </label>
              {!amountOk && rupees !== "" && <p className="mt-1 text-[12px] text-rose-600">Enter whole rupees between ₹{props.minRupees} and ₹{props.maxRupees.toLocaleString("en-IN")}.</p>}
            </div>

            <div className="grid items-end gap-3 sm:grid-cols-2">
              <label className="block text-[12.5px] font-medium text-slate-600">
                Name on the receipt
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} className={`${inputCls} mt-1`} autoComplete="name" />
              </label>
              <label className="block text-[12.5px] font-medium text-slate-600">
                Mobile number (for Cashfree)
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" inputMode="tel" autoComplete="tel" className={`${inputCls} mt-1`} aria-invalid={phone.trim() !== "" && !phoneOk} />
              </label>
            </div>
            {!phoneOk && (
              <p className="-mt-2 text-[12px] text-slate-500">{phone.trim() ? "Enter a valid 10-digit mobile number." : "Add your mobile number to continue. Cashfree needs it for the payment."}</p>
            )}

            <div className="rounded-2xl bg-slate-50 px-4 py-3 text-[13.5px]">
              <div className="flex justify-between"><span className="text-slate-600">You pay</span><span className="font-semibold tabular-nums">{amountOk ? inr(amount * 100) : "—"}</span></div>
              <div className="mt-1 flex justify-between"><span className="text-slate-600">Credits added</span><span className="font-semibold tabular-nums">{amountOk ? inr(amount * 100) : "—"}</span></div>
              <div className="mt-1 text-[12px] text-slate-500">Receipt sent to {props.email}</div>
            </div>

            {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-[13px] text-rose-700">{error}</p>}

            <button
              type="submit"
              disabled={!amountOk || !phoneOk || busy}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6D4AFF] px-5 text-[14.5px] font-semibold text-white shadow-sm shadow-[#6D4AFF]/30 transition hover:bg-[#5B3BEA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D4AFF]/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#6D4AFF]/45 disabled:shadow-none"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              {busy ? "Opening secure checkout…" : `Pay ${amountOk ? inr(amount * 100, false) : ""} with Cashfree`}
            </button>

            <div className="flex items-start justify-center gap-2 text-center text-[12px] text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <div className="font-medium text-slate-600">UPI · Visa · Mastercard · RuPay · Net banking · Wallets</div>
                <div className="mt-0.5 text-slate-400">Card details are entered on Cashfree&apos;s secure page, never stored by LIT.</div>
              </div>
            </div>
          </form>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2 text-[14px] font-semibold"><BellRing className="h-4 w-4 text-[#0B94DE]" /> Auto-reload</div>
            <p className="mt-1 text-[13px] text-slate-600">
              When your balance drops below the threshold, we email you a one-tap top-up link for the reload amount, at most once a day and within your monthly cap.
            </p>
            <label className="mt-3 flex items-center gap-2 text-[13.5px] font-medium">
              <input type="checkbox" checked={ar.enabled} onChange={(e) => setAr({ ...ar, enabled: e.target.checked })} className="h-4 w-4 accent-[#6D4AFF]" />
              Turn on auto-reload
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["thresholdRupees", "When balance is below (₹)"],
                  ["amountRupees", "Reload amount (₹)"],
                  ["monthlyCapRupees", "Monthly cap (₹)"],
                ] as const
              ).map(([k, label]) => (
                <label key={k} className="block text-[12.5px] font-medium text-slate-600">
                  {label}
                  <input inputMode="numeric" value={ar[k]} disabled={!ar.enabled} onChange={(e) => setAr({ ...ar, [k]: Number(e.target.value.replace(/[^\d]/g, "")) || 0 })} className={`${inputCls} mt-1 tabular-nums disabled:bg-slate-50 disabled:text-slate-400`} />
                </label>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3">
              <button type="button" onClick={() => void saveAutoReload()} className="inline-flex h-10 items-center justify-center rounded-xl bg-[#6D4AFF] px-5 text-[13px] font-semibold text-white shadow-sm shadow-[#6D4AFF]/30 transition hover:bg-[#5B3BEA]">Save auto-reload</button>
              {arMsg && <span className="text-[12.5px] text-slate-600">{arMsg}</span>}
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <div className="rounded-3xl bg-gradient-to-br from-[#0D1B3E] via-[#1B1F5E] to-[#6D4AFF] p-6 text-white shadow-sm">
            <div className="flex items-center gap-2 text-[12.5px] text-white/70"><Wallet className="h-4 w-4" /> Wallet balance</div>
            <div className="mt-2 text-4xl font-bold tabular-nums">{inr(props.balancePaise)}</div>
            {props.heldPaise > 0 && <div className="mt-1 text-[12px] text-white/60">{inr(props.heldPaise)} held for calls in progress</div>}
            <div className="mt-4 text-[12.5px] text-white/70">Plan: {props.planName} · <Link href="/logic/plans" className="underline underline-offset-2 hover:text-white">See plans</Link></div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-[14px] font-semibold">API prices per 1M tokens</div>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead><tr className="text-left text-slate-500"><th className="pb-2 font-medium">Model</th><th className="pb-2 text-right font-medium">Input</th><th className="pb-2 text-right font-medium">Output</th></tr></thead>
                <tbody>
                  {sortedRates.map((r) => (
                    <tr key={r.id} className="border-t border-slate-100">
                      <td className="py-2.5 font-medium">{r.name}</td>
                      <td className="py-2.5 pl-3 text-right tabular-nums">{inr(r.inputPaise1m)}</td>
                      <td className="py-2.5 pl-3 text-right tabular-nums">{inr(r.outputPaise1m)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="text-[14px] font-semibold">History</div>
            {props.ledger.length === 0 ? (
              <p className="mt-2 text-[13px] text-slate-500">No transactions yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100">
                {props.ledger.map((l) => (
                  <li key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                    <div className="min-w-0">
                      <div className="font-medium">{ENTRY_LABEL[l.entry_type]}</div>
                      <div className="truncate text-[12px] text-slate-500">
                        {new Date(l.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {l.description}
                      </div>
                    </div>
                    <div className={`shrink-0 font-semibold tabular-nums ${l.amount_paise < 0 || l.entry_type === "usage_debit" ? "text-slate-700" : "text-emerald-700"}`}>
                      {l.entry_type === "usage_debit" ? "−" : "+"}{inr(Math.abs(l.amount_paise))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}

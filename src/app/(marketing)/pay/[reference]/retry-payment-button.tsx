"use client";

import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { formatPaise } from "@/config/catalog";
import { openCashfreeCheckout } from "@/lib/payments/client/cashfree-browser";

export default function RetryPaymentButton({ reference, totalPaise }: { reference: string; totalPaise: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function retry() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/checkout/resume", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reference }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) as { ok?: boolean; error?: string; paymentSessionId?: string; mode?: "sandbox" | "production" };
    if (!res?.ok || !data.ok || !data.paymentSessionId || !data.mode) {
      setError(data?.error ?? "Could not restart the payment. Please try again.");
      setBusy(false);
      return;
    }
    const sdkError = await openCashfreeCheckout(data.paymentSessionId, data.mode);
    if (sdkError) {
      setError(sdkError);
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button type="button" onClick={retry} disabled={busy} className="lit-btn-pay">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" aria-hidden />}
        <span>Pay {formatPaise(totalPaise)} securely</span>
      </button>
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
    </div>
  );
}

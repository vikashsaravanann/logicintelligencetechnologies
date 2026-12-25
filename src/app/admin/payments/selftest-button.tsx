"use client";

import { useState } from "react";
import { adminButton } from "../components/ui";

interface Result {
  ok: boolean;
  mode?: string;
  keyConfigured?: boolean;
  orderCreated?: boolean;
  orderReadBack?: boolean;
  error?: string;
}

/** Creates one unpaid ₹1 Cashfree order and reads it back. Nothing is charged. */
export function CashfreeSelfTestButton() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  async function run() {
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/payments/cashfree-selftest", { method: "POST" });
      const answer = (await res.json().catch(() => null)) as Result | null;
      setResult(res.ok && answer ? answer : { ok: false, error: answer?.error ?? `The server answered with ${res.status}` });
    } catch {
      setResult({ ok: false, error: "Network error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-stretch gap-2 sm:items-end">
      <button type="button" onClick={run} disabled={busy} className={adminButton("secondary")}>
        {busy ? "Testing…" : "Test Cashfree connection"}
      </button>
      {result ? (
        <p role="status" className={`text-xs ${result.ok ? "text-emerald-700" : "text-red-700"}`}>
          {result.ok
            ? `Working (${result.mode} mode). A ₹1 test order was created and read back; nothing was charged.`
            : `Not working: ${result.error || (result.keyConfigured === false ? "Cashfree keys are missing" : "unknown error")}`}
        </p>
      ) : null}
    </div>
  );
}

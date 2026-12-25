"use client";

import { Check, Loader2 } from "lucide-react";
import { adminButton } from "@/components/portal/ui";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  workspaceId: string;
  facts: [label: string, value: string][];
  permissions: { label: string; description: string }[];
}

const INPUT = "mt-1 h-11 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 text-sm text-[var(--lit-navy,#0B2545)] focus:border-[#1565C0] focus:outline-none focus:ring-2 focus:ring-[#1565C0]/15";

/** Step 1 shows what the person may do, step 2 sets the password and activates the workspace. */
export function StaffSetupPasswordForm({ workspaceId, facts, permissions }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 12) return setError("Password must be at least 12 characters.");
    if (password !== confirm) return setError("Password confirmation does not match.");
    setBusy(true);
    try {
      const res = await fetch("/api/staff/setup-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmPassword: confirm, workspaceId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not update password.");
        setBusy(false);
        return;
      }
      router.replace("/staff/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <p className="text-xs font-semibold text-[var(--lit-text-muted,#52677C)]">Step {step} of 2</p>
      <h1 className="mt-1 text-xl font-bold text-[var(--lit-navy,#0B2545)]">{step === 1 ? "Your role and permissions" : "Choose your password"}</h1>
      {step === 1 ? (
        <>
          <dl className="mt-5 divide-y divide-[var(--lit-border-light,#DFE7EF)] rounded-xl border border-[var(--lit-border-light,#DFE7EF)] text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="flex items-start justify-between gap-4 px-4 py-2.5">
                <dt className="shrink-0 text-[var(--lit-text-muted,#52677C)]">{label}</dt>
                <dd className="min-w-0 break-words text-right font-semibold text-[var(--lit-navy,#0B2545)]">{value}</dd>
              </div>
            ))}
          </dl>
          <h2 className="mt-6 text-sm font-bold text-[var(--lit-navy,#0B2545)]">You can</h2>
          {permissions.length ? (
            <ul className="mt-3 space-y-3">
              {permissions.map((p) => (
                <li key={p.label + p.description} className="flex gap-3">
                  <Check aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{p.label}</p>
                    <p className="text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">{p.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[var(--lit-text-muted,#52677C)]">Open your workspace and profile. The founder adds more permissions when you need them.</p>
          )}
          <p className="mt-5 text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">Prices, issuing invoices, exports and access for other people stay with Vikash Saravanan, Founder &amp; CEO.</p>
          <button type="button" onClick={() => setStep(2)} className={adminButton("primary", "md", "mt-6 w-full")}>Next</button>
        </>
      ) : (
        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--lit-navy,#0B2545)]" htmlFor="pw">New password (at least 12 characters)</label>
            <input id="pw" type="password" autoComplete="new-password" className={INPUT} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={12} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--lit-navy,#0B2545)]" htmlFor="pw2">Confirm password</label>
            <input id="pw2" type="password" autoComplete="new-password" className={INPUT} value={confirm} onChange={(e) => setConfirm(e.target.value)} required minLength={12} />
          </div>
          {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">{error}</p> : null}
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setStep(1)} disabled={busy} className={adminButton("secondary")}>Back</button>
            <button type="submit" disabled={busy} aria-busy={busy} className={adminButton("primary")}>
              {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
              {busy ? "Activating…" : "Activate"}
            </button>
          </div>
        </form>
      )}
    </>
  );
}

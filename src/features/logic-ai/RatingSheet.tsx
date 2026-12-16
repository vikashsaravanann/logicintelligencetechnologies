"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { GlassSheet } from "./GlassSheet";

const GOOD = [["Factually correct", "Easy to understand"], ["Informative", "Creative/interesting", "Other"]];
const BAD = [["Not factually correct", "Hard to understand"], ["Not helpful", "Unsafe or harmful", "Other"]];

/** "Why did you choose this rating?" — chips, a note and a consent box, saved with the rating. */
export function RatingSheet({ messageId, value, onClose, onSaved }: { messageId: string; value: 1 | -1; onClose: () => void; onSaved: () => void }) {
  const [reasons, setReasons] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [consent, setConsent] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rows = value === 1 ? GOOD : BAD;

  const toggle = (r: string) => setReasons((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r]));

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/logic/ratings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messageId, value, reasons, comment, consent }) });
    setBusy(false);
    if (!res.ok) return setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not send. Please try again.");
    onSaved();
    onClose();
  };

  return (
    <GlassSheet title="Why did you choose this rating?" onClose={onClose}>
      <div className="space-y-2.5">
        {rows.map((row, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            {row.map((r) => {
              const on = reasons.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggle(r)}
                  aria-pressed={on}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[14.5px] font-medium transition-colors ${on ? "bg-sky-100 text-sky-900 ring-1 ring-sky-300" : "bg-black/[0.06] text-[var(--lit-ink,#0F172A)] hover:bg-black/[0.09]"}`}
                >
                  {on ? <Check className="h-4 w-4" /> : null}
                  {r}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value.slice(0, 2000))}
        rows={4}
        placeholder="Provide additional feedback"
        className="mt-4 block w-full resize-none rounded-[22px] bg-black/[0.05] px-4 py-3 text-[15px] text-[var(--lit-ink,#0F172A)] outline-none placeholder:text-[var(--lit-text-muted,#52677C)] focus:bg-black/[0.07]"
        aria-label="Additional feedback"
      />
      <label className="mt-4 flex items-start gap-3 text-[13.5px] leading-snug text-[var(--lit-text-muted,#52677C)]">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#0EA5E9]" />
        <span>
          I allow Logic Intelligence Technologies to review this reply and the conversation it came from to improve Logic Super Intelligence. Reviews are done by our team only.
        </span>
      </label>
      {error ? <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p> : null}
      <div className="mt-4 flex justify-end">
        <button type="button" onClick={() => void submit()} disabled={busy} className="rounded-full bg-sky-300 px-7 py-3 text-[15px] font-semibold text-sky-950 hover:bg-sky-400 disabled:opacity-60">
          {busy ? "Sending…" : "Submit"}
        </button>
      </div>
      <p className="mt-4 border-t border-black/10 pt-3 text-[12px] leading-snug text-[var(--lit-text-muted,#52677C)]">
        Under India&apos;s DPDP Act 2023 you can review or delete your activity at any time in{" "}
        <Link href="/settings/privacy" className="underline decoration-dotted underline-offset-2">Settings › Logic history</Link>.
      </p>
    </GlassSheet>
  );
}

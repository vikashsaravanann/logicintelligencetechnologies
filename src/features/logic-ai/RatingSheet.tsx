"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { GlassSheet } from "./GlassSheet";

const GOOD = ["Factually correct", "Easy to understand", "Informative", "Creative/interesting", "Other"];
const BAD = ["Not factually correct", "Hard to understand", "Not helpful", "Unsafe or harmful", "Other"];

/** "Why did you choose this rating?" — chips, feedback input and DPDP consent saved with the rating. */
export function RatingSheet({
  messageId,
  value,
  onClose,
  onSaved,
  theme = "light",
}: {
  messageId: string;
  value: 1 | -1;
  onClose: () => void;
  onSaved: () => void;
  theme?: "light" | "dark";
}) {
  const [reasons, setReasons] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  // Consent is given by ticking the box, never by leaving it as it is.
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = value === 1 ? GOOD : BAD;

  const toggle = (r: string) => setReasons((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r]));

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/logic/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId, value, reasons, comment: comment.trim(), consent }),
      });
      if (!res.ok) {
        const payload = (await res.json().catch(() => ({}))) as { error?: string };
        setError(payload.error ?? "Could not send feedback. Please try again.");
        return;
      }
      onSaved();
      onClose();
    } catch {
      setError("Network error while saving feedback. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassSheet title="Why did you choose this rating?" onClose={onClose} theme={theme}>
      <div className="flex flex-wrap gap-2">
        {items.map((r) => {
          const on = reasons.includes(r);
          return (
            <button
              key={r}
              type="button"
              onClick={() => toggle(r)}
              aria-pressed={on}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13.5px] sm:text-[14px] font-medium [-webkit-tap-highlight-color:transparent] transition-colors ${
                on ? "bg-sky-100 text-sky-900 ring-1 ring-sky-400" : "bg-black/[0.06] text-[var(--lit-ink,#0F172A)] hover:bg-black/[0.09]"
              }`}
            >
              {on ? <Check className="h-4 w-4 shrink-0" /> : null}
              {r}
            </button>
          );
        })}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value.slice(0, 2000))}
        rows={4}
        placeholder="Provide additional feedback"
        enterKeyHint="done"
        className="lit-field mt-4 block w-full resize-none rounded-[20px] px-4 py-3 text-[16px] sm:text-[15px] leading-relaxed outline-none transition-colors focus:ring-2 focus:ring-sky-500/30"
        aria-label="Additional feedback"
      />
      <label className="mt-4 flex cursor-pointer items-start gap-3 text-[13px] leading-snug text-[var(--lit-text-muted,#52677C)]">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#0EA5E9]" />
        <span>
          I allow Logic&nbsp;Intelligence&nbsp;Technologies to review this reply and the conversation it came from to improve Logic Super Intelligence. Only our own team reads it, and we may keep a short lesson from it with your name and details taken out.
        </span>
      </label>
      {error ? <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[13px] text-red-700">{error}</p> : null}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-[14px] font-semibold text-[var(--lit-text-muted,#52677C)] hover:bg-black/[0.05]">
          Cancel
        </button>
        <button type="button" onClick={() => void submit()} disabled={busy} className="rounded-full bg-[#0EA5E9] px-7 py-2.5 text-[14.5px] font-semibold text-white shadow-sm hover:bg-[#0284C7] disabled:opacity-60">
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

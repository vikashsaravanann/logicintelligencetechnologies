"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyField({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <code className="min-w-0 flex-1 truncate rounded-lg bg-[var(--lit-cloud,#F4F7FB)] px-2.5 py-1.5 font-mono text-[12px] text-[var(--lit-ink)]">{value}</code>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          });
        }}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[var(--lit-text-muted)] hover:bg-[var(--lit-cloud)] hover:text-[var(--lit-navy)]"
        aria-label={`Copy ${label}`}
      >
        {done ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
      </button>
    </div>
  );
}

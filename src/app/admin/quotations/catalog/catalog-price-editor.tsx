"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { saveCatalogPrice } from "./actions";

/** Inline starting-price editor for one catalog service. Empty = no starting price. */
export function CatalogPriceEditor({ code, initialPaise, canEdit }: { code: string; initialPaise: number | null; canEdit: boolean }) {
  const [value, setValue] = useState(initialPaise ? String(initialPaise / 100) : "");
  const [saved, setSaved] = useState(initialPaise ? String(initialPaise / 100) : "");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = value.trim() !== saved;

  const save = () =>
    start(async () => {
      const v = value.trim();
      const rupees = v === "" ? null : Number(v);
      if (rupees !== null && !Number.isFinite(rupees)) return setMsg({ ok: false, text: "Numbers only" });
      const res = await saveCatalogPrice({ code, rupees });
      if (res.ok) {
        const next = res.paise ? String(res.paise / 100) : "";
        setSaved(next);
        setValue(next);
        setMsg({ ok: true, text: "Saved" });
      } else setMsg({ ok: false, text: res.error });
    });

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5">
        <label htmlFor={`price-${code}`} className="text-[11px] font-semibold text-slate-500">Starting price ₹</label>
        <input
          id={`price-${code}`}
          type="number"
          inputMode="decimal"
          min={0}
          step="0.01"
          value={value}
          disabled={!canEdit || pending}
          onChange={(e) => {
            setValue(e.target.value);
            setMsg(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && dirty) save();
          }}
          placeholder="Not set"
          className="w-28 rounded-md border border-slate-200 px-2 py-1 font-mono text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50"
        />
        {canEdit && dirty ? (
          <button type="button" onClick={save} disabled={pending} className="inline-flex items-center gap-1 rounded-md bg-[var(--lit-navy,#0B2545)] px-2 py-1 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-60">
            {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : null} Save
          </button>
        ) : null}
      </div>
      {msg ? (
        <p role="status" className={`flex items-center gap-1 text-[11px] ${msg.ok ? "text-emerald-700" : "text-red-600"}`}>
          {msg.ok ? <Check className="h-3 w-3" /> : null} {msg.text}
        </p>
      ) : null}
    </div>
  );
}

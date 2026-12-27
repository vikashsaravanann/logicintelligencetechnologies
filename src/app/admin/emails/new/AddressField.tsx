"use client";

import { X } from "lucide-react";
import { useId, useState } from "react";
import { COMPOSE_LIMITS, isSendableAddress, splitAddresses } from "@/lib/email/compose-shared";

/** One address line of a mail program: each address becomes a chip. */
export function AddressField({ label, value, onChange }: { label: string; value: string[]; onChange: (next: string[]) => void }) {
  const id = useId();
  const [typed, setTyped] = useState("");
  const wrong = value.filter((v) => !isSendableAddress(v));

  const add = (text: string) => {
    const next = splitAddresses(text).filter((a) => !value.includes(a));
    if (next.length) onChange([...value, ...next]);
    setTyped("");
  };

  return (
    <div className="flex items-start gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-2">
      <label htmlFor={id} className="w-14 shrink-0 pt-1.5 text-sm text-[var(--lit-text-muted,#52677C)]">{label}</label>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {value.map((address) => (
            <span key={address} className={`inline-flex max-w-full items-center gap-1 rounded-full border py-0.5 pl-2.5 pr-1 text-sm ${isSendableAddress(address) ? "border-[var(--lit-border-light,#DFE7EF)] bg-slate-50 text-[var(--lit-navy,#0B2545)]" : "border-red-300 bg-red-50 text-red-800"}`}>
              <span className="min-w-0 truncate">{address}</span>
              <button type="button" aria-label={`Remove ${address}`} className="grid h-5 w-5 shrink-0 place-items-center rounded-full hover:bg-slate-200" onClick={() => onChange(value.filter((v) => v !== address))}>
                <X aria-hidden className="h-3 w-3" />
              </button>
            </span>
          ))}
          <input
            id={id}
            type="text"
            inputMode="email"
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onBlur={() => add(typed)}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === "," || e.key === ";" || e.key === " " || e.key === "Tab") && typed.trim()) {
                if (e.key !== "Tab") e.preventDefault();
                add(typed);
              } else if (e.key === "Enter") e.preventDefault();
              else if (e.key === "Backspace" && !typed && value.length) onChange(value.slice(0, -1));
            }}
            onPaste={(e) => {
              const text = e.clipboardData.getData("text");
              if (!/[,;\n<]/.test(text)) return;
              e.preventDefault();
              add(typed + text);
            }}
            className="min-w-[8rem] flex-1 bg-transparent py-1.5 text-sm text-[var(--lit-navy,#0B2545)] focus:outline-none"
          />
        </div>
        {wrong.length ? <p role="alert" className="pb-1 text-xs text-red-700">Please correct the red address.</p> : null}
        {value.length > COMPOSE_LIMITS.recipientsPerField ? <p role="alert" className="pb-1 text-xs text-red-700">Use at most {COMPOSE_LIMITS.recipientsPerField} addresses here.</p> : null}
      </div>
    </div>
  );
}

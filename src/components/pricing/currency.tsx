"use client";

import { useSyncExternalStore } from "react";
import { formatPaise } from "@/config/catalog";
import { formatUsd, USD_NOTE } from "@/config/currency";

export type Currency = "INR" | "USD";

const KEY = "lit-currency";
const listeners = new Set<() => void>();

function read(): Currency {
  if (typeof window === "undefined") return "INR";
  const fromUrl = new URLSearchParams(window.location.search).get("cur");
  if (fromUrl?.toUpperCase() === "USD") return "USD";
  if (fromUrl?.toUpperCase() === "INR") return "INR";
  return window.localStorage.getItem(KEY) === "USD" ? "USD" : "INR";
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setCurrency(c: Currency) {
  window.localStorage.setItem(KEY, c);
  const url = new URL(window.location.href);
  url.searchParams.delete("cur");
  window.history.replaceState(null, "", url.toString());
  listeners.forEach((l) => l());
}

export function useCurrency(): Currency {
  return useSyncExternalStore(subscribe, read, () => "INR");
}

/** A price in the visitor's chosen display currency. */
export function Price({ paise }: { paise: number }) {
  const cur = useCurrency();
  return <>{cur === "USD" ? formatUsd(paise) : formatPaise(paise)}</>;
}

/** INR | USD switch. */
export function CurrencyToggle({ className = "" }: { className?: string }) {
  const cur = useCurrency();
  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <div role="group" aria-label="Display currency" className="inline-flex rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-white p-1 shadow-xs">
        {(["INR", "USD"] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={cur === c}
            onClick={() => setCurrency(c)}
            className={`min-w-[72px] px-4 py-1.5 rounded-full text-xs font-bold tracking-wider transition-colors ${
              cur === c ? "bg-[var(--lit-navy,#0B2545)] text-white" : "text-slate-600 hover:text-[#1565C0]"
            }`}
          >
            {c === "INR" ? "₹ INR" : "$ USD"}
          </button>
        ))}
      </div>
      {cur === "USD" ? <p className="text-[11px] text-slate-500 text-center max-w-md">{USD_NOTE}</p> : null}
    </div>
  );
}

"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Small parts that the project pages share. */
export const FIELD = "min-h-11 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] px-3 py-2 text-sm font-normal text-[var(--lit-navy,#0B2545)] outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15";
export const MUTED = "text-[var(--lit-text-muted,#52677C)]";

export const Field = ({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) => (
  <label className={`block min-w-0 text-xs font-semibold ${MUTED} ${className}`}><span className="mb-1.5 block">{label}</span>{children}</label>
);

/** Everything that goes to a client needs two presses. The second press counts for six seconds. */
export function useTwoPresses() {
  const [sure, setSure] = useState<string | null>(null);
  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setSure(null), 6000);
    return () => clearTimeout(t);
  }, [sure]);
  /** True: this was the second press. */
  const press = (key: string): boolean => { const second = sure === key; setSure(second ? null : key); return second; };
  return { sure, press, reset: () => setSure(null) };
}

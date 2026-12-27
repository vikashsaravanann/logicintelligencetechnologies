"use client";

import { useState } from "react";
import { Check, Loader2, Play, Wrench } from "lucide-react";
import { AdminCard, adminButton } from "../components/ui";
import type { OrderStore } from "./orders";

/** The founder tries the whole way himself: from the page on WhatsApp to the invoice, for ₹1. Every step gets a green tick by itself. */
export function TestRun({ store, say }: { store: OrderStore; say: (t: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const run = store.orders.find((o) => o.title === "Test run");
  const start = async () => {
    setBusy(true);
    const res = await fetch("/api/admin/leads-sheet/test-run", { method: "POST" }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { ok: boolean; way?: string; url?: string; error?: string } | null;
    setBusy(false);
    setLink(json?.url ?? null);
    say(json?.ok ? (json.way === "link" ? "The page is ready. Open it with the link below." : `The page went out by ${json.way}.`) : json?.error ?? "There is no connection at the moment.");
  };
  const steps: Array<[string, boolean]> = run ? [["The page is with you", !!run.sent_at], ["You opened it", !!run.opened_at], ["You pressed “Yes, please start”", !!run.accepted_at], ["You pressed “You can start, you are invited”", !!run.access_at], ["The repair is marked as finished", !!run.repaired_at], ["You paid ₹1. Look into your mailbox: invoice and receipt", !!run.paid_at]] : [];
  return (
    <AdminCard title="Test run with your own number">
      <p className="mx-auto max-w-2xl text-center text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">Play the customer once: you get the page on WhatsApp, press yes, let us in, and pay ₹1. If all steps are green, everything works.</p>
      {steps.length ? (
        <ol className="mt-4 grid auto-rows-fr grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {steps.map(([text, done], i) => <li key={text} className={`flex min-h-[104px] flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-3 text-center text-xs font-semibold ${done ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-[var(--lit-border-light,#DFE7EF)] text-[var(--lit-text-muted,#52677C)]"}`}><span className={`flex h-7 w-7 items-center justify-center rounded-full ${done ? "bg-emerald-600 text-white" : "border border-[var(--lit-border-light,#DFE7EF)]"}`}>{done ? <Check className="h-4 w-4" aria-hidden /> : i + 1}</span>{text}</li>)}
        </ol>
      ) : null}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => void start()} disabled={busy} className={adminButton("primary")}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}{run ? "Start again" : "Start the test run"}</button>
        {run?.status === "accepted" ? <button type="button" onClick={() => void store.act({ do: "repaired", id: run.id }).then((r) => say(r.ok ? "You got the page with the payment." : r.error ?? "This did not work."))} className={adminButton("success")}><Wrench className="h-4 w-4" aria-hidden />We repaired it</button> : null}
        {link || run ? <a href={link ?? `/order/${run!.token}`} target="_blank" rel="noopener noreferrer" className={adminButton("secondary")}>Open the page</a> : null}
      </div>
    </AdminCard>
  );
}

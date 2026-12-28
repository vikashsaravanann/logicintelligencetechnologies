"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminEmpty, AdminPill, AdminTable, adminButton } from "@/components/portal/ui";
import { BIN_KINDS, type BinKind } from "@/lib/admin/bin-rules";
import { BinDialog, askBin } from "../components/DeleteButton";

export interface BinRow { id: string; kind: BinKind; ref: string; title: string; by: string; when: string; days: number }

function Actions({ row }: { row: BinRow }) {
  const router = useRouter(), dialog = useRef<HTMLDialogElement>(null), stay = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState<"restore" | "forever" | null>(null);
  const go = async (what: "restore" | "forever") => {
    setBusy(what);
    const r = await askBin({ do: what, kind: row.kind, id: row.id });
    setBusy(null);
    dialog.current?.close();
    if (!r.ok) return void toast.error(r.error ?? "This did not work.", { duration: 10_000 });
    toast.success(what === "restore" ? `${row.title} is back.` : `${row.title} is gone for ever.`);
    router.refresh();
  };
  return (
    <>
      <button type="button" disabled={!!busy} onClick={() => void go("restore")} aria-label={`Restore: ${row.title}`} className={adminButton("secondary", "sm", "min-w-[140px] flex-1 max-md:min-h-[44px] md:flex-none")}>
        {busy === "restore" ? <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw aria-hidden className="h-3.5 w-3.5 shrink-0" />}Restore
      </button>
      <button type="button" disabled={!!busy} onClick={() => { dialog.current?.showModal(); stay.current?.focus(); }} aria-label={`Delete for ever: ${row.title}`} className={adminButton("danger", "sm", "min-w-[140px] flex-1 max-md:min-h-[44px] md:flex-none")}>
        <Trash2 aria-hidden className="h-3.5 w-3.5 shrink-0" />Delete for ever
      </button>
      <BinDialog dialog={dialog} busy={!!busy} onClose={() => undefined} title={`Delete for ever: ${row.title}?`}>
        <p className="mt-2 text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">It leaves the bin now with everything that belongs to it. Nobody can bring it back.</p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button ref={stay} type="button" disabled={!!busy} onClick={() => dialog.current?.close()} className={adminButton("secondary", "md", "min-h-[44px] w-full")}>Keep it</button>
          <button type="button" disabled={!!busy} onClick={() => void go("forever")} className={adminButton("danger", "md", "min-h-[44px] w-full")}>{busy === "forever" ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}Delete for ever</button>
        </div>
      </BinDialog>
    </>
  );
}

export function BinTable({ rows }: { rows: BinRow[] }) {
  return (
    <AdminTable
      rows={rows}
      rowKey={(r) => r.id}
      empty={<AdminEmpty title="The bin is empty" body="What you delete in Admin lies here for 30 days." />}
      columns={[
        { label: "What", cell: (r) => <div className="min-w-0"><p className="break-words font-semibold text-[var(--lit-navy,#0B2545)]">{r.title}</p><p className="mt-0.5 break-words text-xs text-[var(--lit-text-muted,#52677C)]">{BIN_KINDS[r.kind]} · {r.ref}</p></div> },
        { label: "Deleted by", cell: (r) => <span className="break-all text-xs text-[var(--lit-text-muted,#52677C)]">{r.by}</span> },
        { label: "When", cell: (r) => <span className="text-xs text-[var(--lit-text-muted,#52677C)]">{r.when}</span> },
        { label: "Days left", cell: (r) => <AdminPill tone={r.days <= 3 ? "red" : "neutral"}>{r.days === 1 ? "1 day" : `${r.days} days`}</AdminPill> },
        { label: "Actions", align: "right", cell: (r) => <Actions row={r} /> },
      ]}
    />
  );
}

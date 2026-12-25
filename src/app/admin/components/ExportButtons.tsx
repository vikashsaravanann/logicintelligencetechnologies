"use client";

import { useRef, useState } from "react";
import { FileSpreadsheet, FileText, Loader2, Lock } from "lucide-react";
import { adminButton } from "@/components/portal/ui";
import type { ExportKind } from "@/lib/admin/exports/types";

/** Two download buttons. A refusal or a failure is shown in a small window, never as a broken file. */
export function ExportButtons({ kind }: { kind: ExportKind }) {
  const [busy, setBusy] = useState<"pdf" | "csv" | null>(null);
  const [message, setMessage] = useState<{ title: string; text: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const tell = (title: string, text: string) => {
    setMessage({ title, text });
    dialog.current?.showModal();
  };

  async function download(format: "pdf" | "csv") {
    if (busy) return;
    setBusy(format);
    try {
      const res = await fetch(`/api/admin/export/${kind}?format=${format}`);
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string; reserved?: boolean };
        return tell(data.reserved ? "Reserved for the founder" : "Download failed", data.error ?? "Please try again.");
      }
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = /filename="([^"]+)"/.exec(res.headers.get("content-disposition") ?? "")?.[1] ?? `${kind}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      tell("Download failed", "There is no connection. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {(["pdf", "csv"] as const).map((format) => {
        const Icon = busy === format ? Loader2 : format === "pdf" ? FileText : FileSpreadsheet;
        return (
          <button key={format} type="button" onClick={() => download(format)} disabled={busy !== null} aria-busy={busy === format} className={adminButton("secondary")}>
            <Icon aria-hidden className={`h-4 w-4 shrink-0 ${busy === format ? "animate-spin" : ""}`} />
            {format.toUpperCase()}
          </button>
        );
      })}
      <dialog ref={dialog} aria-labelledby={`export-${kind}-title`} className="m-auto w-[min(92vw,24rem)] rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 text-center shadow-xl backdrop:bg-slate-900/40">
        <Lock aria-hidden className="mx-auto h-6 w-6 text-[#1565C0]" />
        <h2 id={`export-${kind}-title`} className="mt-3 text-base font-bold text-[var(--lit-navy,#0B2545)]">{message?.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">{message?.text}</p>
        <button type="button" onClick={() => dialog.current?.close()} className={adminButton("primary", "md", "mt-5 w-full")}>OK</button>
      </dialog>
    </>
  );
}

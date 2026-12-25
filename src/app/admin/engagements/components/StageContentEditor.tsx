"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { adminButton } from "@/components/portal/ui";
import type { ClientEngagement, EngagementStage } from "@/lib/engagements/types";
import {
  draftForStage, PUBLISHED_STATUSES, readPublished, releasedProposal,
  type PublishedStage, type PublishedStageInput, type PublishedStageKey,
} from "@/lib/engagements/project-record";

const HELP: Record<PublishedStageKey, { title: string; text: string; link: string }> = {
  "technical-spec": { title: "Technical plan for the client", text: "Write what will be built and which decisions are agreed. The client approves exactly this text.", link: "Link to the full plan (optional)" },
  development: { title: "Progress for the client", text: "One line per milestone. Update the status when it changes.", link: "Link to the preview (optional)" },
  "delivery-acceptance": { title: "Delivery report for the client", text: "One line per deliverable or check. Write only results you have really seen.", link: "Link to the delivered product (optional)" },
  handover: { title: "Handover list for the client", text: "One line for everything that passes to the client, such as the code, accounts and guides.", link: "Link to the documents (optional)" },
};
const input = "mt-1 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1565C0]";

export function StageContentEditor({ engagement, stage, stageKey, onSaved }: { engagement: ClientEngagement; stage: EngagementStage; stageKey: PublishedStageKey; onSaved: (published: PublishedStage) => void }) {
  const saved = readPublished(stage.snapshot);
  const [form, setForm] = useState<PublishedStageInput>(() => saved ?? draftForStage(stageKey, releasedProposal(engagement)));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const help = HELP[stageKey];
  const statuses = PUBLISHED_STATUSES[stageKey];
  const row = (i: number, change: Partial<PublishedStageInput["rows"][number]>) => setForm((f) => ({ ...f, rows: f.rows.map((r, n) => (n === i ? { ...r, ...change } : r)) }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/engagements/stage-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ engagementRef: engagement.engagement_ref, stageKey, content: { summary: form.summary, link: form.link, rows: form.rows } }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "The entries could not be saved. Please try again.");
      setMessage({ ok: true, text: "Published. The client sees it in the portal now." });
      onSaved(data.published);
    } catch (err) {
      setMessage({ ok: false, text: err instanceof TypeError ? "No connection. Nothing was saved." : (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 sm:p-5">
      <div>
        <h5 className="text-sm font-bold text-[var(--lit-navy,#0B2545)]">{help.title}</h5>
        <p className="mt-1 text-xs text-slate-600">{help.text} {saved ? "" : "Nothing is published yet."}</p>
      </div>
      <label className="block text-xs font-semibold text-slate-700">Summary<textarea required rows={3} maxLength={3000} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className={input} /></label>
      <label className="block text-xs font-semibold text-slate-700">{help.link}<input type="url" placeholder="https://" value={form.link} onChange={(e) => setForm({ ...form, link: e.target.value })} className={input} /></label>
      <ul className="space-y-3">
        {form.rows.map((r, i) => (
          <li key={i} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
              <label className="block text-xs font-semibold text-slate-700">Title<input required maxLength={200} value={r.title} onChange={(e) => row(i, { title: e.target.value })} className={input} /></label>
              <label className="block text-xs font-semibold text-slate-700">Status<select value={r.status} onChange={(e) => row(i, { status: e.target.value })} className={input}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></label>
              <button type="button" aria-label={`Remove line ${i + 1}`} onClick={() => setForm((f) => ({ ...f, rows: f.rows.filter((_, n) => n !== i) }))} className={adminButton("secondary", "sm")}><Trash2 className="h-4 w-4" aria-hidden /></button>
            </div>
            <label className="block text-xs font-semibold text-slate-700">Details<textarea rows={2} maxLength={1500} value={r.details} onChange={(e) => row(i, { details: e.target.value })} className={input} /></label>
            <label className="block text-xs font-semibold text-slate-700">Proof or link (optional)<input maxLength={300} value={r.reference} onChange={(e) => row(i, { reference: e.target.value })} className={input} /></label>
          </li>
        ))}
      </ul>
      {message && <p role={message.ok ? "status" : "alert"} className={`rounded-xl border p-3 text-sm ${message.ok ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"}`}>{message.text}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setForm((f) => ({ ...f, rows: [...f.rows, { title: "", details: "", status: statuses[0], reference: "" }] }))} className={adminButton("secondary", "sm")}><Plus className="h-4 w-4" aria-hidden /><span>Add a line</span></button>
        <button type="submit" disabled={busy || form.rows.length === 0} aria-busy={busy} className={adminButton("primary", "sm")}>{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}<span>{busy ? "Saving…" : "Publish to the client"}</span></button>
      </div>
    </form>
  );
}

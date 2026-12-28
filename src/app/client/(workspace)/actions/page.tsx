"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { AdminEmpty, AdminPageHeader, AdminPill, adminButton, tabButtonClass } from "@/components/portal/ui";
import { formatIST } from "@/lib/format/datetime";

interface ActionItem {
  id: string;
  engagementRef: string;
  title: string;
  description?: string | null;
  priority: "low" | "medium" | "high" | "critical";
  status: "pending" | "in_review" | "completed" | "cancelled";
  dueAt?: string | null;
  assignedTo: "client" | "lit_team";
  actionUrl?: string | null;
}
type Tab = "client" | "lit" | "completed";
const EMPTY: Record<Tab, [string, string]> = {
  client: ["Nothing to do for you", "When we need an answer or a signature, it appears here."],
  lit: ["Nothing is open with us", "Tasks that we work on appear here."],
  completed: ["No finished tasks yet", "Finished tasks appear here."],
};

export default function ClientActionsPage() {
  const [items, setItems] = useState<ActionItem[]>([]);
  const [tab, setTab] = useState<Tab>("client");
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/client/actions");
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error("not loaded");
      setItems(data.actionItems || []);
      setProblem(null);
    } catch {
      setProblem("Your tasks could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, []);

  const finish = async (id: string) => {
    if (saving) return;
    setSaving(id);
    try {
      const res = await fetch("/api/client/actions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actionId: id, status: "completed" }) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error("not saved");
      setProblem(null);
      setItems((all) => all.map((i) => (i.id === id ? { ...i, status: "completed" } : i)));
    } catch {
      setProblem("This task could not be saved as done. Please try again.");
    } finally {
      setSaving(null);
    }
  };

  const open = items.filter((i) => i.status !== "completed" && i.status !== "cancelled");
  const lists: Record<Tab, ActionItem[]> = { client: open.filter((i) => i.assignedTo === "client"), lit: open.filter((i) => i.assignedTo === "lit_team"), completed: items.filter((i) => i.status === "completed") };
  const tabs: Array<[Tab, string]> = [["client", "For you"], ["lit", "With us"], ["completed", "Done"]];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader title="Tasks" description="What we need from you, what we are working on, and what is done." actions={<Link href="/client/projects" className={adminButton("secondary")}>My projects</Link>} />
      <div role="group" aria-label="Show" className="grid grid-cols-3 gap-2 sm:flex">
        {tabs.map(([key, label]) => <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`${tabButtonClass(tab === key)} !h-11 sm:px-5`}>{label} ({lists[key].length})</button>)}
      </div>
      {problem ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><span>{problem}</span><button type="button" onClick={() => void load()} className={adminButton("secondary", "sm")}>Try again</button></div> : null}
      {loading ? <p role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--lit-text-muted,#52677C)]"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading your tasks</p> : problem && !items.length ? null : !lists[tab].length ? <AdminEmpty title={EMPTY[tab][0]} body={EMPTY[tab][1]} /> : (
        <ul className="space-y-4">
          {lists[tab].map((i) => (
            <li key={i.id} className="flex flex-col gap-4 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)]">{i.title}</h2>
                {i.description ? <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--lit-text-muted,#52677C)]">{i.description}</p> : null}
                <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--lit-text-muted,#52677C)]">{tab !== "completed" && (i.priority === "critical" || i.priority === "high") ? <AdminPill tone="amber">Important</AdminPill> : null}{i.engagementRef}{i.dueAt ? `, until ${formatIST(i.dueAt, "date")}` : ""}</p>
              </div>
              {tab === "completed" ? <AdminPill tone="green">Done</AdminPill> : tab === "client" ? (
                <div className="grid shrink-0 gap-2 sm:flex">
                  <button type="button" onClick={() => void finish(i.id)} disabled={saving === i.id} className={adminButton("secondary", "md", "min-h-11")}>{saving === i.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}Mark as done</button>
                  {i.actionUrl ? <Link href={i.actionUrl} className={adminButton("primary", "md", "min-h-11")}>Open<ArrowRight className="h-4 w-4" aria-hidden /></Link> : null}
                </div>
              ) : <AdminPill tone="blue">We are working on it</AdminPill>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

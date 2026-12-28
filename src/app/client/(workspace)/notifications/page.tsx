"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCheck, Loader2 } from "lucide-react";
import { AdminCard, AdminEmpty, AdminPageHeader, adminButton, tabButtonClass } from "@/components/portal/ui";
import { formatIST } from "@/lib/format/datetime";

interface NotificationItem {
  id: string;
  engagementRef?: string | null;
  title: string;
  message: string;
  category: "action_required" | "milestone" | "document" | "payment" | "system" | "message";
  actionUrl?: string | null;
  actionLabel?: string | null;
  readAt?: string | null;
  createdAt: string;
  formattedDate: string;
}
const PREFERENCES = [
  ["emailCriticalAlerts", "It is your turn", "When we need an answer, a signature or a payment."],
  ["emailStageMilestones", "Your project moves on", "When a step is finished and the next one opens."],
  ["emailMessages", "Messages", "When we answer you."],
] as const;
type Preferences = Record<(typeof PREFERENCES)[number][0], boolean>;
const FILTERS = [["all", "All"], ["unread", "Unread"], ["action_required", "Your turn"], ["milestone", "Project"], ["payment", "Payments"], ["document", "Documents"]] as const;
const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => r.ok && (await r.json()).success === true).catch(() => false);

export default function ClientNotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const ref = new URLSearchParams(window.location.search).get("ref");
      const res = await fetch(ref ? `/api/client/notifications?ref=${encodeURIComponent(ref)}` : "/api/client/notifications");
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error("not loaded");
      setItems(data.notifications || []);
      setProblem(null);
    } catch {
      setProblem("Your notifications could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, []);

  /** Shown at once; when the server says no, the old state comes back. */
  const markRead = async (id?: string) => {
    const before = items, now = new Date().toISOString();
    setItems(items.map((n) => (!id || n.id === id ? { ...n, readAt: n.readAt || now } : n)));
    if (await post("/api/client/notifications", id ? { action: "mark_read", notificationId: id } : { action: "mark_all_read" })) return;
    setItems(before);
    setProblem("This could not be saved. Please try again.");
  };

  const unread = items.filter((n) => !n.readAt).length;
  const shown = items.filter((n) => filter === "all" || (filter === "unread" ? !n.readAt : n.category === filter));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader title="Notifications" description="News about your project, your invoices and your requests. The newest is on top." actions={unread ? <button type="button" onClick={() => void markRead()} className={adminButton("secondary")}><CheckCheck className="h-4 w-4" aria-hidden />Mark all as read ({unread})</button> : null} />
      <div role="group" aria-label="Show" className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 sm:flex sm:flex-wrap">
        {FILTERS.map(([key, label]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`${tabButtonClass(filter === key)} !h-11 sm:px-5`}>{label}</button>)}
      </div>
      {problem ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><span>{problem}</span><button type="button" onClick={() => void load()} className={adminButton("secondary", "sm")}>Try again</button></div> : null}
      {loading ? <p role="status" className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--lit-text-muted,#52677C)]"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading your notifications</p> : problem && !items.length ? null : !shown.length ? <AdminEmpty title="Nothing new here" body="Steps of your project, invoices and answers appear here." /> : (
        <ul className="space-y-4">
          {shown.map((n) => (
            <li key={n.id} className={`flex flex-col gap-4 rounded-2xl border bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${n.readAt ? "border-[var(--lit-border-light,#DFE7EF)]" : "border-[#1565C0]/50"}`}>
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <h2 className="text-base font-bold text-[var(--lit-navy,#0B2545)]">{n.readAt ? null : <><span aria-hidden className="mr-2 inline-block h-2 w-2 rounded-full bg-[#1565C0] align-middle" /><span className="sr-only">Unread: </span></>}{n.title}</h2>
                <p className="mt-1 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-[var(--lit-ink,#121826)]">{n.message}</p>
                <p className="mt-2 text-xs text-[var(--lit-text-muted,#52677C)]">{[n.formattedDate || formatIST(n.createdAt, "date"), n.engagementRef].filter(Boolean).join(", ")}</p>
              </div>
              <div className="grid shrink-0 gap-2 sm:flex">
                {n.readAt ? null : <button type="button" onClick={() => void markRead(n.id)} className={adminButton("secondary", "md", "min-h-11")}><Check className="h-4 w-4" aria-hidden />Read</button>}
                {n.actionUrl ? <Link href={n.actionUrl} onClick={() => { if (!n.readAt) void markRead(n.id); }} className={adminButton("primary", "md", "min-h-11")}>{n.actionLabel || "Open"}<ArrowRight className="h-4 w-4" aria-hidden /></Link> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
      <EmailChoice />
    </div>
  );
}

/** Which news he also wants by email. */
function EmailChoice() {
  const [value, setValue] = useState<Preferences | null>(null);
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let gone = false;
    void fetch("/api/client/notification-preferences").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((data) => {
      if (gone) return;
      if (data?.success && data.preferences) setValue(Object.fromEntries(PREFERENCES.map(([k]) => [k, Boolean(data.preferences[k])])) as Preferences);
      else setSaid({ ok: false, text: "Your email settings could not be loaded. Please open this page again in a moment." });
    });
    return () => { gone = true; };
  }, []);
  const save = async () => {
    setSaving(true); setSaid(null);
    const ok = await post("/api/client/notification-preferences", value);
    setSaid(ok ? { ok, text: "Saved." } : { ok, text: "This could not be saved. Please try again." });
    setSaving(false);
  };
  return (
    <AdminCard className="!px-0" title="What we also send you by email">
      {value ? (
        <>
          <ul className="grid auto-rows-fr gap-3 lg:grid-cols-3">
            {PREFERENCES.map(([key, title, text]) => <li key={key}><label className="flex h-full cursor-pointer items-center gap-3 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-4 py-3"><input type="checkbox" checked={value[key]} onChange={(e) => { setValue({ ...value, [key]: e.target.checked }); setSaid(null); }} className="h-5 w-5 shrink-0 accent-[#1565C0]" /><span><span className="block text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{title}</span><span className="block text-xs leading-relaxed text-[var(--lit-text-muted,#52677C)]">{text}</span></span></label></li>)}
          </ul>
          <p className="mt-3 text-xs text-[var(--lit-text-muted,#52677C)]">Agreements, invoices and receipts always come by email.</p>
          <button type="button" onClick={() => void save()} disabled={saving} className={adminButton("primary", "md", "mt-4 min-h-11 w-full sm:w-auto")}>{saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}Save</button>
        </>
      ) : said ? null : <p role="status" className="text-sm text-[var(--lit-text-muted,#52677C)]">Loading your settings</p>}
      {said ? <p role={said.ok ? "status" : "alert"} className={`mt-3 text-sm ${said.ok ? "text-emerald-700" : "text-red-700"}`}>{said.text}</p> : null}
    </AdminCard>
  );
}

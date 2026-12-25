import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import type { Metadata } from "next";
import Link from "next/link";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { formatIST } from "@/lib/format/datetime";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminEmpty, AdminPageHeader, AdminPill, adminButton } from "../components/ui";
import { adminReplyToThread } from "./actions";

export const metadata: Metadata = {
  title: "Client Messages | Admin | Logic Intelligence Technologies",
  description: "Every client conversation and the staff member assigned to it.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ thread?: string }>;
}

/**
 * Super Admin view of every client conversation. Clients write from their
 * portal; the message is routed to the staff assigned to that client's
 * engagement (and only them). This page shows all threads and who owns each.
 */
export default async function AdminMessagesPage({ searchParams }: Props) {
  await requireCapabilityPage("support.read", "/admin/messages");
  const { thread: selectedId } = await searchParams;

  const threads = await must(supabaseAdmin
    .from("conversation_threads")
    .select("thread_id, client_email, engagement_ref, updated_at, created_at")
    .order("updated_at", { ascending: false })
    .limit(100));
  const list = threads ?? [];
  const emails = Array.from(new Set(list.map((t) => (t.client_email || "").toLowerCase()).filter(Boolean)));

  // Who owns each client: engagements for the email → active staff assignments → workspace names.
  const ownersByEmail = new Map<string, string[]>();
  const companyByEmail = new Map<string, string>();
  if (emails.length) {
    const engs = await must(supabaseAdmin
      .from("client_engagements")
      .select("id, contact_email, company_name")
      .in("contact_email", emails));
    const engEmail = new Map<string, string>();
    for (const e of engs ?? []) {
      const em = String(e.contact_email || "").toLowerCase();
      engEmail.set(e.id, em);
      if (e.company_name && !companyByEmail.has(em)) companyByEmail.set(em, e.company_name);
    }
    const engIds = Array.from(engEmail.keys());
    if (engIds.length) {
      const assigns = await must(supabaseAdmin
        .from("staff_client_assignments")
        .select("engagement_id, staff_user_id, expires_at")
        .in("engagement_id", engIds)
        .eq("status", "active"));
      const live = (assigns ?? []).filter((a) => !a.expires_at || new Date(a.expires_at).getTime() > Date.now());
      const staffIds = Array.from(new Set(live.map((a) => a.staff_user_id)));
      const nameById = new Map<string, string>();
      if (staffIds.length) {
        const ws = await must(supabaseAdmin.from("staff_workspaces").select("owner_user_id, name").in("owner_user_id", staffIds));
        for (const w of ws ?? []) nameById.set(w.owner_user_id, w.name);
      }
      for (const a of live) {
        const em = engEmail.get(a.engagement_id);
        if (!em) continue;
        const arr = ownersByEmail.get(em) ?? [];
        const n = nameById.get(a.staff_user_id) ?? "Staff member";
        if (!arr.includes(n)) arr.push(n);
        ownersByEmail.set(em, arr);
      }
    }
  }

  const selected = list.find((t) => t.thread_id === selectedId) ?? null;
  const { data: messages } = selected
    ? await supabaseAdmin
        .from("conversation_messages")
        .select("message_id, sender_type, sender_name, role, content, created_at")
        .eq("thread_id", selected.thread_id)
        .order("created_at", { ascending: true })
        .limit(300)
    : { data: [] as never[] };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Dashboard" />}
        title="Client Messages"
        description="Clients write from their portal. Each message goes to the staff assigned to that client, and every conversation is visible here."
      />

      {list.length === 0 ? (
        <AdminEmpty title="No client conversations yet" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
          <ul
            className={`max-h-[70vh] divide-y divide-[var(--lit-border-light,#DFE7EF)] overflow-y-auto rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white ${
              selected ? "hidden lg:block" : ""
            }`}
          >
            {list.map((t) => {
              const em = (t.client_email || "").toLowerCase();
              const owners = ownersByEmail.get(em) ?? [];
              const on = t.thread_id === selected?.thread_id;
              return (
                <li key={t.thread_id}>
                  <Link
                    href={`/admin/messages?thread=${encodeURIComponent(t.thread_id)}`}
                    aria-current={on ? "page" : undefined}
                    className={`block px-4 py-3 ${on ? "bg-[#EFF6FF]" : "hover:bg-slate-50"}`}
                  >
                    <p className="break-words text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{companyByEmail.get(em) || em}</p>
                    <p className="break-words text-xs text-slate-500">{em}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      {owners.length ? (
                        <span className="break-words text-[11px] text-slate-600">To: {owners.join(", ")}</span>
                      ) : (
                        <AdminPill tone="amber">No staff assigned</AdminPill>
                      )}
                      <span className="shrink-0 text-[11px] text-slate-400">{formatIST(t.updated_at || t.created_at, "date")}</span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {selected ? (
            <section className="flex min-h-[60vh] flex-col rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
              <header className="flex items-center justify-between gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-3">
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold text-[var(--lit-navy,#0B2545)]">
                    {companyByEmail.get((selected.client_email || "").toLowerCase()) || selected.client_email}
                  </p>
                  <p className="break-words text-xs text-slate-500">
                    {(ownersByEmail.get((selected.client_email || "").toLowerCase()) ?? []).join(", ") || "No staff assigned. Assign one from Staff Workspaces."}
                  </p>
                </div>
                <Link href="/admin/messages" className={adminButton("secondary", "sm", "lg:hidden")}>
                  All threads
                </Link>
              </header>
              <ol className="flex-1 space-y-3 overflow-y-auto p-4" aria-label="Messages">
                {(messages ?? []).length === 0 ? (
                  <li className="text-sm text-slate-500">No messages in this conversation yet.</li>
                ) : (
                  (messages ?? []).map((m) => {
                    const fromClient = m.sender_type === "client";
                    return (
                      <li key={m.message_id} className={`flex ${fromClient ? "justify-start" : "justify-end"}`}>
                        <div
                          className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                            fromClient ? "bg-slate-100 text-slate-800" : "bg-[var(--lit-navy,#0B2545)] text-white"
                          }`}
                        >
                          <p className={`text-[11px] font-semibold ${fromClient ? "text-slate-500" : "text-white/70"}`}>
                            {m.sender_name || (fromClient ? "Client" : "LIT team")} · {formatIST(m.created_at)}
                          </p>
                          <p className="mt-1 whitespace-pre-wrap break-words">{m.content}</p>
                        </div>
                      </li>
                    );
                  })
                )}
              </ol>
              <form action={adminReplyToThread} className="flex flex-col gap-2 border-t border-[var(--lit-border-light,#DFE7EF)] p-3 sm:flex-row sm:items-end">
                <input type="hidden" name="threadId" value={selected.thread_id} />
                <label className="flex-1">
                  <span className="sr-only">Reply</span>
                  <textarea
                    name="content"
                    required
                    maxLength={4000}
                    rows={2}
                    placeholder="Reply to the client…"
                    className="w-full resize-y rounded-xl border border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 text-sm focus:border-[#1565C0] focus:outline-none focus:ring-2 focus:ring-[#1565C0]/15"
                  />
                </label>
                <button type="submit" className={adminButton("primary")}><FormPendingSpinner />
                  Send reply
                </button>
              </form>
            </section>
          ) : (
            <div className="hidden items-center justify-center rounded-2xl border border-dashed border-[var(--lit-border-light,#DFE7EF)] p-10 text-sm text-slate-500 lg:flex">
              Pick a conversation to read it.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

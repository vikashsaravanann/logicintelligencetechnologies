import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import { ExportButtons } from "@/app/admin/components/ExportButtons";
import { realEmail } from "@/lib/omnichannel/contact-email";
import type { Metadata } from "next";
import Link from "next/link";
import { Search, Mail, Phone, Building2, ArrowUpRight } from "lucide-react";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isSupabaseLive } from "@/lib/email/config";
import { formatIST } from "@/lib/format/datetime";
import { AdminBackLink } from "../components/AdminBackLink";
import { ChooseBox, ChooseRows, ChosenBar, DeleteButton, type BinThing } from "../components/DeleteButton";
import type { BinKind, KeepReason } from "@/lib/admin/bin-rules";
import {
  AdminEmpty,
  AdminPageHeader,
  AdminPill,
  AdminStat,
  AdminTabs,
  adminButton,
  statusTone,
} from "../components/ui";

export const metadata: Metadata = {
  title: "All Form Submissions | Admin | Logic Intelligence Technologies",
  description: "One inbox for every form on the website: enquiries, chatbot leads, consultations, checklists, careers, support and newsletter.",
  robots: { index: false, follow: false },
};

export const revalidate = 0;

type Kind = "paid_enquiry" | "general" | "enquiry" | "consultation" | "checklist" | "career" | "support" | "newsletter" | "product";

interface Submission {
  key: string;
  kind: Kind;
  source: string;
  reference: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  summary: string;
  status: string;
  at: string;
  href: string | null;
  /** Paid: it can only be cancelled. */
  keep?: KeepReason | null;
}

const TABS: { id: "all" | Kind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "paid_enquiry", label: "Paid project enquiries" },
  { id: "general", label: "General" },
  { id: "enquiry", label: "Enquiries" },
  { id: "consultation", label: "Consultations" },
  { id: "checklist", label: "Checklists" },
  { id: "career", label: "Careers" },
  { id: "support", label: "Support" },
  { id: "product", label: "Product sites" },
  { id: "newsletter", label: "Newsletter" },
];

const LIMIT = 150;
const DELETABLE: Record<string, BinKind> = { lead: "enquiry", ai: "chat_enquiry", checklist: "checklist_form", booking: "booking" };
/** "lead-1234…" → what goes into the bin, or null for entries that are not deleted here (tickets, newsletter, product sites). */
const deletable = (i: Submission): BinThing | null => {
  const start = i.key.slice(0, i.key.indexOf("-")), kind = DELETABLE[start];
  return kind ? { kind, id: i.key.slice(start.length + 1), name: i.name === "—" ? i.reference : i.name } : null;
};
const shortId = (id: unknown) => String(id).slice(0, 8).toUpperCase();

/** Each source is read on its own so one failing table never blanks the whole inbox. */
async function loadSubmissions(): Promise<{ items: Submission[]; failed: string[] }> {
  const items: Submission[] = [];
  const failed: string[] = [];
  if (!isSupabaseLive()) return { items, failed };

  const read = async (table: string, order = "created_at") => {
    const { data, error } = await supabaseAdmin.from(table).select("*").order(order, { ascending: false }).limit(LIMIT);
    if (error) {
      failed.push(table);
      return [] as Record<string, any>[];
    }
    return (data || []) as Record<string, any>[];
  };

  const [leads, aiLeads, bookings, checklists, tickets, subs, events] = await Promise.all([
    read("contact_leads"),
    read("ai_captured_leads"),
    read("bookings"),
    read("checklist_leads"),
    read("support_tickets"),
    read("newsletter_subscribers"),
    read("intake_events", "submitted_at"),
  ]);

  for (const l of leads) {
    const career = l.source === "careers";
    // Paid enquiries only appear once Cashfree has confirmed the ₹199 payment.
    if (l.enquiry_type === "paid_project" && l.payment_status !== "paid") continue;
    const kind: Kind = career
      ? "career"
      : l.enquiry_type === "paid_project"
        ? "paid_enquiry"
        : l.enquiry_type === "general"
          ? "general"
          : "enquiry";
    items.push({
      key: `lead-${l.id}`,
      kind,
      source: career
        ? "Careers form"
        : kind === "paid_enquiry"
          ? "Paid project enquiry · ₹199 paid"
          : kind === "general"
            ? "General contact form · free"
            : `Website · ${l.source || "contact form"}`,
      reference: `${career ? "LIT-APP" : "LIT-LEAD"}-${shortId(l.id)}`,
      name: l.name || "—",
      email: realEmail(l.email) || "—",
      phone: l.phone || null,
      company: l.company || null,
      summary: l.project_type ? `${career ? "Role" : kind === "general" ? "Topic" : "Needs"}: ${l.project_type}` : l.message?.slice(0, 120) || "",
      status: String(l.pipeline_stage || "new").replace(/_/g, " "),
      at: l.created_at,
      href: `/admin/leads/${l.id}`,
      keep: l.payment_status === "paid" ? "paid" : null,
    });
  }

  for (const a of aiLeads) {
    items.push({
      key: `ai-${a.id}`,
      kind: "enquiry",
      source: `Chatbot · ${a.source || "LOGIC AI"}`,
      reference: `LIT-AI-${shortId(a.id)}`,
      name: a.name || "Chat visitor",
      email: a.email || "—",
      phone: a.phone || null,
      company: a.company || null,
      summary: a.interest ? `Interested in: ${a.interest}` : "Asked to be contacted from the chatbot",
      status: "new",
      at: a.created_at,
      href: null,
    });
  }

  for (const b of bookings) {
    items.push({
      key: `booking-${b.id}`,
      kind: "consultation",
      source: "Book Consultation — ₹49",
      reference: `LIT-BKG-${shortId(b.id)}`,
      name: b.name || "—",
      email: b.email || "—",
      phone: b.phone || null,
      company: b.company || null,
      summary: `${b.consultation_type || "Consultation"} · ${formatIST(b.slot_time)}`,
      status: b.status || "scheduled",
      at: b.created_at,
      href: `/admin/bookings/${b.id}`,
    });
  }

  for (const c of checklists) {
    const answers = Array.isArray(c.answers) ? c.answers.length : 0;
    items.push({
      key: `checklist-${c.id}`,
      kind: "checklist",
      source: answers > 0 ? "Discovery questionnaire" : "Project checklist",
      reference: `LIT-CHK-${shortId(c.id)}`,
      name: c.name || c.full_name || "—",
      email: c.email || "—",
      phone: c.phone || null,
      company: c.company || null,
      summary: answers > 0 ? `${answers} answers` : `Role: ${c.role || "not given"}`,
      status: c.status || "received",
      at: c.created_at,
      href: null,
    });
  }

  for (const t of tickets) {
    items.push({
      key: `ticket-${t.id}`,
      kind: "support",
      source: "Support form",
      reference: t.ticket_ref || `LIT-SUP-${shortId(t.id)}`,
      name: t.requester_name || t.name || "—",
      email: t.requester_email || t.email || "—",
      phone: t.phone || null,
      company: t.company || null,
      summary: `${t.subject || t.category || "Support request"} · ${t.priority || "normal"} priority`,
      status: t.status || "open",
      at: t.created_at,
      href: `/admin/support/${t.id}`,
    });
  }

  for (const s of subs) {
    items.push({
      key: `sub-${s.id}`,
      kind: "newsletter",
      source: `Newsletter · ${s.source || "footer"}`,
      reference: `LIT-NWS-${shortId(s.id)}`,
      name: s.name || s.email?.split("@")[0] || "Subscriber",
      email: s.email || "—",
      phone: null,
      company: null,
      summary: s.confirmed_at ? "Email confirmed" : "Waiting for email confirmation",
      status: s.confirmed_at ? "confirmed" : "pending",
      at: s.created_at,
      href: null,
    });
  }

  for (const e of events) {
    items.push({
      key: `event-${e.id}`,
      kind: "product",
      source: `${e.source_site || "Product site"} · ${e.form_id || "form"}`,
      reference: e.source_record_id || `EVT-${shortId(e.id)}`,
      name: e.customer_name || "—",
      email: e.customer_email || "—",
      phone: e.customer_phone || null,
      company: e.company_name || null,
      summary: e.record_type || "",
      status: e.notification_state || "received",
      at: e.submitted_at,
      href: null,
    });
  }

  items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  return { items, failed };
}

export default async function AdminIntakePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string }>;
}) {
  await requireCapabilityPage("leads.read", "/admin/intake");
  const deleteButton = (i: Submission) => {
    const target = deletable(i);
    return target && !(i.keep && i.status === "cancelled") ? <DeleteButton {...target} keep={i.keep} /> : null;
  };
  const params = await searchParams;
  const tab = (TABS.find((t) => t.id === params.tab)?.id ?? "all") as "all" | Kind;
  const q = (params.q || "").toLowerCase().trim();

  const { items, failed } = await loadSubmissions();
  const count = (k: Kind) => items.filter((i) => i.kind === k).length;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const thisWeek = items.filter((i) => new Date(i.at).getTime() >= weekAgo).length;
  const openEnquiries = items.filter((i) => ["enquiry", "paid_enquiry", "general"].includes(i.kind) && /new|open|pending/i.test(i.status)).length;

  const shown = items.filter((i) => {
    if (tab !== "all" && i.kind !== tab) return false;
    if (!q) return true;
    return [i.reference, i.name, i.email, i.company || "", i.summary].some((v) => v.toLowerCase().includes(q));
  });

  const choices = shown.filter((i) => !i.keep).map(deletable).filter((t): t is BinThing => !!t);
  const box = (i: Submission) => { const t = i.keep ? null : deletable(i); return t ? <ChooseBox things={[t]} label={`Choose ${i.name}, ${i.reference}`} /> : null; };
  const tabHref = (id: string) => `/admin/intake?tab=${id}${q ? `&q=${encodeURIComponent(q)}` : ""}`;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Dashboard" />}
        title="All Form Submissions"
        description="Every form on the website in one place, newest first. Open a row to reply, update its status or see the full details."
        actions={<ExportButtons kind="enquiries" />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <AdminStat label="Total (latest)" value={items.length} hint={`Up to ${LIMIT} per source`} />
        <AdminStat label="Last 7 days" value={thisWeek} />
        <AdminStat label="Open enquiries" value={openEnquiries} tone={openEnquiries > 0 ? "warn" : "default"} href={tabHref("paid_enquiry")} />
        <AdminStat label="Consultations" value={count("consultation")} href={tabHref("consultation")} />
      </div>

      {failed.length ? (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          Could not read: {failed.join(", ")}. The rest of the inbox is shown.
        </p>
      ) : null}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <AdminTabs
          active={tab}
          tabs={TABS.map((t) => ({
            id: t.id,
            label: t.label,
            href: tabHref(t.id),
            count: t.id === "all" ? items.length : count(t.id as Kind),
          }))}
        />
        <form action="/admin/intake" className="flex w-full gap-2 lg:w-auto">
          <input type="hidden" name="tab" value={tab} />
          <label className="relative flex-1 lg:w-72">
            <span className="sr-only">Search submissions</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="q"
              defaultValue={params.q || ""}
              placeholder="Name, email, company or reference"
              className="h-10 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white pl-9 pr-3 text-sm focus:border-[#1565C0] focus:outline-none focus:ring-2 focus:ring-[#1565C0]/15"
            />
          </label>
          <button type="submit" className={adminButton("primary")}><FormPendingSpinner />
            Search
          </button>
        </form>
      </div>

      {shown.length === 0 ? (
        <AdminEmpty
          title={q ? `Nothing matches “${params.q}”` : "No submissions here yet"}
          body={q ? "Try a different name, email or reference." : "New form submissions appear here the moment they arrive."}
        />
      ) : (
        <ChooseRows>
          <ChosenBar shown={choices} />
          {/* Phones: one card per submission */}
          <ul className="space-y-3 md:hidden">
            {shown.map((i) => (
              <li key={i.key} className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  {box(i)}
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-sm font-bold text-[var(--lit-navy,#0B2545)]">{i.name}</p>
                    <p className="break-words text-xs text-slate-500">{i.source}</p>
                  </div>
                  <AdminPill tone={statusTone(i.status)}>{i.status}</AdminPill>
                </div>
                {i.summary ? <p className="mt-2 text-xs text-slate-700">{i.summary}</p> : null}
                <p className="mt-2 break-all text-xs text-slate-600">{i.email}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">{formatIST(i.at)}</span>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    {i.href ? (
                      <Link href={i.href} className={adminButton("secondary", "sm")}>
                        Open
                      </Link>
                    ) : i.email !== "—" ? (
                      <a href={`mailto:${i.email}`} className={adminButton("secondary", "sm")}>
                        Email
                      </a>
                    ) : null}
                    {deleteButton(i)}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {/* Tablet and up: table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white md:block">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-slate-50 text-left text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="w-10 py-3 pl-4 font-semibold"><ChooseBox things={choices} label="Choose all entries that can be deleted" /></th>
                  <th scope="col" className="px-4 py-3 font-semibold">Who</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Source</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Details</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Received</th>
                  <th scope="col" className="px-4 py-3 text-right font-semibold">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
                {shown.map((i) => (
                  <tr key={i.key} className="align-top hover:bg-slate-50/60">
                    <td className="py-3 pl-4">{box(i)}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[var(--lit-navy,#0B2545)]">{i.name}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                        <Mail className="h-3 w-3 shrink-0" />
                        <span className="break-all">{i.email}</span>
                      </p>
                      {i.phone ? (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                          <Phone className="h-3 w-3 shrink-0" />
                          {i.phone}
                        </p>
                      ) : null}
                      {i.company ? (
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                          <Building2 className="h-3 w-3 shrink-0" />
                          {i.company}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-slate-700">{i.source}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">{i.reference}</p>
                    </td>
                    <td className="max-w-[280px] px-4 py-3 text-xs text-slate-700">{i.summary || "—"}</td>
                    <td className="px-4 py-3">
                      <AdminPill tone={statusTone(i.status)}>{i.status}</AdminPill>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{formatIST(i.at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {i.href ? (
                          <Link href={i.href} className={adminButton("secondary", "sm")}>
                            Open <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                        ) : i.email !== "—" ? (
                          <a href={`mailto:${i.email}`} className={adminButton("secondary", "sm")}>
                            Email
                          </a>
                        ) : null}
                        {deleteButton(i)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChooseRows>
      )}
    </div>
  );
}

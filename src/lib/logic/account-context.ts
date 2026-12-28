import { stepOfKey } from "@/lib/projects/steps";
import "server-only";
import { getUserPortalData } from "@/app/(portal)/settings/actions/portal";

/** Questions about the person's own account: bookings, tickets, invoices, payments, projects. */
const ACCOUNT_QUESTION =
  /\bmy\b|\bmine\b|\bi (have|had|booked|paid|raised|ordered|bought)\b|booking|booked|consultation|appointment|slot|ticket|support request|invoice|bill|receipt|payment|paid|refund|order|project|engagement|quotation|quote|onboarding|status|account/i;

export function asksAboutAccount(question: string): boolean {
  return ACCOUNT_QUESTION.test(question);
}

const rupees = (paise: unknown) => (typeof paise === "number" ? `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 })}` : "");
const day = (iso: unknown) =>
  typeof iso === "string" && iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }) : "";
const when = (iso: unknown) =>
  typeof iso === "string" && iso
    ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })
    : "";

type Row = Record<string, unknown>;
const list = (title: string, rows: Row[], line: (r: Row) => string, max = 5) =>
  rows.length ? `${title} (${rows.length}${rows.length > max ? `, newest ${max} shown` : ""}):\n${rows.slice(0, max).map((r) => `- ${line(r)}`).join("\n")}` : `${title}: none`;

/**
 * The signed-in person's own records, read with their email and user ID only.
 * Nothing about other clients, staff or admin records is ever included.
 */
export async function accountContext(): Promise<string> {
  const d = await getUserPortalData().catch(() => null);
  if (!d) return "THE USER'S OWN ACCOUNT: not available (email not confirmed, or the records could not be read). Point them to Settings › Billing and Settings › Support.";
  const parts = [
    list("Consultation bookings", d.bookings, (b) => `${b.consultation_type ?? "Consultation"} — ${when(b.slot_time) || "time to be confirmed"} — ${b.status}`),
    list("Payments", d.payments, (p) => `${p.item_name ?? p.purpose} — ${rupees(p.total_paise)} — ${p.status}${p.paid_at ? ` on ${day(p.paid_at)}` : ""} (ref ${p.order_reference})`),
    list("Invoices", d.invoices, (i) => `${i.invoice_code ?? "Invoice"} — ${i.description ?? ""} — ${i.currency === "INR" || !i.currency ? `₹${i.amount}` : `${i.currency} ${i.amount}`} — ${i.status}${i.due_date ? `, due ${day(i.due_date)}` : ""}`),
    list("Support tickets", d.supportTickets, (t) => `${t.ticket_ref ?? "Ticket"} — "${String(t.subject ?? "").slice(0, 80)}" — ${t.status}, opened ${day(t.created_at)}${t.resolution_notes ? ` — resolution: ${String(t.resolution_notes).slice(0, 120)}` : ""}`),
    list("Projects", d.projects, (p) => `${p.name} (${p.project_code ?? ""}) — ${p.lifecycle_status ?? p.status}${typeof p.progress === "number" ? `, ${p.progress}% done` : ""}${p.due_date ? `, due ${day(p.due_date)}` : ""}`),
    list("Projects", d.engagements, (e) => `${e.project_title ?? e.engagement_ref} — step: ${stepOfKey(String(e.current_stage))?.title ?? e.status}`),
    list("Quotations", d.quotations, (q) => `${q.quotation_ref} — ${q.project_title} — ${rupees(q.total_payable_paise)} — ${q.status}${q.valid_until ? `, valid until ${day(q.valid_until)}` : ""}`),
    d.onboarding.length ? `Onboarding forms submitted: ${d.onboarding.length} (latest ${day(d.onboarding[0].created_at)}, ${d.onboarding[0].status})` : "Onboarding forms: none",
  ];
  const text = [
    "THE USER'S OWN ACCOUNT (private to this signed-in user; share it only with them; amounts are exact; say where to see more: Settings › Billing for payments, invoices, bookings and projects, Settings › Support for tickets):",
    ...parts,
  ].join("\n");
  return text.length > 2200 ? `${text.slice(0, 2200)}\n…` : text;
}

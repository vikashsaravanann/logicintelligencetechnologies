import { realEmail } from "@/lib/omnichannel/contact-email";
import { formatPaise } from "@/config/catalog";
import type { ExportReport } from "./types";

/** Pure functions: rows from the database in, report out. Nothing is estimated; what is not recorded is left out. */

type Row = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Math.round(Number(v)) : 0);
const money = (paise: number) => formatPaise(paise, { decimals: true });
const words = (v: string) => (v ? v.replace(/[_-]+/g, " ").replace(/^./, (c) => c.toUpperCase()).replace(/\b(upi|emi|ai)\b/gi, (w) => w.toUpperCase()).replace(/whatsapp/gi, "WhatsApp") : "Not recorded");
const IST = "Asia/Kolkata";
export const istDate = (v: unknown) => (str(v) && !Number.isNaN(Date.parse(str(v))) ? new Date(str(v)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: IST }) : "");
const istStamp = (v: unknown) => (istDate(v) ? new Date(str(v)).toLocaleString("sv-SE", { timeZone: IST }) : "");
const fileDay = (now: Date) => now.toLocaleDateString("sv-SE", { timeZone: IST });
const lines = (...parts: unknown[]) => parts.map(str).filter(Boolean).join("\n");

function groups(rows: Row[], key: (r: Row) => string, amount: (r: Row) => number): [string, string, string][] {
  const all = new Map<string, { n: number; sum: number }>();
  for (const r of rows) {
    const g = all.get(key(r)) ?? { n: 0, sum: 0 };
    all.set(key(r), { n: g.n + 1, sum: g.sum + amount(r) });
  }
  return [...all].sort((a, b) => b[1].sum - a[1].sum || b[1].n - a[1].n || a[0].localeCompare(b[0])).map(([k, g]) => [k, String(g.n), money(g.sum)]);
}

export function paymentsReport(orders: Row[], labels: Record<string, string>, now = new Date()): ExportReport {
  const paid = orders.filter((o) => o.status === "paid");
  const total = (list: Row[]) => list.reduce((sum, o) => sum + num(o.total_paise), 0);
  const gst = paid.reduce((sum, o) => sum + num(o.gst_paise), 0);
  const purpose = (o: Row) => labels[str(o.purpose)] ?? words(str(o.purpose));
  const month = (o: Row) => new Date(str(o.paid_at) || str(o.created_at)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: IST });
  const byNewest = [...paid].sort((a, b) => str(b.paid_at).localeCompare(str(a.paid_at)));
  return {
    title: "Financial Report",
    subtitle: `Payments received through Cashfree, up to ${istDate(now.toISOString())}`,
    filename: `LIT-Financial-Report-${fileDay(now)}`,
    facts: [["Paid orders", String(paid.length)], ["Not paid", String(orders.length - paid.length)], ["GST collected", money(gst)], ["Total received", money(total(paid))]],
    summary: paid.length
      ? [
          { title: "By service", label: "Service", rows: groups(paid, purpose, (o) => num(o.total_paise)) },
          { title: "By month", label: "Month", rows: groups(byNewest, month, (o) => num(o.total_paise)) },
          { title: "By payment method", label: "Method", rows: groups(paid, (o) => words(str(o.payment_method)), (o) => num(o.total_paise)) },
        ]
      : [],
    list: {
      title: "Every payment",
      empty: "No payment has been received yet.",
      columns: [{ title: "Date", width: 13 }, { title: "Customer", width: 31, lead: true }, { title: "Service", width: 25 }, { title: "Reference", width: 17 }, { title: "Amount", width: 14, align: "right", bold: true }],
      rows: byNewest.map((o) => [istDate(o.paid_at), lines(o.customer_name, o.company_name, o.customer_email), lines(purpose(o), o.item_name === purpose(o) ? "" : o.item_name), str(o.order_reference), money(num(o.total_paise))]),
    },
    csv: {
      headers: ["Order reference", "Status", "Created (IST)", "Paid (IST)", "Service", "Item", "Customer", "Company", "Email", "Phone", "Price (INR)", "GST (INR)", "Total (INR)", "Payment method", "Cashfree order", "Cashfree payment"],
      rows: orders.map((o) => [str(o.order_reference), str(o.status), istStamp(o.created_at), istStamp(o.paid_at), purpose(o), str(o.item_name), str(o.customer_name), str(o.company_name), str(o.customer_email), str(o.customer_phone), num(o.base_paise) / 100, num(o.gst_paise) / 100, num(o.total_paise) / 100, str(o.payment_method), str(o.cashfree_order_id), str(o.cashfree_payment_id)]),
    },
  };
}

export function enquiriesReport(leads: Row[], now = new Date()): ExportReport {
  // A paid enquiry counts only after its payment, as in the admin list.
  const rows = leads.filter((l) => !(l.enquiry_type === "paid_project" && l.payment_status !== "paid"));
  const jobs = rows.filter((l) => l.source === "careers");
  const stage = (l: Row) => words(str(l.pipeline_stage) || "new");
  const source = (l: Row) => words(str(l.source) || "contact form");
  const count = (key: (r: Row) => string): [string, string, string][] => groups(rows, key, () => 0).map(([k, n]) => [k, n, `${Math.round((Number(n) / rows.length) * 100)}%`]);
  const week = rows.filter((l) => now.getTime() - Date.parse(str(l.created_at)) < 7 * 86_400_000);
  return {
    title: "Enquiries Report",
    subtitle: `Everyone who wrote to the company, up to ${istDate(now.toISOString())}`,
    filename: `LIT-Enquiries-${fileDay(now)}`,
    facts: [["Enquiries", String(rows.length - jobs.length)], ["Job applications", String(jobs.length)], ["Last 7 days", String(week.length)], ["Total", String(rows.length)]],
    summary: rows.length ? [{ title: "Where they came from", label: "Source", rows: count(source) }, { title: "Where they stand", label: "Stage", rows: count(stage) }] : [],
    list: {
      title: "Every enquiry",
      empty: "No enquiry has been received yet.",
      columns: [{ title: "Date", width: 12 }, { title: "Person", width: 30, lead: true }, { title: "Request", width: 40, lead: true }, { title: "Stage", width: 18, lead: true }],
      rows: rows.map((l) => [istDate(l.created_at), lines(l.name, l.company, realEmail(l.email), l.phone), lines(str(l.project_type) || str(l.service_interest) || "General", str(l.message).slice(0, 400), l.budget ? `Budget: ${str(l.budget)}` : ""), lines(stage(l), source(l))]),
    },
    csv: {
      headers: ["Received (IST)", "Name", "Company", "Email", "Phone", "Request", "Message", "Budget", "Timeline", "Source", "Stage", "Owner", "Next follow-up (IST)"],
      rows: rows.map((l) => [istStamp(l.created_at), str(l.name), str(l.company), realEmail(l.email), str(l.phone), str(l.project_type) || str(l.service_interest), str(l.message), str(l.budget), str(l.timeline), source(l), stage(l), str(l.assigned_owner), istStamp(l.next_follow_up_at)]),
    },
  };
}

export function clientsReport(clients: Row[], projects: Row[], orders: Row[], now = new Date()): ExportReport {
  const rows = clients.filter((c) => c.is_fixture !== true);
  const projectsOf = (c: Row) => projects.filter((p) => p.client_id === c.id);
  const paidBy = (c: Row) => orders.filter((o) => o.client_id === c.id && o.status === "paid").reduce((sum, o) => sum + num(o.total_paise), 0);
  const total = rows.reduce((sum, c) => sum + paidBy(c), 0);
  return {
    title: "Clients Report",
    subtitle: `Every client with projects and payments, up to ${istDate(now.toISOString())}`,
    filename: `LIT-Clients-${fileDay(now)}`,
    facts: [["Clients", String(rows.length)], ["Active", String(rows.filter((c) => c.status === "active").length)], ["Projects", String(rows.reduce((n, c) => n + projectsOf(c).length, 0))], ["Paid in total", money(total)]],
    summary: [],
    list: {
      title: "Every client",
      empty: "There is no client yet.",
      columns: [{ title: "Code", width: 14 }, { title: "Client", width: 32, lead: true }, { title: "Projects", width: 28 }, { title: "Status", width: 12 }, { title: "Paid", width: 14, align: "right", bold: true }],
      rows: rows.map((c) => [str(c.client_code), lines(c.legal_name, c.contact_name, c.contact_email), projectsOf(c).map((p) => str(p.project_title)).join("\n") || "None", words(str(c.status)), money(paidBy(c))]),
    },
    csv: {
      headers: ["Client code", "Name", "Contact", "Email", "Status", "Projects", "Paid (INR)", "Client since (IST)"],
      rows: rows.map((c) => [str(c.client_code), str(c.legal_name), str(c.contact_name), str(c.contact_email), str(c.status), projectsOf(c).map((p) => str(p.project_title)).join("; "), paidBy(c) / 100, istStamp(c.created_at)]),
    },
  };
}

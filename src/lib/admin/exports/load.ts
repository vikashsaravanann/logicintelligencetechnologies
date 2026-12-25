import "server-only";
import { PURPOSE_LABELS } from "@/lib/payments/fulfil";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { clientsReport, enquiriesReport, paymentsReport } from "./reports";
import type { ExportKind, ExportReport } from "./types";

const PAGE = 1000;

/** Every row of a table, however many there are. A failed read stops the export: a report must never be incomplete without saying so. */
async function all(table: string, columns: string): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabaseAdmin.from(table).select(columns).order("created_at", { ascending: false }).order("id").range(from, from + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...((data ?? []) as unknown as Record<string, unknown>[]));
    if (!data || data.length < PAGE) return rows;
  }
}

const ORDERS = "id, order_reference, purpose, item_name, base_paise, gst_paise, total_paise, customer_name, customer_email, customer_phone, company_name, status, cashfree_order_id, cashfree_payment_id, payment_method, paid_at, client_id, created_at";
const LEADS = "id, name, email, company, message, created_at, pipeline_stage, assigned_owner, phone, service_interest, budget, project_type, timeline, source, next_follow_up_at, enquiry_type, payment_status";

export async function loadReport(kind: ExportKind): Promise<ExportReport> {
  if (kind === "payments") return paymentsReport(await all("payment_orders", ORDERS), PURPOSE_LABELS);
  if (kind === "enquiries") return enquiriesReport(await all("contact_leads", LEADS));
  const [clients, projects, orders] = await Promise.all([
    all("clients", "id, client_code, legal_name, contact_name, contact_email, status, is_fixture, created_at"),
    all("client_engagements", "id, client_id, project_title, created_at"),
    all("payment_orders", ORDERS),
  ]);
  return clientsReport(clients, projects, orders);
}

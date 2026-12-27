/** One row per client for the admin list. Pure: the page reads the tables, this puts them together. */
import { stepForStage, ENGAGEMENT_STEP_COUNT, type StageKey } from "@/lib/engagements/types";

export interface ClientRecord {
  id: string;
  client_code: string;
  legal_name: string;
  display_name: string | null;
  contact_name: string | null;
  contact_email: string | null;
  status: string;
  created_at: string;
}
export interface ProjectRecord {
  id: string;
  client_id: string | null;
  contact_phone: string | null;
  status: string;
  current_stage: string;
  created_at: string;
  updated_at: string;
}
export interface PaidOrder {
  client_id: string | null;
  customer_email: string | null;
  total_paise: number | string;
  paid_at: string | null;
}
export interface PaymentStep {
  engagement_id: string;
  snapshot: unknown;
}

export interface ClientRow {
  id: string;
  code: string;
  name: string;
  business: string;
  email: string | null;
  phone: string | null;
  status: string;
  engagements: number;
  /** The newest engagement and the step it is on. */
  current: { engagementId: string; label: string } | null;
  paidPaise: number;
  lastActivity: string;
}

/** "₹37,500.00" as 3750000 paise, without floating point. */
export function rupeesTextToPaise(text: unknown): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(text ?? "").replace(/[^0-9.]/g, "").replace(/^\.+/, ""));
  return match ? Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")) : 0;
}

/** Money the founder recorded by hand (bank transfer). Online payments are already in the payment orders. */
function handRecordedPaise(snapshot: unknown): { paise: number; at: string } {
  const s = (snapshot ?? {}) as { bank_verified?: boolean; reconciled_by?: string; verified_amount?: unknown; reconciled_at?: string };
  if (!s.bank_verified || /cashfree|online/i.test(s.reconciled_by ?? "")) return { paise: 0, at: "" };
  return { paise: rupeesTextToPaise(s.verified_amount), at: s.reconciled_at ?? "" };
}

const newest = (...times: (string | null | undefined)[]) => times.reduce<string>((a, b) => (b && (!a || Date.parse(b) > Date.parse(a)) ? b : a), "");
const lower = (v: string | null | undefined) => (v ?? "").trim().toLowerCase();

export function buildClientRows(
  clients: ReadonlyArray<ClientRecord>,
  projects: ReadonlyArray<ProjectRecord>,
  orders: ReadonlyArray<PaidOrder>,
  paymentSteps: ReadonlyArray<PaymentStep> = [],
): ClientRow[] {
  return clients.map((c) => {
    const own = projects.filter((p) => p.client_id === c.id).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    const email = lower(c.contact_email);
    // An order belongs to its client record; one without a record belongs to its email address.
    const paid = orders.filter((o) => (o.client_id ? o.client_id === c.id : Boolean(email) && lower(o.customer_email) === email));
    const ids = new Set(own.map((p) => p.id));
    const byHand = paymentSteps.filter((s) => ids.has(s.engagement_id)).map((s) => handRecordedPaise(s.snapshot));
    const latest = own[0];
    const step = latest ? stepForStage(latest.current_stage as StageKey) : null;
    return {
      id: c.id,
      code: c.client_code,
      name: c.contact_name?.trim() || c.display_name || c.legal_name,
      business: c.display_name || c.legal_name,
      email: c.contact_email,
      phone: own.find((p) => p.contact_phone)?.contact_phone ?? null,
      status: c.status,
      engagements: own.length,
      current: latest && step
        ? { engagementId: latest.id, label: latest.status === "completed" ? "Completed" : `${step.step}/${ENGAGEMENT_STEP_COUNT} ${step.title}` }
        : null,
      paidPaise: paid.reduce((sum, o) => sum + Number(o.total_paise), 0) + byHand.reduce((sum, h) => sum + h.paise, 0),
      lastActivity: newest(c.created_at, ...own.map((p) => p.updated_at), ...paid.map((o) => o.paid_at), ...byHand.map((h) => h.at)),
    };
  });
}

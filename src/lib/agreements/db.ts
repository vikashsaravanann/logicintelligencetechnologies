import type { AgreementClauseSection } from "./agreement-catalog";
import crypto from "node:crypto";
import { createAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { getExtendedAgreement } from "./extended-catalog";

export interface DigitalAgreementRecord {
  id: string;
  secure_token: string;
  reference_code: string;
  agreement_type: string;
  agreement_category: string;
  title: string;
  recipient_name: string;
  recipient_email: string;
  recipient_phone?: string;
  recipient_org: string;
  recipient_role: string;
  effective_date: string;
  compensation_or_fee: string;
  custom_terms: string;
  status: "draft" | "sent" | "viewed" | "signed";
  bcc_emails?: string[] | null;
  view_count?: number | null;
  first_viewed_at?: string | null;
  last_viewed_at?: string | null;
  signed_name: string | null;
  signed_role: string | null;
  signed_org: string | null;
  signed_at_utc: string | null;
  signed_ip: string | null;
  signed_user_agent: string | null;
  sha256_hash: string | null;
  /** Exact clauses shown at signing; rendering uses this once signed. */
  signed_clauses?: AgreementClauseSection[] | null;
  source_lead_id: string | null;
  provisioned_staff_user_id?: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export async function createDigitalAgreement(input: {
  agreementType: string;
  recipientName: string;
  recipientEmail: string;
  recipientPhone?: string;
  recipientOrg?: string;
  recipientRole?: string;
  effectiveDate?: string;
  compensationOrFee?: string;
  customTerms?: string;
  sourceLeadId?: string;
  createdBy?: string;
  bccEmails?: string[];
}): Promise<{ ok: true; record: DigitalAgreementRecord } | { ok: false; error: string }> {
  const def = getExtendedAgreement(input.agreementType);
  if (!def) {
    return { ok: false, error: `Unknown agreement type: ${input.agreementType}` };
  }
  if (!isAdminClientConfigured()) {
    return { ok: false, error: "Database service-role client is not configured." };
  }

  const supabase = createAdminClient();
  const secureToken = crypto.randomBytes(24).toString("hex");
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  const referenceCode = `${def.referencePrefix}-${datePart}-${randPart}`;

  const payload = {
    secure_token: secureToken,
    reference_code: referenceCode,
    agreement_type: def.type,
    agreement_category: def.category,
    title: def.title,
    recipient_name: input.recipientName.trim(),
    recipient_email: input.recipientEmail.trim().toLowerCase(),
    recipient_phone: (input.recipientPhone || "").trim(),
    recipient_org: (input.recipientOrg || "Individual").trim(),
    recipient_role: (input.recipientRole || def.defaultRoleLabel).trim(),
    effective_date: (input.effectiveDate || new Date().toISOString().slice(0, 10)).trim(),
    compensation_or_fee: (input.compensationOrFee || "As per Schedule A").trim(),
    custom_terms: (input.customTerms || "").trim(),
    status: "sent" as const,
    source_lead_id: input.sourceLeadId || null,
    created_by: input.createdBy || "Admin",
    ...(input.bccEmails && input.bccEmails.length
      ? { bcc_emails: [...new Set(input.bccEmails.map((e) => e.trim().toLowerCase()).filter(Boolean))] }
      : {}),
  };

  const { data, error } = await supabase
    .from("digital_agreements")
    .insert(payload)
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message || "Failed to create digital agreement." };
  }

  return { ok: true, record: data as DigitalAgreementRecord };
}

export async function getDigitalAgreementByToken(
  token: string
): Promise<DigitalAgreementRecord | null> {
  if (!token || !isAdminClientConfigured()) return null;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("digital_agreements")
    .select("*")
    .eq("secure_token", token)
    .maybeSingle();

  if (error) {
    console.error("[agreements] token lookup failed", error.code, error.message);
    return null;
  }
  if (!data) return null;
  return data as DigitalAgreementRecord;
}

export async function listDigitalAgreements(limit = 100): Promise<DigitalAgreementRecord[]> {
  if (!isAdminClientConfigured()) return [];
  const safeLimit = Math.max(1, Math.min(limit, 200));
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("digital_agreements")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(safeLimit);

  if (error || !data) return [];
  return data as DigitalAgreementRecord[];
}

/**
 * Agreements a staff member may see: ones they created, plus ones sent to the
 * contact email of a client engagement they are actively assigned to.
 * Other staff members' agreements (including HR contracts) stay private.
 */
export async function listDigitalAgreementsForStaff(staffUserId: string, limit = 100): Promise<DigitalAgreementRecord[]> {
  if (!isAdminClientConfigured()) return [];
  const supabase = createAdminClient();

  const assignments = await must(supabase
    .from("staff_client_assignments")
    .select("engagement_id, expires_at")
    .eq("staff_user_id", staffUserId)
    .eq("status", "active"));
  const engagementIds = (assignments || [])
    .filter((a) => !a.expires_at || new Date(a.expires_at).getTime() > Date.now())
    .map((a) => a.engagement_id)
    .filter(Boolean) as string[];

  let clientEmails: string[] = [];
  if (engagementIds.length) {
    const engs = await must(supabase.from("client_engagements").select("contact_email").in("id", engagementIds));
    clientEmails = Array.from(new Set((engs || []).map((e) => String(e.contact_email || "").toLowerCase()).filter(Boolean)));
  }

  const [own, forClients] = await Promise.all([
    supabase.from("digital_agreements").select("*").eq("created_by", staffUserId).order("created_at", { ascending: false }).limit(limit),
    clientEmails.length
      ? supabase.from("digital_agreements").select("*").in("recipient_email", clientEmails).order("created_at", { ascending: false }).limit(limit)
      : Promise.resolve({ data: [] as DigitalAgreementRecord[], error: null }),
  ]);

  const byId = new Map<string, DigitalAgreementRecord>();
  for (const row of [...(own.data || []), ...(forClients.data || [])] as DigitalAgreementRecord[]) byId.set(row.id, row);
  return Array.from(byId.values())
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit);
}

export async function markDigitalAgreementSigned(input: {
  token: string;
  signedName: string;
  signedRole: string;
  signedOrg: string;
  signedAtUtc: string;
  sha256Hash: string;
  /** The rendered clauses that produced sha256Hash. */
  clauses: AgreementClauseSection[];
  ip: string;
  userAgent: string;
}): Promise<{ ok: true; record: DigitalAgreementRecord } | { ok: false; error: string }> {
  if (!isAdminClientConfigured()) {
    return { ok: false, error: "Database service-role client is not configured." };
  }
  const supabase = createAdminClient();
  const existing = await getDigitalAgreementByToken(input.token);
  if (!existing) return { ok: false, error: "Agreement not found." };
  if (existing.status === "signed") {
    return { ok: true, record: existing };
  }

  const { data, error } = await supabase
    .from("digital_agreements")
    .update({
      status: "signed",
      signed_name: input.signedName.trim(),
      signed_role: input.signedRole.trim(),
      signed_org: input.signedOrg.trim(),
      signed_at_utc: input.signedAtUtc,
      sha256_hash: input.sha256Hash,
      signed_clauses: input.clauses,
      signed_ip: input.ip,
      signed_user_agent: input.userAgent.slice(0, 300),
      updated_at: new Date().toISOString(),
    })
    .eq("secure_token", input.token)
    .select("*")
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message || "Failed to record digital signature." };
  }
  return { ok: true, record: data as DigitalAgreementRecord };
}

/** Link scanners (mail security, chat previews) open links without a person reading them. */
const LINK_SCANNER_UA =
  /bot|crawler|spider|preview|scanner|safelinks|proofpoint|mimecast|barracuda|headless|curl|wget|python|node-fetch|axios|facebookexternalhit|whatsapp|slack|telegram|google-?inspection/i;

/**
 * Records that a person opened the secure agreement link.
 * A sent agreement becomes "viewed"; a signed one keeps its status.
 */
export async function recordDigitalAgreementView(
  token: string,
  userAgent: string | null
): Promise<void> {
  if (!token || !isAdminClientConfigured()) return;
  const ua = (userAgent || "").slice(0, 300);
  if (!ua || LINK_SCANNER_UA.test(ua)) return;
  try {
    const supabase = createAdminClient();
    const data = await must(supabase
      .from("digital_agreements")
      .select("id, status, view_count, first_viewed_at")
      .eq("secure_token", token)
      .maybeSingle());
    if (!data) return;
    const now = new Date().toISOString();
    await supabase
      .from("digital_agreements")
      .update({
        view_count: (Number(data.view_count) || 0) + 1,
        first_viewed_at: data.first_viewed_at || now,
        last_viewed_at: now,
        last_viewed_user_agent: ua,
        ...(data.status === "sent" ? { status: "viewed" } : {}),
      })
      .eq("id", data.id);
  } catch (err) {
    console.error("[agreements] view tracking failed:", err);
  }
}

import crypto from "node:crypto";
import { createAdminClient, isAdminClientConfigured } from "@/lib/supabase/admin";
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
  signed_name: string | null;
  signed_role: string | null;
  signed_org: string | null;
  signed_at_utc: string | null;
  signed_ip: string | null;
  signed_user_agent: string | null;
  sha256_hash: string | null;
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

  if (error || !data) return null;
  return data as DigitalAgreementRecord;
}

export async function listDigitalAgreements(limit = 100): Promise<DigitalAgreementRecord[]> {
  if (!isAdminClientConfigured()) return [];
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("digital_agreements")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data as DigitalAgreementRecord[];
}

export async function markDigitalAgreementSigned(input: {
  token: string;
  signedName: string;
  signedRole: string;
  signedOrg: string;
  signedAtUtc: string;
  sha256Hash: string;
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

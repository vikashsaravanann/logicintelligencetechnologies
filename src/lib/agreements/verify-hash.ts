import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";

export const SHA256_HEX = /^[0-9a-f]{64}$/;

export interface VerifiedDocument {
  documentType: string;
  reference: string;
  title: string;
  /** ISO timestamp of signing or issue, in UTC. */
  issuedAt: string | null;
  signatory: string | null;
  organisation: string | null;
}

/** "Vikash Saravanan" -> "V****h S." — enough to recognise, not enough to harvest. */
export function maskName(name: string | null | undefined): string | null {
  if (!name) return null;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  const [first, ...rest] = parts;
  const maskedFirst =
    first.length <= 2 ? `${first[0]}*` : `${first[0]}${"*".repeat(Math.min(first.length - 2, 6))}${first[first.length - 1]}`;
  const lastInitial = rest.length ? ` ${rest[rest.length - 1][0].toUpperCase()}.` : "";
  return `${maskedFirst}${lastInitial}`;
}

/**
 * Looks a SHA-256 digest up against every document LIT has actually issued.
 * Only an exact match on a signed / issued record counts; anything else —
 * random hex, an altered digest, a draft — returns null.
 */
export async function findIssuedDocument(rawHash: string): Promise<VerifiedDocument | null> {
  const hash = rawHash.trim().toLowerCase();
  if (!SHA256_HEX.test(hash)) return null;

  // 1. Digital agreements (signed only)
  const { data: agreement } = await supabaseAdmin
    .from("digital_agreements")
    .select("reference_code, title, agreement_type, signed_at_utc, signed_name, signed_org, recipient_org")
    .eq("sha256_hash", hash)
    .eq("status", "signed")
    .maybeSingle();
  if (agreement) {
    return {
      documentType: "Signed agreement",
      reference: agreement.reference_code,
      title: agreement.title,
      issuedAt: agreement.signed_at_utc,
      signatory: maskName(agreement.signed_name),
      organisation: agreement.signed_org || agreement.recipient_org || null,
    };
  }

  // 2. Engagement documents signed in the client portal (SOW and friends)
  const { data: doc } = await supabaseAdmin
    .from("engagement_document_links")
    .select("document_title, version_label, signed_at, signed_by, engagement_id")
    .eq("sha256_hash", hash)
    .eq("signature_status", "signed")
    .limit(1)
    .maybeSingle();
  if (doc) {
    const { data: eng } = await supabaseAdmin
      .from("client_engagements")
      .select("engagement_ref, company_name")
      .eq("id", doc.engagement_id)
      .maybeSingle();
    return {
      documentType: "Signed project document",
      reference: eng?.engagement_ref ?? "LIT engagement",
      title: `${doc.document_title} (${doc.version_label})`,
      issuedAt: doc.signed_at,
      signatory: maskName(doc.signed_by),
      organisation: eng?.company_name ?? null,
    };
  }

  // 3. Published quotations (PDF digest or canonical content digest)
  const { data: quote } = await supabaseAdmin
    .from("quotation_versions")
    .select("quotation_id, version_number, published_at")
    .or(`pdf_sha256.eq.${hash},content_hash.eq.${hash}`)
    .not("published_at", "is", null)
    .limit(1)
    .maybeSingle();
  if (quote) {
    return {
      documentType: "Quotation",
      reference: `Version ${quote.version_number}`,
      title: "LIT quotation",
      issuedAt: quote.published_at,
      signatory: null,
      organisation: null,
    };
  }

  // 4. GST tax invoices and payment receipts
  const { data: fin } = await supabaseAdmin
    .from("financial_documents")
    .select("document_number, doc_type, issued_at")
    .eq("sha256_hash", hash)
    .limit(1)
    .maybeSingle();
  if (fin) {
    return {
      documentType: fin.doc_type === "receipt" ? "Payment receipt" : "Tax invoice",
      reference: fin.document_number,
      title: fin.doc_type === "receipt" ? "Payment receipt" : "GST tax invoice",
      issuedAt: fin.issued_at,
      signatory: null,
      organisation: null,
    };
  }

  return null;
}

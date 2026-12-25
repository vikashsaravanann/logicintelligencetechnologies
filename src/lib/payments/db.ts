import { GST_RATE_BPS } from "@/config/tax";
import "server-only";
import crypto from "crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type {
  CompanyCredentials,
  PaymentBeneficiaryProfile,
  EngagementPaymentRequest,
  PaymentBillingSubmission,
  PaymentAttempt,
  PaymentReconciliation,
  FinancialDocument,
  CreatePaymentRequestInput,
  SubmitBillingInput,
  RecordPaymentAttemptInput,
  ReconcilePaymentInput,
  ReconciliationRpcResult,
  CreateFinancialDocumentInput,
  UpdateCompanyCredentialsInput,
  PaymentRequestWithDetails,
} from "@/types/payments";
import {
  DEFAULT_COMPANY_CREDENTIALS,
  GSTIN_REGEX,
  PAN_REGEX,
  SHA256_REGEX,
  isTamilNaduPlaceOfSupply,
  calculateTaxAndTotals,
} from "./calculations";

// Re-export pure helpers so callers can import from either module
export * from "./calculations";

// ── Database Operations ──────────────────────────────────────────────────────

/**
 * Retrieves the authoritative company credentials and MSME/Udyam registration.
 */
export async function getCompanyCredentials(): Promise<CompanyCredentials | null> {
  const { data, error } = await supabaseAdmin
    .from("company_credentials")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[payments:db] Failed to fetch company credentials:", error);
    return null;
  }

  if (!data) {
    return {
      id: "fallback-default",
      ...DEFAULT_COMPANY_CREDENTIALS,
      updated_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };
  }

  return data as CompanyCredentials;
}

/**
 * Generates an engagement payment request for Stage 6 or Stage 11.
 */
export async function createPaymentRequest(input: CreatePaymentRequestInput): Promise<EngagementPaymentRequest> {
  if (input.stageNumber !== 6 && input.stageNumber !== 11) {
    throw new Error("Invalid stage number. Dedicated payment requests only apply to Stage 6 or Stage 11.");
  }

  if (input.subtotalPaise <= 0) {
    throw new Error("Subtotal must be greater than zero paise.");
  }

  // Payments are collected through Cashfree; no bank/UPI beneficiary is attached.
  const beneficiaryId = input.beneficiaryProfileId ?? null;

  // Calculate taxes
  const tax = calculateTaxAndTotals({
    subtotalPaise: input.subtotalPaise,
    discountPaise: input.discountPaise ?? 0,
    taxMode: input.taxMode ?? "tax_exclusive",
    gstRateBps: input.gstRateBps ?? GST_RATE_BPS,
    isInterstate: input.isInterstate ?? false,
  });

  const secureToken = input.secureToken ?? crypto.randomBytes(24).toString("hex");
  const ttlDays = input.expiresInDays ?? 14;
  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000).toISOString();

  const payload = {
    proposal_id: input.proposalId ?? null,
    contract_id: input.contractId ?? null,
    client_id: input.clientId ?? null,
    milestone_index: input.milestoneIndex ?? input.stageNumber,
    stage_number: input.stageNumber,
    milestone_title: input.milestoneTitle.trim(),
    secure_token: secureToken,
    subtotal_paise: tax.subtotalPaise,
    discount_paise: tax.discountPaise,
    tax_mode: tax.taxMode,
    gst_rate_bps: tax.gstRateBps,
    is_interstate: tax.isInterstate,
    cgst_paise: tax.cgstPaise,
    sgst_paise: tax.sgstPaise,
    igst_paise: tax.igstPaise,
    total_payable_paise: tax.totalPayablePaise,
    beneficiary_profile_id: beneficiaryId ?? null,
    status: "awaiting_billing_details",
    expires_at: expiresAt,
  };

  const { data, error } = await supabaseAdmin
    .from("engagement_payment_requests")
    .insert(payload)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Failed to create payment request: ${error?.message || "Unknown error"}`);
  }

  return data as EngagementPaymentRequest;
}

/**
 * Resolves a payment request by its unguessable secure token with all associated records.
 * Seamlessly resolves either direct payment tokens or proposal secure tokens.
 */
export async function getPaymentRequestByToken(token: string): Promise<PaymentRequestWithDetails | null> {
  if (!token || typeof token !== "string") return null;

  const trimmedToken = token.trim();

  // 1. Direct query on engagement_payment_requests by secure_token
  const { data: request, error: reqErr } = await supabaseAdmin
    .from("engagement_payment_requests")
    .select("*")
    .eq("secure_token", trimmedToken)
    .maybeSingle();

  if (!reqErr && request) {
    return hydratePaymentDetails(request as EngagementPaymentRequest);
  }

  // 2. Proposal token fallback: check if token belongs to an accepted or active proposal
  try {
    const { data: proposal } = await supabaseAdmin
      .from("proposals")
      .select("*")
      .eq("secure_token", trimmedToken)
      .maybeSingle();

    if (proposal) {
      // Check if an engagement_payment_requests row already exists for this proposal
      const { data: existingPr } = await supabaseAdmin
        .from("engagement_payment_requests")
        .select("*")
        .eq("proposal_id", proposal.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingPr) {
        return hydratePaymentDetails(existingPr as EngagementPaymentRequest);
      }

      // Automatically initialize Stage 6 (50% initial commitment deposit) payment request
      // No price, another currency or no acceptance yet: there is nothing to pay.
      const pricing = Number(proposal.pricing);
      if (!(pricing > 0) || (proposal.currency ?? "INR") !== "INR" || proposal.status !== "Approved") return null;
      const subtotalPaise = Math.round(pricing * 0.5 * 100);

      const created = await createPaymentRequest({
        proposalId: proposal.id,
        stageNumber: 6,
        milestoneTitle: `Advance payment (50%) — ${proposal.reference ?? proposal.title}`,
        subtotalPaise,
        secureToken: trimmedToken,
      });

      return hydratePaymentDetails(created);
    }
  } catch (err) {
    console.warn("[payments:db] Error resolving proposal token fallback:", err);
  }

  return null;
}





/**
 * Stores a cryptographically hashed PDF document (Invoice or Receipt) and backlinks it to the request.
 */
export async function createFinancialDocument(input: CreateFinancialDocumentInput): Promise<FinancialDocument> {
  const hash = input.sha256Hash.toLowerCase().trim();
  if (!SHA256_REGEX.test(hash)) {
    throw new Error("Invalid sha256_hash: must be 64 lowercase hexadecimal characters.");
  }

  if (input.byteSize <= 0) {
    throw new Error("byte_size must be greater than 0");
  }

  const payload = {
    payment_request_id: input.paymentRequestId,
    doc_type: input.docType,
    document_number: input.documentNumber.trim(),
    title: input.title.trim(),
    storage_path: input.storagePath.trim(),
    sha256_hash: hash,
    byte_size: input.byteSize,
    client_id: input.clientId ?? null,
    proposal_id: input.proposalId ?? null,
    contract_id: input.contractId ?? null,
    status: input.status ?? "issued",
  };

  const { data: doc, error: docErr } = await supabaseAdmin
    .from("financial_documents")
    .insert(payload)
    .select("*")
    .single();

  if (docErr || !doc) {
    throw new Error(`Failed to create financial document: ${docErr?.message || "Unknown error"}`);
  }

  // Link invoice_id or receipt_id on the engagement payment request
  const linkUpdate = input.docType === "invoice" ? { invoice_id: doc.id } : { receipt_id: doc.id };
  await supabaseAdmin
    .from("engagement_payment_requests")
    .update(linkUpdate)
    .eq("id", input.paymentRequestId);

  return doc as FinancialDocument;
}



// ── Internal Hydration Helper ────────────────────────────────────────────────

async function hydratePaymentDetails(request: EngagementPaymentRequest): Promise<PaymentRequestWithDetails> {
  const [
    beneficiaryRes,
    billingRes,
    attemptsRes,
    reconciliationsRes,
    documentsRes,
    companyRes,
    proposalRes,
  ] = await Promise.all([
    request.beneficiary_profile_id
      ? supabaseAdmin.from("payment_beneficiary_profiles").select("*").eq("id", request.beneficiary_profile_id).maybeSingle()
      : supabaseAdmin.from("payment_beneficiary_profiles").select("*").eq("is_active", true).limit(1).maybeSingle(),
    supabaseAdmin.from("payment_billing_submissions").select("*").eq("payment_request_id", request.id).maybeSingle(),
    supabaseAdmin.from("payment_attempts").select("*").eq("payment_request_id", request.id).order("created_at", { ascending: false }),
    supabaseAdmin.from("payment_reconciliations").select("*").eq("payment_request_id", request.id).order("created_at", { ascending: false }),
    supabaseAdmin.from("financial_documents").select("*").eq("payment_request_id", request.id).order("created_at", { ascending: false }),
    getCompanyCredentials(),
    request.proposal_id
      ? supabaseAdmin.from("proposals").select("*").eq("id", request.proposal_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return {
    request,
    beneficiary: beneficiaryRes.data ? (beneficiaryRes.data as PaymentBeneficiaryProfile) : null,
    billing: billingRes.data ? (billingRes.data as PaymentBillingSubmission) : null,
    attempts: (attemptsRes.data as PaymentAttempt[]) || [],
    reconciliations: (reconciliationsRes.data as PaymentReconciliation[]) || [],
    documents: (documentsRes.data as FinancialDocument[]) || [],
    company: companyRes,
    proposal: proposalRes.data || null,
  };
}


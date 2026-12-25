import crypto from "crypto";
import { supabaseAdmin, isAdminClientConfigured } from "@/lib/supabase/admin";
import {
  QuotationRecord,
  QuotationLineItem,
  QuotationVersion,
  QuotationCoupon,
  QuotationAuditLog,
  ServiceCatalogItem,
  QuotationCategoryCode,
  QuotationStatus,
  DeliveryState,
  CreateQuotationDraftInput,
  QuotationLineItemInput,
  CreateCouponInput,
} from "@/types/quotations";
import {
  calculateQuotation,
  calculateLineTotal,
  calculateDiscount,
  couponHasDiscount,
  couponProblem,
  validatePublishReadiness,
} from "@/lib/quotations/pricing";
import { CANONICAL_SERVICES_CATALOG } from "@/lib/quotations/catalog-seed-data";

/** How long a new quotation can be accepted. */
export const QUOTATION_VALIDITY_DAYS = 14;

// ── Database Row Mappers ─────────────────────────────────────────────────────

function mapDbRowToQuotation(row: any): QuotationRecord {
  return {
    id: row.id,
    quotation_ref: row.quotation_ref,
    client_id: row.client_id ?? null,
    engagement_id: row.engagement_id ?? null,
    lead_id: row.lead_id ?? null,
    recipient_name: row.contact_name ?? row.recipient_name ?? "",
    recipient_email: row.contact_email ?? row.recipient_email ?? "",
    recipient_phone: row.contact_phone ?? row.recipient_phone ?? null,
    company_name: row.company_name ?? "",
    billing_address: row.billing_address ?? null,
    city_state_pin: row.city_state_pin ?? null,
    project_title: row.project_title ?? "",
    project_brief: row.project_brief ?? null,
    timeline_estimate: row.timeline_estimate ?? "2 to 4 weeks",
    currency: row.currency ?? "INR",
    status: row.status as QuotationStatus,
    delivery_state: (row.delivery_state as DeliveryState) ?? "not_sent",
    subtotal_paise: Number(row.subtotal_paise ?? 0),
    discount_paise: Number(row.discount_paise ?? 0),
    discount_label: row.discount_label ?? null,
    tax_paise: Number(row.tax_paise ?? 0),
    tax_label:
      row.tax_label ??
      (row.tax_mode === "tax_inclusive"
        ? "GST Included"
        : row.tax_rate_bps
        ? `GST (${row.tax_rate_bps / 100}%)`
        : null),
    total_payable_paise: Number(row.total_payable_paise ?? 0),
    milestone_1_paise: Number(row.milestone1_paise ?? row.milestone_1_paise ?? 0),
    milestone_2_paise: Number(row.milestone2_paise ?? row.milestone_2_paise ?? 0),
    terms: Array.isArray(row.terms) ? row.terms : null,
    internal_notes: row.internal_notes ?? null,
    secure_token: row.secure_token ?? null,
    secure_token_hash: row.token_hash ?? row.secure_token_hash ?? null,
    valid_until: row.valid_until ?? null,
    issued_at: row.published_at ?? row.issued_at ?? row.created_at ?? null,
    accepted_at: row.accepted_at ?? null,
    version_number: Number(row.latest_version_number ?? row.version_number ?? 1),
    latest_version_id: row.latest_version_id ?? null,
    created_by: row.created_by ?? null,
    approved_by: row.approved_by ?? null,
    created_at: row.created_at ?? new Date().toISOString(),
    updated_at: row.updated_at ?? new Date().toISOString(),
  };
}

function mapDbRowToLineItem(row: any): QuotationLineItem {
  return {
    id: row.id,
    quotation_id: row.quotation_id,
    version_id: row.version_id ?? undefined,
    service_id: row.service_catalog_id ?? row.service_id ?? null,
    service_code: row.service_code,
    category_code: row.category_code as QuotationCategoryCode,
    category_name: row.category_name,
    title: row.title,
    scope_summary: row.public_scope ?? row.scope_summary ?? "",
    deliverables: Array.isArray(row.deliverables) ? row.deliverables : [],
    unit: row.unit ?? "project",
    quantity: Number(row.quantity ?? 1),
    quoted_unit_price_paise:
      row.quoted_unit_price_paise !== null && row.quoted_unit_price_paise !== undefined
        ? Number(row.quoted_unit_price_paise)
        : null,
    extended_amount_paise: Number(row.extended_amount_paise ?? 0),
    included_at_no_additional_charge: Boolean(row.included_at_no_additional_charge),
    inclusion_rationale: row.charge_waiver_reason ?? row.inclusion_rationale ?? null,
    is_selected: row.is_selected !== false,
    sort_order: Number(row.sort_order ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapDbRowToCoupon(row: any): QuotationCoupon {
  const isPercentage = row.discount_type === "percentage";
  const discountVal = Number(row.discount_value ?? 0);
  return {
    id: row.id,
    code: row.code,
    campaign_id: row.id,
    campaign_name: row.campaign_name,
    description: row.description ?? null,
    discount_type: isPercentage ? "percentage" : "fixed_paise",
    discount_percentage: isPercentage ? discountVal : null,
    discount_paise: !isPercentage ? (row.discount_paise ? Number(row.discount_paise) : discountVal) : null,
    max_discount_paise: row.max_discount_paise ? Number(row.max_discount_paise) : null,
    min_subtotal_paise: row.min_subtotal_paise ? Number(row.min_subtotal_paise) : 0,
    allowed_client_ids: Array.isArray(row.allowed_client_ids) ? row.allowed_client_ids : null,
    starts_at: row.starts_at ?? null,
    expires_at: row.expires_at ?? null,
    max_redemptions: row.max_redemptions ? Number(row.max_redemptions) : null,
    current_redemptions: Number(row.redemptions_count ?? row.current_redemptions ?? 0),
    is_active: Boolean(row.is_active),
    can_stack: Boolean(row.is_stackable ?? row.can_stack),
    approved_by: row.approved_by ?? null,
    created_at: row.created_at ?? new Date().toISOString(),
  };
}

function mapDbRowToVersion(row: any): QuotationVersion {
  const fin = row.financial_snapshot || {};
  return {
    id: row.id,
    quotation_id: row.quotation_id,
    version_number: Number(row.version_number ?? 1),
    version_hash: row.content_hash ?? "",
    status: row.status as QuotationStatus,
    subtotal_paise: Number(fin.subtotal_paise ?? 0),
    discount_paise: Number(fin.discount_paise ?? 0),
    discount_label: fin.discount_label ?? null,
    tax_paise: Number(fin.tax_paise ?? 0),
    tax_label: fin.tax_label ?? null,
    total_payable_paise: Number(fin.total_payable_paise ?? 0),
    milestone_1_paise: Number(fin.milestone1_paise ?? fin.milestone_1_paise ?? 0),
    milestone_2_paise: Number(fin.milestone2_paise ?? fin.milestone_2_paise ?? 0),
    lines_snapshot: Array.isArray(row.lines_snapshot) ? row.lines_snapshot : [],
    terms: Array.isArray(row.terms) ? row.terms : null,
    pdf_path: row.pdf_storage_path ?? null,
    pdf_sha256: row.pdf_sha256 ?? null,
    created_by: row.created_by ?? null,
    approved_by: row.approved_by ?? null,
    created_at: row.created_at ?? new Date().toISOString(),
  };
}

// ── Reference Generation ─────────────────────────────────────────────────────

export async function generateQuotationRef(): Promise<string> {
  // The database counter gives every quotation its own number, also when two are created at once.
  if (isAdminClientConfigured()) {
    const { data, error } = await supabaseAdmin.rpc("next_reference", { p_prefix: "LIT-QT" });
    if (error || typeof data !== "string") throw new Error("Could not reserve a quotation number. Please try again.");
    return data;
  }
  return `LIT-QT-${new Date().getFullYear()}-${crypto.randomInt(1000, 10_000)}`;
}

export function generateSecureToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

// ── 1. Service Catalog Access ────────────────────────────────────────────────

export async function getServiceCatalog(options?: {
  categoryCode?: string;
  activeOnly?: boolean;
  search?: string;
}): Promise<ServiceCatalogItem[]> {
  const activeOnly = options?.activeOnly !== false; // default true

  if (isAdminClientConfigured()) {
    try {
      let query = supabaseAdmin.from("quotation_services_catalog").select("*");

      if (activeOnly) {
        query = query.eq("is_active", true);
      }
      if (options?.categoryCode) {
        query = query.eq("category_code", options.categoryCode.toUpperCase());
      }
      if (options?.search && options.search.trim()) {
        const term = options.search.trim();
        query = query.or(`title.ilike.%${term}%,code.ilike.%${term}%,client_scope_summary.ilike.%${term}%`);
      }

      query = query.order("sort_order", { ascending: true }).order("code", { ascending: true });

      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        const fromDb: ServiceCatalogItem[] = data.map((item) => ({
          id: item.id,
          service_code: item.code,
          category_code: item.category_code as QuotationCategoryCode,
          category_name: item.category_name,
          title: item.title,
          scope_description: item.client_scope_summary,
          deliverables: Array.isArray(item.default_deliverables) ? item.default_deliverables : [],
          unit: item.unit || "project",
          pricing_type: item.is_one_time ? "fixed" : "recurring",
          default_unit_price_paise:
            item.default_unit_price_paise !== null && item.default_unit_price_paise !== undefined
              ? Number(item.default_unit_price_paise)
              : null,
          tax_classification: null,
          is_active: item.is_active,
          sort_order: item.sort_order,
          version: 1,
          created_at: item.created_at,
          updated_at: item.updated_at,
        }));
        // Services added to the built-in list after the table was seeded still appear.
        const known = new Set(fromDb.map((x) => x.service_code));
        const extra = filterCatalog(
          CANONICAL_SERVICES_CATALOG.filter((x) => !known.has(x.service_code)),
          options,
          activeOnly
        );
        return [...fromDb, ...extra].sort((x, y) => x.sort_order - y.sort_order || x.service_code.localeCompare(y.service_code));
      }
    } catch (e) {
      console.warn("[quotations-db] Error fetching service catalog from database, using canonical fallback:", e);
    }
  }

  // Resilient fallback from CANONICAL_SERVICES_CATALOG
  return filterCatalog([...CANONICAL_SERVICES_CATALOG], options, activeOnly);
}

function filterCatalog(
  items: ServiceCatalogItem[],
  options: { categoryCode?: string; search?: string } | undefined,
  activeOnly: boolean
): ServiceCatalogItem[] {
  let filtered = items;
  if (activeOnly) {
    filtered = filtered.filter((s) => s.is_active);
  }
  if (options?.categoryCode) {
    filtered = filtered.filter((s) => s.category_code === options.categoryCode?.toUpperCase());
  }
  if (options?.search && options.search.trim()) {
    const term = options.search.toLowerCase().trim();
    filtered = filtered.filter(
      (s) =>
        s.title.toLowerCase().includes(term) ||
        s.service_code.toLowerCase().includes(term) ||
        s.scope_description.toLowerCase().includes(term)
    );
  }
  return filtered;
}

export async function getServiceByCode(code: string): Promise<ServiceCatalogItem | null> {
  const normalized = (code || "").trim().toUpperCase();
  if (!normalized) return null;

  if (isAdminClientConfigured()) {
    try {
      const { data, error } = await supabaseAdmin
        .from("quotation_services_catalog")
        .select("*")
        .ilike("code", normalized)
        .maybeSingle();

      if (!error && data) {
        return {
          id: data.id,
          service_code: data.code,
          category_code: data.category_code as QuotationCategoryCode,
          category_name: data.category_name,
          title: data.title,
          scope_description: data.client_scope_summary,
          deliverables: Array.isArray(data.default_deliverables) ? data.default_deliverables : [],
          unit: data.unit || "project",
          pricing_type: data.is_one_time ? "fixed" : "recurring",
          default_unit_price_paise:
            data.default_unit_price_paise !== null && data.default_unit_price_paise !== undefined
              ? Number(data.default_unit_price_paise)
              : null,
          tax_classification: null,
          is_active: data.is_active,
          sort_order: data.sort_order,
          version: 1,
          created_at: data.created_at,
          updated_at: data.updated_at,
        };
      }
    } catch (e) {
      console.warn("[quotations-db] Error fetching service by code from db, checking fallback:", e);
    }
  }

  const found = CANONICAL_SERVICES_CATALOG.find(
    (s) => s.service_code.toUpperCase() === normalized
  );
  return found || null;
}

// ── 2. Quotation Queries ─────────────────────────────────────────────────────

export async function listQuotations(options?: {
  status?: string;
  clientId?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<{ quotations: QuotationRecord[]; total: number; page: number; limit: number }> {
  const page = Math.max(1, options?.page || 1);
  const limit = Math.min(500, Math.max(1, options?.limit || 20));
  const offset = (page - 1) * limit;

  if (!isAdminClientConfigured()) {
    return { quotations: [], total: 0, page, limit };
  }

  try {
    let query = supabaseAdmin
      .from("quotations")
      .select("*", { count: "exact" });

    if (options?.status && options.status !== "all") {
      query = query.eq("status", options.status);
    }
    if (options?.clientId) {
      query = query.eq("client_id", options.clientId);
    }
    if (options?.search && options.search.trim()) {
      const term = options.search.trim();
      query = query.or(
        `quotation_ref.ilike.%${term}%,project_title.ilike.%${term}%,company_name.ilike.%${term}%,contact_name.ilike.%${term}%,contact_email.ilike.%${term}%`
      );
    }

    query = query
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, count, error } = await query;
    if (error) {
      console.error("[quotations-db] listQuotations error:", error);
      return { quotations: [], total: 0, page, limit };
    }

    const quotations = (data || []).map(mapDbRowToQuotation);
    return {
      quotations,
      total: count || 0,
      page,
      limit,
    };
  } catch (err) {
    console.error("[quotations-db] listQuotations exception:", err);
    return { quotations: [], total: 0, page, limit };
  }
}

export async function getQuotationById(id: string): Promise<QuotationRecord | null> {
  const cleanId = (id || "").trim();
  if (!cleanId) return null;

  if (isAdminClientConfigured()) {
    try {
      const { data, error } = await supabaseAdmin
        .from("quotations")
        .select("*")
        .eq("id", cleanId)
        .maybeSingle();

      if (!error && data) {
        return mapDbRowToQuotation(data);
      }
      return null;
    } catch (err) {
      console.error("[quotations-db] getQuotationById error:", err);
      return null;
    }
  }

  return null;
}

export async function getQuotationByToken(token: string): Promise<QuotationRecord | null> {
  const safeToken = (token || "").trim();
  if (!safeToken) return null;

  if (isAdminClientConfigured()) {
    try {
      const { data, error } = await supabaseAdmin
        .from("quotations")
        .select("*")
        .eq("secure_token", safeToken)
        .maybeSingle();

      if (!error && data) {
        return mapDbRowToQuotation(data);
      }
      return null;
    } catch (err) {
      console.error("[quotations-db] getQuotationByToken error:", err);
      return null;
    }
  }

  return null;
}

export async function getQuotationLineItems(
  quotationId: string,
  versionId?: string
): Promise<QuotationLineItem[]> {
  const cleanId = (quotationId || "").trim();
  if (!cleanId) return [];

  if (isAdminClientConfigured()) {
    try {
      let query = supabaseAdmin
        .from("quotation_line_items")
        .select("*")
        .eq("quotation_id", cleanId);

      if (versionId) {
        query = query.eq("version_id", versionId);
      } else {
        // By default if versionId is not supplied, fetch all lines (or unversioned draft lines first)
        query = query.order("sort_order", { ascending: true }).order("created_at", { ascending: true });
      }

      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        return data.map(mapDbRowToLineItem);
      }
      return [];
    } catch (err) {
      console.error("[quotations-db] getQuotationLineItems error:", err);
      return [];
    }
  }

  return [];
}

// ── 3. Draft Lifecycle & Mutation ────────────────────────────────────────────

export async function createQuotationDraft(
  input: CreateQuotationDraftInput
): Promise<QuotationRecord> {
  if (!isAdminClientConfigured()) {
    throw new Error("Database service client is not configured.");
  }

  const quotationRef = await generateQuotationRef();
  const secureToken = generateSecureToken();
  const tokenHash = crypto.createHash("sha256").update(secureToken).digest("hex");
  const validUntil =
    input.valid_until ||
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  // Convert input line items if provided
  const rawLines = input.line_items || [];
  const domainLines: QuotationLineItem[] = rawLines.map((item, idx) => ({
    service_code: item.service_code,
    category_code: item.category_code,
    category_name: item.category_name,
    title: item.title,
    scope_summary: item.scope_summary || item.public_scope || "",
    deliverables: item.deliverables,
    unit: item.unit || "project",
    quantity: item.quantity && item.quantity > 0 ? item.quantity : 1,
    quoted_unit_price_paise:
      item.quoted_unit_price_paise !== undefined ? item.quoted_unit_price_paise : null,
    extended_amount_paise: calculateLineTotal(
      item.quoted_unit_price_paise ?? null,
      item.quantity || 1,
      Boolean(item.included_at_no_additional_charge)
    ),
    included_at_no_additional_charge: Boolean(item.included_at_no_additional_charge),
    inclusion_rationale: item.inclusion_rationale || item.charge_waiver_reason || null,
    is_selected: item.is_selected !== false,
    sort_order: item.sort_order ?? (idx + 1) * 10,
  }));

  const calc = calculateQuotation(domainLines, null, input.discount_paise ?? 0);

  const payload = {
    quotation_ref: quotationRef,
    client_id: input.client_id || null,
    engagement_id: input.engagement_id || null,
    lead_id: input.lead_id || null,
    company_name: input.company_name.trim(),
    contact_name: input.recipient_name.trim(),
    contact_email: input.recipient_email.trim().toLowerCase(),
    contact_phone: input.recipient_phone?.trim() || null,
    project_title: input.project_title.trim(),
    project_brief: input.project_brief?.trim() || null,
    timeline_estimate: input.timeline_estimate?.trim() || "2 to 4 weeks",
    billing_address: Array.isArray(input.billing_address) ? input.billing_address.join(", ") : input.billing_address?.trim() || null,
    city_state_pin: input.city_state_pin?.trim() || null,
    status: "draft",
    delivery_state: "not_sent",
    subtotal_paise: calc.subtotalPaise,
    discount_paise: calc.discountPaise,
    discount_label: input.discount_label || null,
    applied_coupon_code: input.applied_coupon_code || null,
    tax_paise: calc.taxPaise,
    total_payable_paise: calc.totalPayablePaise,
    milestone1_paise: calc.milestone1Paise,
    milestone2_paise: calc.milestone2Paise,
    currency: input.currency || "INR",
    secure_token: secureToken,
    token_hash: tokenHash,
    latest_version_number: 1,
    valid_until: validUntil,
    internal_notes: input.internal_notes || null,
    created_by: input.created_by || null,
  };

  const { data, error } = await supabaseAdmin
    .from("quotations")
    .insert(payload)
    .select()
    .single();

  if (error || !data) {
    console.error("[quotations-db] createQuotationDraft insert error:", error);
    throw new Error(error?.message || "Failed to create quotation draft");
  }

  const createdQuote = mapDbRowToQuotation(data);

  if (rawLines.length > 0) {
    try {
      await saveQuotationLineItems(createdQuote.id, rawLines);
    } catch (lineError) {
      // A quotation without its services must not stay behind.
      await supabaseAdmin.from("quotations").delete().eq("id", createdQuote.id).eq("status", "draft");
      throw lineError;
    }
  }

  await logQuotationAudit(
    createdQuote.id,
    "draft_created",
    input.created_by || undefined,
    input.recipient_email,
    { quotation_ref: quotationRef, project_title: input.project_title }
  );

  return createdQuote;
}

export async function saveQuotationLineItems(
  quotationId: string,
  lineItems: QuotationLineItemInput[]
): Promise<QuotationLineItem[]> {
  if (!quotationId || !isAdminClientConfigured()) return [];

  // 1. Fetch quotation
  const quotation = await getQuotationById(quotationId);
  if (!quotation) {
    throw new Error(`Quotation with id "${quotationId}" not found`);
  }

  if (["accepted", "revoked", "archived"].includes(quotation.status)) {
    throw new Error(`This quotation is ${quotation.status} and cannot be changed.`);
  }

  // 2. The earlier lines are removed after the new ones are saved. Published versions keep their own copy (lines_snapshot).
  const { data: earlier, error: earlierError } = await supabaseAdmin.from("quotation_line_items").select("id").eq("quotation_id", quotationId);
  if (earlierError) throw new Error("The services could not be read. Please try again.");

  // 3. Prepare fresh records
  const domainLines: QuotationLineItem[] = [];
  const rowsToInsert = lineItems.map((item, idx) => {
    const unitPrice =
      item.quoted_unit_price_paise !== undefined && item.quoted_unit_price_paise !== null
        ? Number(item.quoted_unit_price_paise)
        : null;
    const qty = item.quantity && item.quantity > 0 ? Number(item.quantity) : 1;
    const isIncludedNoCharge = Boolean(item.included_at_no_additional_charge);
    const extendedAmount = calculateLineTotal(unitPrice, qty, isIncludedNoCharge);

    const domainLine: QuotationLineItem = {
      quotation_id: quotationId,
      service_code: item.service_code,
      category_code: item.category_code,
      category_name: item.category_name,
      title: item.title,
      scope_summary: item.scope_summary || item.public_scope || "",
      deliverables: item.deliverables || [],
      unit: item.unit || "project",
      quantity: qty,
      quoted_unit_price_paise: unitPrice,
      extended_amount_paise: extendedAmount,
      included_at_no_additional_charge: isIncludedNoCharge,
      inclusion_rationale: item.inclusion_rationale || item.charge_waiver_reason || null,
      is_selected: item.is_selected !== false,
      sort_order: item.sort_order ?? (idx + 1) * 10,
    };
    domainLines.push(domainLine);

    return {
      quotation_id: quotationId,
      version_id: null,
      service_catalog_id: item.service_catalog_id || item.service_id || null,
      service_code: item.service_code,
      category_code: item.category_code || "A",
      category_name: item.category_name || "General Services",
      title: item.title,
      public_scope: item.scope_summary || item.public_scope || "",
      deliverables: item.deliverables || [],
      unit: item.unit || "project",
      quantity: qty,
      quoted_unit_price_paise: unitPrice,
      extended_amount_paise: extendedAmount,
      included_at_no_additional_charge: isIncludedNoCharge,
      charge_waiver_reason: item.inclusion_rationale || item.charge_waiver_reason || null,
      is_selected: item.is_selected !== false,
      sort_order: item.sort_order ?? (idx + 1) * 10,
    };
  });

  if (rowsToInsert.length > 0) {
    const { error: insertError } = await supabaseAdmin
      .from("quotation_line_items")
      .insert(rowsToInsert);

    if (insertError) {
      console.error("[quotations-db] saveQuotationLineItems insert error:", insertError);
      throw new Error(insertError.message);
    }
  }

  if (earlier?.length) {
    const { error: deleteError } = await supabaseAdmin.from("quotation_line_items").delete().in("id", earlier.map((l) => l.id));
    if (deleteError) {
      console.error("[quotations-db] earlier lines not removed:", deleteError.message);
      throw new Error("The earlier services could not be replaced. Please try again.");
    }
  }

  // 4. Recalculate quotation financials and update quotation header
  const calc = calculateQuotation(
    domainLines,
    null,
    quotation.discount_paise,
    quotation.tax_paise
  );

  const { error: totalsError } = await supabaseAdmin
    .from("quotations")
    .update({
      subtotal_paise: calc.subtotalPaise,
      discount_paise: calc.discountPaise,
      tax_paise: calc.taxPaise,
      total_payable_paise: calc.totalPayablePaise,
      milestone1_paise: calc.milestone1Paise,
      milestone2_paise: calc.milestone2Paise,
      updated_at: new Date().toISOString(),
    })
    .eq("id", quotationId);
  if (totalsError) throw new Error("The totals could not be saved. Please try again.");

  return getQuotationLineItems(quotationId);
}

// ── 4. Publish, Duplicate & Revoke ───────────────────────────────────────────

export async function publishQuotation(
  id: string,
  adminUserId: string
): Promise<QuotationRecord> {
  const quotation = await getQuotationById(id);
  if (!quotation) {
    throw new Error(`Quotation with id "${id}" not found`);
  }

  if (["accepted", "revoked", "archived"].includes(quotation.status)) {
    throw new Error(`This quotation is ${quotation.status} and cannot be published again. Make a copy instead.`);
  }

  const lines = await getQuotationLineItems(id);

  // CRITICAL: Validate publish readiness (zero unpriced leakage)
  const readiness = validatePublishReadiness(lines, quotation);
  if (!readiness.isValid) {
    throw new Error(
      `Quotation cannot be published: ${readiness.errors.join("; ")}`
    );
  }

  const secureToken = quotation.secure_token || generateSecureToken();
  const tokenHash = crypto.createHash("sha256").update(secureToken).digest("hex");
  const { data: lastVersion, error: lastVersionError } = await supabaseAdmin
    .from("quotation_versions")
    .select("version_number")
    .eq("quotation_id", quotation.id)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastVersionError) throw new Error("The earlier versions could not be read. Please try again.");
  const nextVersionNumber = Number(lastVersion?.version_number ?? 0) + 1;
  const validUntil =
    quotation.valid_until && Date.parse(quotation.valid_until) > Date.now()
      ? quotation.valid_until
      : new Date(Date.now() + QUOTATION_VALIDITY_DAYS * 86_400_000).toISOString();

  // Build immutable version snapshot
  const clientSnapshot = {
    company_name: quotation.company_name,
    contact_name: quotation.recipient_name,
    contact_email: quotation.recipient_email,
    contact_phone: quotation.recipient_phone,
    billing_address: quotation.billing_address,
    city_state_pin: quotation.city_state_pin,
  };

  // Only selected lines are captured in the version snapshot
  const selectedLines = lines.filter((l) => l.is_selected);

  const financialSnapshot = {
    subtotal_paise: quotation.subtotal_paise,
    discount_paise: quotation.discount_paise,
    discount_label: quotation.discount_label,
    tax_paise: quotation.tax_paise,
    tax_label: quotation.tax_label,
    total_payable_paise: quotation.total_payable_paise,
    milestone1_paise: quotation.milestone_1_paise,
    milestone2_paise: quotation.milestone_2_paise,
  };

  const contentHash = crypto
    .createHash("sha256")
    .update(
      JSON.stringify({
        id: quotation.id,
        ref: quotation.quotation_ref,
        version: nextVersionNumber,
        client: clientSnapshot,
        financial: financialSnapshot,
        lines: selectedLines,
        timestamp: new Date().toISOString(),
      })
    )
    .digest("hex");

  // 1. Insert immutable version record
  const { data: versionData, error: versionError } = await supabaseAdmin
    .from("quotation_versions")
    .insert({
      quotation_id: quotation.id,
      version_number: nextVersionNumber,
      secure_token: secureToken,
      client_snapshot: clientSnapshot,
      deliverables_snapshot: selectedLines.flatMap((l) => l.deliverables || []),
      lines_snapshot: selectedLines,
      financial_snapshot: financialSnapshot,
      content_hash: contentHash,
      status: "published",
      approved_by: adminUserId,
      published_at: new Date().toISOString(),
      valid_until: validUntil,
    })
    .select()
    .single();

  if (versionError || !versionData) {
    console.error("[quotations-db] publishQuotation version error:", versionError);
    throw new Error(versionError?.message || "Failed to create immutable version snapshot");
  }

  // 2. Link draft line items to the new version
  const { error: linkError } = await supabaseAdmin
    .from("quotation_line_items")
    .update({ version_id: versionData.id })
    .eq("quotation_id", quotation.id);
  if (linkError) throw new Error("The services could not be linked to the new version. Please try again.");

  // 3. Update quotation status to 'published'
  const { data: updatedQuoteData, error: updateError } = await supabaseAdmin
    .from("quotations")
    .update({
      status: "published",
      secure_token: secureToken,
      token_hash: tokenHash,
      latest_version_number: nextVersionNumber,
      valid_until: validUntil,
      approved_by: adminUserId,
      published_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", quotation.id)
    .select()
    .single();

  if (updateError || !updatedQuoteData) {
    console.error("[quotations-db] publishQuotation update error:", updateError);
    throw new Error(updateError?.message || "Failed to update quotation to published");
  }

  await logQuotationAudit(
    quotation.id,
    "quotation_published",
    adminUserId,
    undefined,
    {
      version_id: versionData.id,
      version_number: nextVersionNumber,
      total_payable_paise: quotation.total_payable_paise,
    }
  );

  return mapDbRowToQuotation(updatedQuoteData);
}

export async function duplicateQuotation(
  id: string,
  adminUserId: string
): Promise<QuotationRecord> {
  const source = await getQuotationById(id);
  if (!source) {
    throw new Error(`Quotation with id "${id}" not found`);
  }

  const sourceLines = await getQuotationLineItems(id);
  const newRef = await generateQuotationRef();
  const secureToken = generateSecureToken();
  const tokenHash = crypto.createHash("sha256").update(secureToken).digest("hex");

  const payload = {
    quotation_ref: newRef,
    client_id: source.client_id,
    engagement_id: source.engagement_id,
    lead_id: source.lead_id,
    company_name: source.company_name,
    contact_name: source.recipient_name,
    contact_email: source.recipient_email,
    contact_phone: source.recipient_phone,
    project_title: `${source.project_title} (Copy)`,
    project_brief: source.project_brief,
    timeline_estimate: source.timeline_estimate,
    billing_address: Array.isArray(source.billing_address) ? source.billing_address.join(", ") : source.billing_address,
    city_state_pin: source.city_state_pin,
    status: "draft",
    delivery_state: "not_sent",
    subtotal_paise: source.subtotal_paise,
    discount_paise: source.discount_paise,
    discount_label: source.discount_label,
    tax_paise: source.tax_paise,
    total_payable_paise: source.total_payable_paise,
    milestone1_paise: source.milestone_1_paise,
    milestone2_paise: source.milestone_2_paise,
    currency: source.currency,
    secure_token: secureToken,
    token_hash: tokenHash,
    latest_version_number: 1,
    valid_until: new Date(Date.now() + QUOTATION_VALIDITY_DAYS * 86_400_000).toISOString(),
    internal_notes: `Copied from ${source.quotation_ref}`,
    created_by: adminUserId,
  };

  const { data, error } = await supabaseAdmin
    .from("quotations")
    .insert(payload)
    .select()
    .single();

  if (error || !data) {
    console.error("[quotations-db] duplicateQuotation error:", error);
    throw new Error(error?.message || "Failed to clone quotation draft");
  }

  const newQuote = mapDbRowToQuotation(data);

  if (sourceLines.length > 0) {
    const linesToClone: QuotationLineItemInput[] = sourceLines.map((l) => ({
      service_code: l.service_code,
      category_code: l.category_code,
      category_name: l.category_name,
      title: l.title,
      scope_summary: l.scope_summary,
      deliverables: l.deliverables,
      unit: l.unit,
      quantity: l.quantity,
      quoted_unit_price_paise: l.quoted_unit_price_paise,
      extended_amount_paise: l.extended_amount_paise,
      included_at_no_additional_charge: l.included_at_no_additional_charge,
      inclusion_rationale: l.inclusion_rationale,
      is_selected: l.is_selected,
      sort_order: l.sort_order,
    }));
    await saveQuotationLineItems(newQuote.id, linesToClone);
  }

  await logQuotationAudit(
    newQuote.id,
    "quotation_duplicated",
    adminUserId,
    undefined,
    { source_quotation_id: source.id, source_quotation_ref: source.quotation_ref }
  );

  return newQuote;
}

// ── 5. Coupon Engine & Validation ───────────────────────────────────────────

export async function validateCouponCode(
  code: string,
  subtotalPaise: number,
  clientId?: string
): Promise<{
  isValid: boolean;
  coupon?: QuotationCoupon;
  discountPaise: number;
  label: string;
  error?: string;
}> {
  const cleanCode = (code || "").trim().toUpperCase();
  if (!cleanCode) {
    return { isValid: false, discountPaise: 0, label: "", error: "Coupon code is required" };
  }

  if (!isAdminClientConfigured()) {
    return { isValid: false, discountPaise: 0, label: "", error: "Database not configured" };
  }

  try {
    const { data: couponRow, error } = await supabaseAdmin
      .from("quotation_coupons")
      .select("*")
      .eq("code", cleanCode)
      .maybeSingle();

    if (error || !couponRow) {
      return { isValid: false, discountPaise: 0, label: "", error: `Invalid coupon code "${cleanCode}"` };
    }

    const coupon = mapDbRowToCoupon(couponRow);

    const problem = couponProblem(coupon, subtotalPaise, clientId);
    if (problem) return { isValid: false, discountPaise: 0, label: "", error: problem };

    const { discountPaise, label } = calculateDiscount(subtotalPaise, coupon, 0);

    return {
      isValid: true,
      coupon,
      discountPaise,
      label,
    };
  } catch (err: any) {
    return {
      isValid: false,
      discountPaise: 0,
      label: "",
      error: err.message || "Failed to validate coupon",
    };
  }
}

export async function listCoupons(activeOnly?: boolean): Promise<QuotationCoupon[]> {
  if (!isAdminClientConfigured()) return [];

  try {
    let query = supabaseAdmin.from("quotation_coupons").select("*").order("created_at", { ascending: false });
    if (activeOnly) {
      query = query.eq("is_active", true);
    }
    const { data, error } = await query;
    if (error || !data) return [];
    return data.map(mapDbRowToCoupon);
  } catch (err) {
    console.error("[quotations-db] listCoupons error:", err);
    return [];
  }
}

export async function createCoupon(input: CreateCouponInput): Promise<QuotationCoupon> {
  if (!isAdminClientConfigured()) {
    throw new Error("Database service client is not configured.");
  }

  const isPercentage = input.discount_type === "percentage";
  const discountVal = isPercentage
    ? (input.discount_percentage ?? input.discount_value ?? 0)
    : (input.discount_paise ?? input.discount_value ?? 0);

  const payload = {
    code: input.code.trim().toUpperCase(),
    campaign_name: input.campaign_name.trim(),
    description: input.description || null,
    discount_type: isPercentage ? "percentage" : "fixed_amount",
    discount_value: discountVal,
    min_subtotal_paise: input.min_subtotal_paise ?? 0,
    max_discount_paise: input.max_discount_paise || null,
    applies_to_categories: input.applies_to_categories || [],
    applies_to_services: input.applies_to_services || [],
    allowed_client_ids: input.allowed_client_ids || [],
    max_redemptions: input.max_redemptions ?? 100,
    redemptions_count: 0,
    is_active: input.is_active !== false,
    is_stackable: Boolean(input.can_stack ?? input.is_stackable),
    starts_at: input.starts_at || new Date().toISOString(),
    expires_at: input.expires_at || null,
    created_by: input.created_by || null,
    approved_by: input.approved_by || null,
  };

  const { data, error } = await supabaseAdmin
    .from("quotation_coupons")
    .insert(payload)
    .select()
    .single();

  if (error || !data) {
    console.error("[quotations-db] createCoupon error:", error);
    throw new Error(error?.message || "Failed to create promotional coupon");
  }

  return mapDbRowToCoupon(data);
}

export async function toggleCouponStatus(id: string, isActive: boolean): Promise<QuotationCoupon> {
  if (isActive) {
    const { data: row } = await supabaseAdmin.from("quotation_coupons").select("*").eq("id", id).maybeSingle();
    if (!row) throw new Error("This coupon was not found.");
    if (!couponHasDiscount(mapDbRowToCoupon(row))) throw new Error(`Set a discount for ${row.code} before you switch it on.`);
  }
  const { data, error } = await supabaseAdmin
    .from("quotation_coupons")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to update coupon status");
  }

  return mapDbRowToCoupon(data);
}

// ── 6. Client Revisions & Formal Acceptance ──────────────────────────────────

export async function submitQuotationRevisionRequest(
  quotationId: string,
  requester: { name: string; email: string; notes: string }
): Promise<{ success: boolean; requestId?: string; error?: string }> {
  if (!isAdminClientConfigured()) {
    return { success: false, error: "Database client unavailable" };
  }

  const quotation = await getQuotationById(quotationId);
  if (!quotation) {
    return { success: false, error: "Quotation not found" };
  }

  const { data, error } = await supabaseAdmin.rpc("request_quotation_revision_v6", {
    p_secure_token: quotation.secure_token || "",
    p_requester_name: requester.name,
    p_requester_email: requester.email,
    p_notes: requester.notes,
  });
  if (error || !data) {
    console.error("[quotations-db] revision request:", error?.message);
    return { success: false, error: "Your notes could not be saved. Please try again." };
  }
  if (!data.success) return { success: false, error: data.message || "Your notes could not be saved. Please try again." };
  return { success: true, requestId: data.request_id };
}

export async function acceptQuotation(input: {
  quotationId: string;
  secureToken: string;
  clientName: string;
  clientEmail: string;
  clientDesignation?: string;
  clientCompany?: string;
  /** The total the client saw. The database refuses the acceptance when it is not the saved total. */
  expectedTotalPaise: number;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{
  success: boolean;
  quotationId?: string;
  quotationRef?: string;
  acceptanceId?: string;
  alreadyAccepted?: boolean;
  message?: string;
  error?: string;
}> {
  if (!isAdminClientConfigured()) {
    return { success: false, error: "Database client unavailable" };
  }

  // One database function checks the status, the date and the total, and records everything together.
  const { data, error } = await supabaseAdmin.rpc("accept_quotation_v6", {
    p_secure_token: input.secureToken,
    p_signer_name: input.clientName,
    p_signer_email: input.clientEmail,
    p_signer_title: input.clientDesignation || "Authorized Signatory",
    p_signer_company: input.clientCompany || "",
    p_expected_total_paise: input.expectedTotalPaise,
    p_client_ip: input.ipAddress || null,
    p_user_agent: input.userAgent || null,
  });
  if (error || !data) {
    console.error("[quotations-db] acceptance:", error?.message);
    return { success: false, error: "Your acceptance could not be saved. Please try again." };
  }
  if (!data.success) {
    const plain: Record<string, string> = {
      PRICE_MISMATCH: "The total of this quotation has changed. Please reload the page and check it again.",
      QUOTATION_EXPIRED: "This quotation has expired. Please ask us for a new one.",
      INVALID_STATUS: "This quotation cannot be accepted right now. We may be preparing a new version for you.",
    };
    return { success: false, error: plain[data.error] || data.message || "Your acceptance could not be saved. Please try again." };
  }
  return {
    success: true,
    quotationId: data.quotation_id,
    quotationRef: data.quotation_ref,
    acceptanceId: data.acceptance_id,
    alreadyAccepted: Boolean(data.already_accepted),
  };
}

// ── 7. Audit & Version Logs ──────────────────────────────────────────────────

export async function logQuotationAudit(
  quotationId: string,
  action: string,
  actorId?: string,
  actorEmail?: string,
  details?: any,
  ipAddress?: string
): Promise<void> {
  if (!quotationId || !isAdminClientConfigured()) return;

  try {
    await supabaseAdmin.from("quotation_audit_logs").insert({
      quotation_id: quotationId,
      action,
      actor_id: actorId || null,
      actor_email: actorEmail || null,
      details: details || {},
      ip_address: ipAddress || null,
    });
  } catch (err) {
    // Non-throwing audit logger
    console.warn("[quotations-db] logQuotationAudit error:", err);
  }
}

export async function getQuotationAuditLogs(
  quotationId: string
): Promise<QuotationAuditLog[]> {
  if (!quotationId || !isAdminClientConfigured()) return [];

  try {
    const { data, error } = await supabaseAdmin
      .from("quotation_audit_logs")
      .select("*")
      .eq("quotation_id", quotationId)
      .order("created_at", { ascending: false });

    if (error || !data) return [];
    return data.map((row) => ({
      id: row.id,
      quotation_id: row.quotation_id,
      action: row.action,
      actor_id: row.actor_id ?? null,
      actor_email: row.actor_email ?? null,
      details: row.details || {},
      ip_address: row.ip_address ?? null,
      created_at: row.created_at,
    }));
  } catch (err) {
    console.error("[quotations-db] getQuotationAuditLogs error:", err);
    return [];
  }
}

export async function getQuotationVersions(
  quotationId: string
): Promise<QuotationVersion[]> {
  if (!quotationId || !isAdminClientConfigured()) return [];

  try {
    const { data, error } = await supabaseAdmin
      .from("quotation_versions")
      .select("*")
      .eq("quotation_id", quotationId)
      .order("version_number", { ascending: false });

    if (error || !data) return [];
    return data.map(mapDbRowToVersion);
  } catch (err) {
    console.error("[quotations-db] getQuotationVersions error:", err);
    return [];
  }
}

import "server-only";
import crypto from "crypto";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { resolveCatalogItem, type PurchasePurpose } from "@/config/catalog";
import { createPaymentOrder, ensureCashfreeCheckout } from "./checkout";
import { isCashfreeConfigured } from "./cashfree";

const GSTIN = /^[0-9]{2}[A-Z0-9]{10}[0-9A-Z]{3}$/;

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(254),
  phone: z
    .string()
    .trim()
    .min(10, "Please enter a valid phone number")
    .max(20)
    .regex(/^[+0-9 ()-]+$/, "Please enter a valid phone number"),
  company: z.string().trim().max(160).optional().or(z.literal("")),
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(GSTIN, "GSTIN must be 15 characters, for example 33ABCDE1234F1Z5")
    .optional()
    .or(z.literal("")),
});

export const billingSchema = z
  .object({
    address: z.string().trim().max(300).optional(),
    city: z.string().trim().max(80).optional(),
    state: z.string().trim().max(80).optional(),
    postalCode: z.string().trim().max(12).optional(),
  })
  .default({});

export const requirementsSchema = z
  .object({
    summary: z.string().trim().max(3000).optional(),
    timeline: z.string().trim().max(120).optional(),
    siteUrl: z.string().trim().max(300).optional(),
    stack: z.string().trim().max(300).optional(),
    accessContact: z.string().trim().max(300).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .default({});

export type CheckoutCustomer = z.infer<typeof customerSchema>;

/** Optional Maintenance & Care plan bought together with a service starting plan. */
export const maintenanceAddonSchema = z.object({
  tier: z.enum(["essential", "growth", "priority"]),
  cycle: z.enum(["monthly", "annual"]),
});
export type MaintenanceAddon = z.infer<typeof maintenanceAddonSchema>;

export class CheckoutError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

export interface StartCheckoutInput {
  purpose: PurchasePurpose;
  slug: string;
  tier?: "essential" | "growth" | "priority";
  cycle?: "monthly" | "annual";
  paymentToken?: string;
  /** Only valid with purpose "service_starter". Priced on the server. */
  maintenanceAddon?: MaintenanceAddon;
  customer: CheckoutCustomer;
  billing?: z.infer<typeof billingSchema>;
  requirements?: z.infer<typeof requirementsSchema>;
  bookingId?: string;
  /** contact_leads row for a paid project enquiry. */
  leadId?: string;
  /** Signed-in buyer, so the order shows on their profile. Set by the server, never by the client. */
  userId?: string | null;
  ip?: string;
}

export interface StartCheckoutResult {
  orderReference: string;
  paymentSessionId: string;
  mode: "sandbox" | "production";
  totalPaise: number;
}

/** Price the item on the server, record the order and open a Cashfree session. */
export async function startCheckout(input: StartCheckoutInput): Promise<StartCheckoutResult> {
  if (!isCashfreeConfigured()) {
    throw new CheckoutError("Online payments are being set up. Please book a consultation or contact us.", 503);
  }

  let priced: { name: string; basePaise: number; gstPaise: number; totalPaise: number; slug: string };
  let paymentRequestId: string | undefined;
  let clientId: string | undefined;
  let engagementId: string | undefined;
  let creditPaise = 0;

  if (input.purpose === "quotation_milestone") {
    const { data: req } = await supabaseAdmin
      .from("engagement_payment_requests")
      .select("id, client_id, engagement_id, milestone_title, total_payable_paise, cgst_paise, sgst_paise, igst_paise, discount_paise, status, expires_at")
      .eq("secure_token", input.paymentToken ?? "")
      .maybeSingle();
    if (!req) throw new CheckoutError("This payment link is not valid.", 404);
    if (req.status === "approved") throw new CheckoutError("This milestone is already paid.", 409);
    if (["cancelled", "rejected"].includes(req.status)) throw new CheckoutError("This payment link is no longer active.", 410);
    if (new Date(req.expires_at).getTime() < Date.now()) throw new CheckoutError("This payment link has expired. Please ask us for a new one.", 410);
    if (req.engagement_id) {
      const { data: project, error } = await supabaseAdmin.from("client_engagements").select("status").eq("id", req.engagement_id).maybeSingle();
      if (error) throw new CheckoutError("The payment could not be opened. Please try again in a minute.", 503);
      if (project?.status === "cancelled") throw new CheckoutError("This project was cancelled. There is nothing to pay.", 410);
    }
    const gst = Number(req.cgst_paise) + Number(req.sgst_paise) + Number(req.igst_paise);
    const total = Number(req.total_payable_paise);
    priced = { name: req.milestone_title, basePaise: total - gst, gstPaise: gst, totalPaise: total, slug: `payment-request-${req.id}` };
    paymentRequestId = req.id;
    clientId = req.client_id ?? undefined;
    engagementId = req.engagement_id ?? undefined;
    // The paid enquiry stands on the invoice as its own line.
    creditPaise = Number(req.discount_paise ?? 0);
  } else {
    const item = resolveCatalogItem(input.purpose, input.slug, { tier: input.tier, cycle: input.cycle });
    if (!item) throw new CheckoutError("This plan is not available for online payment.", 404);
    priced = { name: item.name, basePaise: item.basePaise, gstPaise: item.gstPaise, totalPaise: item.totalPaise, slug: item.slug };
  }

  // Optional maintenance plan added at checkout: first period is paid together with the starting plan.
  let addon: { tier: string; cycle: string; name: string; basePaise: number; gstPaise: number; totalPaise: number } | null = null;
  if (input.maintenanceAddon) {
    if (input.purpose !== "service_starter") {
      throw new CheckoutError("A maintenance plan can only be added to a service starting plan.", 400);
    }
    const m = resolveCatalogItem("maintenance", input.slug, { tier: input.maintenanceAddon.tier, cycle: input.maintenanceAddon.cycle });
    if (!m) throw new CheckoutError("This maintenance plan is not available.", 404);
    addon = { tier: input.maintenanceAddon.tier, cycle: input.maintenanceAddon.cycle, name: m.name, basePaise: m.basePaise, gstPaise: m.gstPaise, totalPaise: m.totalPaise };
    priced = {
      ...priced,
      name: `${priced.name} + ${m.name}`,
      basePaise: priced.basePaise + m.basePaise,
      gstPaise: priced.gstPaise + m.gstPaise,
      totalPaise: priced.totalPaise + m.totalPaise,
    };
  }

  const order = await createPaymentOrder({
    purpose: input.purpose,
    itemSlug: priced.slug,
    itemName: priced.name,
    itemOptions: { tier: input.tier ?? null, cycle: input.cycle ?? null, ...(addon ? { maintenanceAddon: addon } : {}), ...(creditPaise > 0 ? { creditPaise } : {}), ...(input.leadId ? { leadId: input.leadId } : {}), ...(input.userId ? { userId: input.userId } : {}) },
    basePaise: priced.basePaise,
    gstPaise: priced.gstPaise,
    totalPaise: priced.totalPaise,
    customer: {
      name: input.customer.name,
      email: input.customer.email,
      phone: input.customer.phone,
      company: input.customer.company || undefined,
      gstin: input.customer.gstin || undefined,
    },
    billing: input.billing,
    requirements: input.requirements,
    links: { bookingId: input.bookingId, paymentRequestId, clientId, engagementId },
    ipHash: input.ip ? crypto.createHash("sha256").update(input.ip).digest("hex").slice(0, 32) : undefined,
  });

  const { paymentSessionId } = await ensureCashfreeCheckout(order);
  const { getCashfreeMode } = await import("./cashfree");
  return { orderReference: order.order_reference, paymentSessionId, mode: getCashfreeMode(), totalPaise: order.total_paise };
}

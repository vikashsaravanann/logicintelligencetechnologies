import { inBackground } from "@/lib/ops/background";
import { GST_REGISTERED, INVOICE_TITLE } from "@/config/tax";
/**
 * Post-payment fulfilment. Runs exactly once per order: settleCashfreePayment
 * only calls it from the request that flipped the order to "paid".
 *
 * 1. Issue the GST tax invoice + payment receipt (PDF, stored, hashed).
 * 2. Email both PDFs to the client and alert the LIT admin inbox.
 * 3. Purpose-specific follow-up: confirm the booking, open the engagement and
 *    client portal, or mark the quotation milestone paid.
 */

import "server-only";
import React from "react";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { DOCUMENTS_BUCKET } from "@/lib/documents/storage";
import {
  generatePaymentReceiptPdf,
  generateTaxInvoicePdf,
  type PaymentReceiptData,
  type TaxInvoiceData,
} from "@/lib/pdf/invoice-receipt-generator";
import { sendEmail } from "@/lib/email/send-email";
import { getLeadNotificationRecipients } from "@/lib/email/recipients";
import { formatPaise, type PurchasePurpose } from "@/config/catalog";
import OrderPaidEmail from "@/emails/order-paid-email";
import AdminNewOrderEmail from "@/emails/admin-new-order-email";
import { siteUrl, type PaymentOrderRow } from "./checkout";

export const PURPOSE_LABELS: Record<PurchasePurpose, string> = {
  consultation: "Paid consultation (₹49)",
  service_starter: "Service starting plan",
  maintenance: "Maintenance & Care plan",
  agent_plan: "AI Agent plan",
  voice_plan: "AI Voice Agent plan",
  chatbot_channel: "AI chatbot channel",
  healthcare_plan: "Health Care plan",
  quotation_milestone: "Project payment",
  project_enquiry: "Project enquiry review (₹199)",
  logic_plan: "Logic Super Intelligence plan",
  wallet_topup: "Logic Console API credits",
  website_repair: "Website repair",
  custom_payment: "Payment page",
};

const TN_STATE_CODE = "33";

export interface OrderMaintenanceAddon {
  tier: string;
  cycle: string;
  name: string;
  basePaise: number;
  gstPaise: number;
  totalPaise: number;
}

/** The maintenance plan added at checkout, if any. */
export function maintenanceAddonOf(order: Pick<PaymentOrderRow, "item_options">): OrderMaintenanceAddon | null {
  const a = (order.item_options as { maintenanceAddon?: OrderMaintenanceAddon } | null)?.maintenanceAddon;
  return a && typeof a.basePaise === "number" ? a : null;
}

export async function fulfilPaidOrder(order: PaymentOrderRow): Promise<void> {
  const docs = await issueOrderDocuments(order);
  const followUp = await runPurposeFollowUp(order, docs);

  await sendClientConfirmation(order, docs, followUp);
  await sendAdminAlert(order);
  // Copy the invoice and receipt PDFs to the founder's Google Drive (if connected).
  const { archivePaymentDocs } = await import("@/lib/google/drive");
  await archivePaymentDocs(docs, order.company_name || order.customer_name).catch(() => undefined);

  // The client has the documents by email. If they could not be filed, the nightly check does this again.
  if (docs.notFiled) throw new Error(`The invoice and receipt were sent but not filed: ${docs.notFiled}`);
  await must(supabaseAdmin
    .from("payment_orders")
    .update({ fulfilled_at: new Date().toISOString(), fulfilment_error: null })
    .eq("id", order.id));
}

// ---------------------------------------------------------------------------
// 1. Invoice + receipt
// ---------------------------------------------------------------------------

interface IssuedDocs {
  invoiceNumber: string;
  receiptNumber: string;
  invoiceBytes: Uint8Array;
  receiptBytes: Uint8Array;
  invoiceId: string | null;
  receiptId: string | null;
  /** Why the documents are not in the client's document list yet. */
  notFiled: string | null;
}

async function issueOrderDocuments(order: PaymentOrderRow): Promise<IssuedDocs> {
  const now = new Date(order.paid_at ?? Date.now());
  const year = now.getFullYear();
  const suffix = order.order_reference.slice(-8);
  const invoiceNumber = `LIT-INV-${year}-${suffix}`;
  const receiptNumber = `LIT-REC-${year}-${suffix}`;
  const dateLabel = now.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  const billing = order.billing as { address?: string; city?: string; state?: string; postalCode?: string };
  const interstate = !!order.gstin && !order.gstin.startsWith(TN_STATE_CODE);
  const subtotal = order.base_paise / 100;
  const gst = order.gst_paise / 100;
  const total = order.total_paise / 100;
  const half = Math.round((order.gst_paise / 2)) / 100;

  const client = {
    legalName: order.company_name || order.customer_name,
    attentionName: order.company_name ? `${order.customer_name} (${order.company_name})` : order.customer_name,
    billingAddress: [billing.address, [billing.city, billing.state, billing.postalCode].filter(Boolean).join(", ")]
      .filter((l): l is string => !!l && l.trim().length > 0),
    email: order.customer_email,
    phone: order.customer_phone,
    gstin: order.gstin ?? undefined,
  };
  if (client.billingAddress.length === 0) client.billingAddress = ["Address not provided"];

  // A maintenance plan bought with a starting plan is shown as its own invoice line.
  const addon = maintenanceAddonOf(order);
  const credit = Number((order.item_options as { creditPaise?: number } | null)?.creditPaise ?? 0);
  const rate = GST_REGISTERED ? 18 : 0;
  const items = credit > 0
    ? [
        { description: order.item_name, quantity: 1, unitPrice: (order.base_paise + credit) / 100, taxRatePercent: rate, amount: (order.base_paise + credit) / 100 },
        { description: "Your paid enquiry, taken off", quantity: 1, unitPrice: -credit / 100, taxRatePercent: rate, amount: -credit / 100 },
      ]
    : addon
    ? [
        {
          description: order.item_name.replace(` + ${addon.name}`, ""),
          quantity: 1,
          unitPrice: (order.base_paise - addon.basePaise) / 100,
          taxRatePercent: GST_REGISTERED ? 18 : 0,
          amount: (order.base_paise - addon.basePaise) / 100,
        },
        { description: `${addon.name} (first ${addon.cycle === "annual" ? "year" : "month"})`, quantity: 1, unitPrice: addon.basePaise / 100, taxRatePercent: GST_REGISTERED ? 18 : 0, amount: addon.basePaise / 100 },
      ]
    : [{ description: order.item_name, quantity: 1, unitPrice: subtotal, taxRatePercent: GST_REGISTERED ? 18 : 0, amount: subtotal }];
  const tax = interstate
    ? { taxType: "INTER_STATE" as const, cgstAmount: 0, sgstAmount: 0, igstAmount: gst }
    : { taxType: "INTRA_STATE" as const, cgstAmount: half, sgstAmount: gst - half, igstAmount: 0 };

  const invoiceData: TaxInvoiceData = {
    invoiceNumber,
    dateIssued: dateLabel,
    dueDate: dateLabel,
    placeOfSupply: interstate ? `State code ${order.gstin?.slice(0, 2)}` : "Tamil Nadu (Code 33)",
    milestoneRef: order.order_reference,
    client,
    items,
    ...tax,
    taxRatePercent: GST_REGISTERED ? 18 : 0,
    subtotal,
    totalTaxAmount: gst,
    totalPayable: total,
    status: "paid",
    amountPaid: total,
    amountDue: 0,
    notes: `Paid online · Payment ID ${order.cashfree_payment_id ?? "—"} · Order ${order.order_reference}`,
  };

  const receiptData: PaymentReceiptData = {
    receiptNumber,
    invoiceNumber,
    datePaid: dateLabel,
    placeOfSupply: invoiceData.placeOfSupply,
    milestoneRef: order.order_reference,
    client,
    items,
    ...tax,
    taxRatePercent: GST_REGISTERED ? 18 : 0,
    subtotal,
    totalTaxAmount: gst,
    totalAmount: total,
    amountPaid: total,
    remainingBalance: 0,
    paymentHistory: [
      {
        paymentMethod: `Online${order.payment_method ? ` (${order.payment_method})` : ""}`,
        paymentDate: dateLabel,
        utrReference: order.cashfree_payment_id ?? order.order_reference,
        receivingBankRef: "Online payment",
        amountPaid: total,
        receiptNumber,
      },
    ],
    notes: `Official payment receipt for order ${order.order_reference}.`,
  };

  const [invoicePdf, receiptPdf] = await Promise.all([
    generateTaxInvoicePdf(invoiceData),
    generatePaymentReceiptPdf(receiptData),
  ]);

  const invoicePath = `financial-docs/orders/${order.id}/${invoiceNumber}.pdf`;
  const receiptPath = `financial-docs/orders/${order.id}/${receiptNumber}.pdf`;
  const uploads = await Promise.all([
    supabaseAdmin.storage.from(DOCUMENTS_BUCKET).upload(invoicePath, invoicePdf.buffer, { contentType: "application/pdf", upsert: true }),
    supabaseAdmin.storage.from(DOCUMENTS_BUCKET).upload(receiptPath, receiptPdf.buffer, { contentType: "application/pdf", upsert: true }),
  ]);

  const row = (docType: "invoice" | "receipt", number: string, path: string, pdf: { sha256: string; bytes: Uint8Array }) => ({
    payment_order_id: order.id,
    payment_request_id: order.payment_request_id,
    doc_type: docType,
    document_number: number,
    title: `${docType === "invoice" ? INVOICE_TITLE : "Payment Receipt"} - ${order.item_name}`,
    storage_path: path,
    sha256_hash: pdf.sha256,
    byte_size: pdf.bytes.length,
    client_id: order.client_id,
    status: "issued",
    issued_at: now.toISOString(),
  });

  const { data: inserted, error: listError } = await supabaseAdmin
    .from("financial_documents")
    .upsert(
      [row("invoice", invoiceNumber, invoicePath, invoicePdf), row("receipt", receiptNumber, receiptPath, receiptPdf)],
      { onConflict: "document_number" }
    )
    .select("id, doc_type");

  const invoiceId = inserted?.find((d) => d.doc_type === "invoice")?.id ?? null;
  const receiptId = inserted?.find((d) => d.doc_type === "receipt")?.id ?? null;
  const { error: linkError } = await supabaseAdmin.from("payment_orders").update({ invoice_id: invoiceId, receipt_id: receiptId }).eq("id", order.id);
  const notFiled = (uploads.find((upload) => upload.error)?.error ?? listError ?? linkError)?.message ?? null;

  return { invoiceNumber, receiptNumber, invoiceBytes: invoicePdf.bytes, receiptBytes: receiptPdf.bytes, invoiceId, receiptId, notFiled };
}

// ---------------------------------------------------------------------------
// 2. Purpose follow-up
// ---------------------------------------------------------------------------

interface FollowUp {
  nextSteps: string;
  actionLabel?: string;
  actionUrl?: string;
}

async function runPurposeFollowUp(order: PaymentOrderRow, docs: IssuedDocs): Promise<FollowUp> {
  const base = siteUrl();
  switch (order.purpose) {
    case "consultation": {
      if (order.booking_id) {
        // Not when this runs again: the slot may be confirmed by now.
        await must(supabaseAdmin
          .from("bookings")
          .update({ status: "Pending", updated_at: new Date().toISOString() })
          .eq("id", order.booking_id)
          .neq("status", "Scheduled"));
      }
      const { recordOrderPayment } = await import("@/lib/orders/service");
      await recordOrderPayment(order);
      return {
        nextSteps:
          "Your consultation fee is paid. We will confirm your slot and send the Google Meet invitation shortly. After the call we send a written quotation with a secure payment link.",
      };
    }

    case "website_repair":
    case "custom_payment": {
      const { recordOrderPayment } = await import("@/lib/orders/service");
      return (await recordOrderPayment(order)) ?? { nextSteps: "Your payment is recorded. We contact you about the next step within one business day." };
    }

    case "project_enquiry": {
      const leadId = (order.item_options as { leadId?: string } | null)?.leadId;
      if (leadId) {
        await must(supabaseAdmin
          .from("contact_leads")
          .update({ payment_status: "paid", payment_order_id: order.id })
          .eq("id", leadId));
      }
      const project = await openEnquiryProject(order, leadId);
      return project
        ? { nextSteps: "Your project is open, and what you wrote is filled in already. Please look at it once and send it. Then you get the quotation. The ₹199 are taken off your first payment.", actionLabel: "Open my project", actionUrl: project }
        : { nextSteps: "Thank you. We read your enquiry and answer you within one business day. The ₹199 are taken off your first payment if you go ahead." };
    }

    case "quotation_milestone": {
      if (order.payment_request_id) {
        const req = await must(supabaseAdmin
          .from("engagement_payment_requests")
          .update({ status: "approved", invoice_id: docs.invoiceId, receipt_id: docs.receiptId, updated_at: new Date().toISOString() })
          .eq("id", order.payment_request_id)
          .select("engagement_id, stage_number")
          .maybeSingle());
        if (req?.engagement_id) {
          const eng = await must(supabaseAdmin
            .from("client_engagements")
            .select("id, engagement_ref, contact_email")
            .eq("id", req.engagement_id)
            .maybeSingle());
          if (eng?.engagement_ref) {
            const [{ reconcileEngagementStagePayment }, { stageOfRequest }, { enterUrl }] = await Promise.all([import("@/lib/projects/paid"), import("./stage-requests"), import("@/lib/projects/enter")]);
            const stageKey = stageOfRequest(req.stage_number), first = stageKey === "initial-invoice";
            const recorded = await reconcileEngagementStagePayment({
              engagementRef: eng.engagement_ref,
              stageKey,
              actorName: "Online payment (automatic)",
              reconciliationNotes: `Paid online. Order ${order.order_reference}, payment ${order.cashfree_payment_id}.`,
              receivedPaise: order.total_paise,
              transactionRef: order.cashfree_payment_id ?? order.order_reference,
              issuedDocuments: { invoiceNumber: docs.invoiceNumber, receiptNumber: docs.receiptNumber },
            });
            if (!recorded.success) throw new Error(`Project step not opened for ${eng.engagement_ref}: ${recorded.error}`);
            return {
              nextSteps: first ? "Your project has started. The next step is the onboarding: your contact person, your texts and pictures, and the access." : "Everything is paid. The handover is open: it shows what belongs to you now.",
              actionLabel: "Open my project",
              actionUrl: enterUrl(eng, first ? "onboarding" : "handover"),
            };
          }
        }
      }
      return { nextSteps: "Your payment is recorded. We write to you about the next step within one business day." };
    }

    case "wallet_topup": {
      const userId = (order.item_options as { userId?: string } | null)?.userId;
      if (!userId) return { nextSteps: "Your payment is recorded. Our team will add the credits to your Logic Console wallet shortly." };
      const { data, error } = await supabaseAdmin.rpc("credit_wallet_topup", {
        p_user_id: userId,
        p_amount_paise: order.base_paise,
        p_idempotency_key: `topup:${order.id}`,
        p_description: `Wallet top-up · ${order.order_reference}`,
        p_metadata: { order_id: order.id, order_reference: order.order_reference },
      });
      const row = Array.isArray(data) ? data[0] : data;
      if (error || !row?.ok) throw new Error(`wallet credit failed for ${order.order_reference}: ${error?.message ?? row?.error_code ?? "unknown"}`);
      return { nextSteps: "Your credits are in your Logic Console wallet. They are used for API calls after your plan's API allowance." };
    }

    case "logic_plan": {
      const { activateLogicPlan } = await import("@/lib/logic/plans");
      const until = await activateLogicPlan(order);
      const userId = (order.item_options as { userId?: string } | null)?.userId;
      if (userId) {
        inBackground(async () => {
          try {
            const { redis } = await import("@/lib/ai/redis");
            if (redis) {
              const keys = await redis.keys(`user:${userId}:session_tokens:*`);
              if (keys.length) await redis.del(...keys);
            }
          } catch {
            /* non-blocking quota clear */
          }
          try {
            const { dispatchUserNotification } = await import("@/lib/notifications/dispatch");
            await dispatchUserNotification({
              userId,
              email: order.customer_email,
              category: "billing_quota",
              title: `${order.item_name} Plan Activated`,
              body: until
                ? `Welcome to ${order.item_name}. Expanded limits and Logic Apex 1.0 are active until ${until}.`
                : `Welcome to ${order.item_name}. Your expanded limits are now live.`,
              href: "/logic/new?activated=1",
            });
          } catch {
            /* ignore notification dispatch failure */
          }
        });
      }
      return {
        nextSteps: until
          ? `Your Logic Super Intelligence plan is active until ${until}. Your expanded token limits and models apply straight away.`
          : "Your Logic Super Intelligence plan payment is recorded. We will activate it shortly; reply to this email if it is not active within an hour.",
        actionLabel: "Open Logic Super Intelligence",
        actionUrl: `${base}/logic/new?activated=1`,
      };
    }

    case "maintenance": {
      return {
        nextSteps:
          "Your Maintenance & Care plan is active. Our support team will review the access details you shared and confirm your first monthly health check within two business days.",
      };
    }

    default: {
      // Starting plans and product plans open a tracked engagement with a client portal.
      const project = await openEngagementForOrder(order);
      const addon = maintenanceAddonOf(order);
      return {
        nextSteps:
          "Your project is open. The next step is the onboarding: your contact person, your texts and pictures, and the access. Then you see the plan of the work and we start." +
          (addon ? ` Your ${addon.name} plan starts on the day we hand over your project.` : ""),
        actionLabel: "Open my project",
        actionUrl: (await import("@/lib/projects/enter")).enterUrl(project, "onboarding"),
      };
    }
  }
}

/** A paid enquiry about a website, a shop, an app or software opens its project by itself, with the text of the enquiry. Returns the address for the button in the email. */
async function openEnquiryProject(order: PaymentOrderRow, leadId: string | undefined): Promise<string | null> {
  const lead = leadId ? ((await must(supabaseAdmin.from("contact_leads").select("project_type, message, company, timeline").eq("id", leadId).maybeSingle())) as { project_type: string | null; message: string | null; company: string | null; timeline: string | null } | null) : null;
  const { kindOfEnquiry } = await import("@/lib/projects/answers");
  const wanted = kindOfEnquiry(lead?.project_type);
  if (!wanted) return null;
  const { openProject } = await import("@/lib/projects/open");
  const said = (order.requirements as { summary?: string; timeline?: string } | null) ?? {};
  // Our own notes stand below the text of the client ("Phone: …").
  const what = (lead?.message ?? said.summary ?? "").split(/\n(?=(?:Phone|Budget|Timeline|Type|Links): )/)[0].trim();
  const r = await openProject({
    name: order.customer_name, business: order.company_name ?? lead?.company, email: order.customer_email, phone: order.customer_phone, kind: wanted, source: "form",
    wish: { ...(what ? { what } : {}), ...(lead?.timeline ?? said.timeline ? { timeline: lead?.timeline ?? said.timeline } : {}) },
    // The email with the invoice has the button into the project already.
    quiet: true,
  });
  if (!r.ok) throw new Error(`The project of the paid enquiry could not be opened: ${r.error}`);
  // The enquiry belongs to this project: its ₹199 are taken off the first half.
  await must(supabaseAdmin.from("payment_orders").update({ engagement_id: r.id }).eq("id", order.id).is("engagement_id", null));
  return (await import("@/lib/projects/enter")).enterUrl({ id: r.id, contact_email: order.customer_email }, "checklist");
}

/** A plan that was paid in full on our website: the project starts at the onboarding, and there is no second payment. */
async function openEngagementForOrder(order: PaymentOrderRow): Promise<{ id: string; contact_email: string }> {
  type Row = { id: string; contact_email: string; metadata: Record<string, unknown> | null };
  const read = async (id: string) => (await must(supabaseAdmin.from("client_engagements").select("id, contact_email, metadata").eq("id", id).single())) as Row;
  // An earlier run created the project and was cut off after that. It is finished, never created twice.
  const engagement = order.engagement_id ? await read(order.engagement_id) : await createEngagementForOrder(order);
  const now = new Date().toISOString(), metadata = engagement.metadata ?? {};
  // Once the client has started, the steps belong to the project team.
  if (metadata.paid_in_full !== true) {
    const steps = (keys: string[], status: string, done: boolean) =>
      must(supabaseAdmin.from("engagement_stages").update({ status, unlocked_at: now, updated_at: now, ...(done ? { completed_at: now, approved_at: now } : {}) }).eq("engagement_id", engagement.id).in("stage_key", keys));
    await steps(["checklist", "proposal", "sow"], "not_applicable", true);
    await steps(["initial-invoice", "final-payment"], "paid", true);
    await steps(["onboarding"], "available", false);
    await must(supabaseAdmin.from("client_engagements").update({ current_stage: "onboarding", metadata: { ...metadata, paid_in_full: true }, updated_at: now }).eq("id", engagement.id));
  }
  return engagement;
}

async function createEngagementForOrder(order: PaymentOrderRow) {
  const [{ createEngagement }, { getStarterPlan }] = await Promise.all([import("@/lib/engagements/db"), import("@/config/catalog")]);
  const requirements = order.requirements as { summary?: string; timeline?: string }, plan = getStarterPlan(order.item_slug);
  const result = await createEngagement({
    companyName: order.company_name || order.customer_name,
    contactName: order.customer_name,
    contactEmail: order.customer_email,
    contactPhone: order.customer_phone,
    projectTitle: order.item_name,
    notes: [`Online order ${order.order_reference}`, requirements.summary, requirements.timeline && `Timeline: ${requirements.timeline}`].filter(Boolean).join("\n"),
    metadata: { created_via: "online_checkout", payment_order: order.order_reference, scope: [{ title: plan?.name ?? order.item_name, deliverables: plan?.baselineScope ?? [] }] },
  });
  if (!result.success) throw new Error(`The project could not be created: ${result.error}`);
  // Remembered at once, so that a second run finds it.
  await must(supabaseAdmin.from("payment_orders").update({ engagement_id: result.engagement.id }).eq("id", order.id));
  return result.engagement;
}

// ---------------------------------------------------------------------------
// 3. Emails
// ---------------------------------------------------------------------------

async function sendClientConfirmation(order: PaymentOrderRow, docs: IssuedDocs, followUp: FollowUp): Promise<void> {
  const paidOn = new Date(order.paid_at ?? Date.now()).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
  await sendEmail({
    to: order.customer_email,
    subject: `Payment received — ${order.item_name} (${docs.invoiceNumber})`,
    from: "hello",
    category: "transactional",
    templateKey: "order-paid",
    idempotencyKey: `order-paid:${order.id}`,
    attachments: [
      { filename: `${docs.invoiceNumber}.pdf`, content: Buffer.from(docs.invoiceBytes), contentType: "application/pdf" },
      { filename: `${docs.receiptNumber}.pdf`, content: Buffer.from(docs.receiptBytes), contentType: "application/pdf" },
    ],
    react: React.createElement(OrderPaidEmail, {
      recipientName: order.customer_name,
      orderReference: order.order_reference,
      itemName: order.item_name,
      subtotal: formatPaise(order.base_paise, { decimals: true }),
      gst: formatPaise(order.gst_paise, { decimals: true }),
      amountPaid: formatPaise(order.total_paise, { decimals: true }),
      paymentDate: paidOn,
      paymentReference: order.cashfree_payment_id ?? order.order_reference,
      invoiceNumber: docs.invoiceNumber,
      receiptNumber: docs.receiptNumber,
      nextSteps: followUp.nextSteps,
      actionLabel: followUp.actionLabel,
      actionUrl: followUp.actionUrl,
    }),
  });
}

async function sendAdminAlert(order: PaymentOrderRow): Promise<void> {
  const { notifyFounder } = await import("@/lib/omnichannel/founder");
  // Paid consultation + Google connected: create the Meet link and confirm it
  // automatically; the founder then gets the link instead of being asked for one.
  let autoScheduled = false;
  if (order.purpose === "consultation" && order.booking_id) {
    const { autoScheduleConsultation } = await import("@/lib/bookings/auto-meet");
    autoScheduled = (await autoScheduleConsultation(order.booking_id)).ok;
  }
  await notifyFounder(
    {
      kind: "payment",
      reference: order.order_reference,
      purpose: `${PURPOSE_LABELS[order.purpose]}${order.item_name ? ` · ${order.item_name}` : ""}`,
      amount: formatPaise(order.total_paise, { decimals: true }),
      customer: order.customer_name,
      phone: order.customer_phone,
      bookingId: order.purpose === "consultation" && !autoScheduled ? order.booking_id ?? null : null,
    },
    `payment:${order.id}`,
  );
  await sendEmail({
    to: getLeadNotificationRecipients(),
    subject: `New paid order ${order.order_reference} — ${formatPaise(order.total_paise, { decimals: true })}`,
    from: "noReply",
    category: "transactional",
    templateKey: "admin-new-order",
    idempotencyKey: `admin-new-order:${order.id}`,
    react: React.createElement(AdminNewOrderEmail, {
      orderReference: order.order_reference,
      purposeLabel: PURPOSE_LABELS[order.purpose],
      itemName: order.item_name,
      amountPaid: formatPaise(order.total_paise, { decimals: true }),
      customerName: order.customer_name,
      customerEmail: order.customer_email,
      customerPhone: order.customer_phone,
      companyName: order.company_name ?? undefined,
      paymentReference: order.cashfree_payment_id ?? "—",
      adminUrl: `${siteUrl()}/admin/payments?ref=${encodeURIComponent(order.order_reference)}`,
    }),
  });
}

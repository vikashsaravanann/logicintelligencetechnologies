import { NextResponse } from "next/server";
import { getSignedInUserId } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email/send-email";
import NewLeadNotificationEmail from "@/emails/new-lead-notification-email";
import LeadConfirmationEmail from "@/emails/lead-confirmation-email";
import * as React from "react";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { getLeadNotificationRecipients } from "@/lib/email/recipients";
import { notifyFounder } from "@/lib/omnichannel/founder";
import { sanitizePersonName, sanitizeMultilineText } from "@/lib/email/validation";
import { RepairIntake, intakeLines, storedIntake } from "@/lib/orders/intake";
import { getWebsiteRepair } from "@/config/website-repair";
import { hasPaidEnquiry, oneAtATime, sameMessage, unpaidEnquiry } from "@/lib/forms/earlier";
import { REPLY_TIME } from "@/config/reply-times";
import { insertLead, type PersistResult } from "@/lib/forms/persist";
import { CheckoutError, startCheckout } from "@/lib/payments/start-checkout";
import { PaymentProviderUnavailableError } from "@/lib/payments/cashfree";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const schema = z.object({
  fullName: z.string().min(1, "Name is required").max(120),
  email: z.string().email("Valid email required").max(254),
  phone: z.string().max(40).optional(),
  companyName: z.string().max(160).optional(),
  projectType: z.string().max(80).optional().default("General"),
  budgetRange: z.string().max(80).optional(),
  timeline: z.string().max(80).optional(),
  description: z.string().max(5000).optional().default(""),
  pageUrl: z.string().max(500).optional(),
  /** "paid_project" opens a ₹199 Cashfree checkout; "general" is the free form. */
  enquiryType: z.enum(["paid_project", "general"]).optional().default("general"),
  referenceLinks: z.string().max(1000).optional(),
  /** The form "Please look at my website" on the repair page. */
  intake: RepairIntake.optional(),
});

export async function POST(req: Request) {
  let done: (() => Promise<void>) | null = null;
  try {
    if (!(await rateLimit(`contact:${clientIp(req)}`, 8, 15 * 60_000))) {
      return NextResponse.json(
        { success: false, message: "Too many requests. Please try again shortly." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const fullName = sanitizePersonName(parsed.data.fullName);
    const email = parsed.data.email.trim().toLowerCase();
    const phone = parsed.data.phone ? sanitizePersonName(parsed.data.phone, 40) : "";
    const companyName = parsed.data.companyName
      ? sanitizePersonName(parsed.data.companyName, 160)
      : "";
    const repair = parsed.data.intake ? storedIntake(parsed.data.intake) : null;
    const projectType = repair ? "Website repair" : sanitizePersonName(parsed.data.projectType || "General", 80);
    const budgetRange = parsed.data.budgetRange
      ? sanitizePersonName(parsed.data.budgetRange, 80)
      : "";
    const timeline = parsed.data.timeline
      ? sanitizePersonName(parsed.data.timeline, 80)
      : "";
    const description = sanitizeMultilineText(repair ? intakeLines(repair).map(([k, v]) => `${k}: ${v}`).join("\n") : parsed.data.description || "", 5000);
    const enquiryType = repair ? "general" : parsed.data.enquiryType;
    const isPaid = enquiryType === "paid_project";
    const referenceLinks = parsed.data.referenceLinks
      ? sanitizeMultilineText(parsed.data.referenceLinks, 1000)
      : "";
    if (isPaid && (!phone || phone.replace(/\D/g, "").length < 10)) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid phone number for the payment." },
        { status: 400 }
      );
    }

    const row = {
      name: fullName,
      email,
      company: companyName || null,
      phone: phone || null,
      project_type: projectType,
      budget: budgetRange || null,
      timeline: timeline || null,
      source: isPaid ? "contact-paid-enquiry" : repair ? "website-repair" : "contact-general",
      enquiry_type: enquiryType,
      payment_status: isPaid ? "pending" : null,
      page_url: parsed.data.pageUrl || "/contact",
      ...(repair ? { intake: repair } : {}),
      message: [
        description || "",
        phone ? `Phone: ${phone}` : "",
        budgetRange ? `Budget: ${budgetRange}` : "",
        timeline ? `Timeline: ${timeline}` : "",
        projectType ? `${isPaid ? "Type" : "Topic"}: ${projectType}` : "",
        referenceLinks ? `Links: ${referenceLinks}` : "",
      ]
        .filter(Boolean)
        .join("\n"),
    };

    // The same message sent twice is stored and answered once. A second attempt to pay uses the unpaid enquiry again.
    done = await oneAtATime(`contact:${enquiryType}:${email}`);
    if (!done) return NextResponse.json({ success: false, message: "Your message is being sent. Please wait a moment." }, { status: 409 });
    if (!isPaid && (await sameMessage({ email, message: row.message, source: row.source }))) {
      return NextResponse.json({ success: true, already: true, message: "We have already received this message and will answer you by email." });
    }
    if (isPaid && (await hasPaidEnquiry(email))) {
      return NextResponse.json({ success: false, already: true, message: `We already have your paid enquiry and answer you ${REPLY_TIME.enquiry}. You do not need to pay again.` }, { status: 409 });
    }
    const unpaid = isPaid ? await unpaidEnquiry(email) : null;
    let stored: PersistResult | null = null;
    if (unpaid) {
      const { data } = await supabaseAdmin.from("contact_leads").update({ ...row, updated_at: new Date().toISOString() }).eq("id", unpaid).eq("payment_status", "pending").select("id").maybeSingle();
      if (data?.id) stored = { ok: true, id: String(data.id) };
    }
    stored ??= await insertLead("contact_leads", row);

    if (!stored.ok) {
      return NextResponse.json({ success: false, message: stored.message }, { status: 503 });
    }

    const idemBase = stored.id;

    // Paid project enquiry: open the ₹199 Cashfree checkout. Emails and the
    // "paid" flag are handled after the payment is verified on the server.
    if (isPaid) {
      try {
        const checkout = await startCheckout({
          purpose: "project_enquiry",
          slug: "project-enquiry",
          userId: await getSignedInUserId(),
          customer: { name: fullName, email, phone, company: companyName || undefined },
          requirements: { summary: description.slice(0, 1000) || undefined, timeline: timeline || undefined },
          leadId: stored.id,
          ip: clientIp(req),
        });
        return NextResponse.json({
          success: true,
          leadId: stored.id,
          orderReference: checkout.orderReference,
          paymentSessionId: checkout.paymentSessionId,
          cashfreeMode: checkout.mode,
        });
      } catch (payErr) {
        // Do not leave an unpayable paid enquiry behind.
        const { error: cleanupError } = unpaid ? { error: null } : await supabaseAdmin.from("contact_leads").delete().eq("id", stored.id);
        if (cleanupError) console.error("[contact] unpaid enquiry was not removed:", cleanupError.message);
        const message =
          payErr instanceof CheckoutError || payErr instanceof PaymentProviderUnavailableError
            ? payErr.message
            : "The payment could not be started. Please try again.";
        console.error("[contact] paid enquiry checkout failed:", payErr);
        return NextResponse.json({ success: false, message }, { status: 503 });
      }
    }

    // The alert and the two emails go out at the same time: the visitor does not wait for one after the other.
    const alert = notifyFounder(
      { kind: "lead", name: fullName, email, phone: phone || null, company: companyName || null, topic: repair ? `Website repair: ${repair.url}, ${getWebsiteRepair(repair.problem ?? "")?.problem ?? repair.what?.slice(0, 120)}` : projectType },
      `lead:${idemBase}`,
    );

    const internal = async () => {
      try {
        const emailResult = await sendEmail({
          to: getLeadNotificationRecipients(),
          from: "noReply",
          replyTo: email,
          subject: `New contact message (${projectType}) from ${fullName}`,
          category: "transactional",
          eventType: "contact-internal",
          templateKey: "new-lead-notification-email",
          idempotencyKey: `contact:${idemBase}:internal`,
          react: React.createElement(NewLeadNotificationEmail, {
            fullName,
            email,
            phone: phone || "N/A",
            companyName: companyName || "N/A",
            service: projectType,
            requirements: repair ? description : `Budget: ${budgetRange || "n/a"} | Timeline: ${timeline || "n/a"}\n\n${description || ""}`,
            submissionDate: new Date().toISOString(),
          }),
        });
        if (!emailResult.success) {
          console.error("[Email Error] Internal notification failed:", emailResult.message);
        }
      } catch (emailErr) {
        console.error("[Email Error] Internal notification exception:", emailErr);
      }
    };

    const customer = async () => {
      try {
        const emailResult = await sendEmail({
          to: email,
          from: "hello",
          subject: "We have received your message",
          category: "transactional",
          eventType: "contact-confirmation",
          templateKey: "lead-confirmation-email",
          idempotencyKey: `contact:${idemBase}:customer`,
          react: React.createElement(LeadConfirmationEmail, {
            fullName,
            service: projectType,
          }),
        });
        if (!emailResult.success) {
          console.error("[Email Error] User confirmation failed:", emailResult.message);
        }
      } catch (emailErr) {
        console.error("[Email Error] User confirmation exception:", emailErr);
      }
    };

    await Promise.all([alert, internal(), customer()]);

    return NextResponse.json({
      success: true,
      message: "Request received",
      leadId: stored.id,
    });
  } catch (error) {
    console.error("Contact API Error:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  } finally {
    await done?.();
  }
}

import { NextRequest, NextResponse, after } from "next/server";
import { autoAnswerTicket } from "@/lib/support/auto-answer";
import { z } from "zod";
import * as React from "react";
import { oneAtATime, openTicket } from "@/lib/forms/earlier";
import { insertLead } from "@/lib/forms/persist";
import { sendEmail } from "@/lib/email/send-email";
import NewLeadNotificationEmail from "@/emails/new-lead-notification-email";
import LeadConfirmationEmail from "@/emails/lead-confirmation-email";
import { getLeadNotificationRecipients } from "@/lib/email/recipients";
import { notifyFounder } from "@/lib/omnichannel/founder";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { sanitizeMultilineText, sanitizePersonName } from "@/lib/email/validation";
import { COMPANY } from "@/config/company";
import crypto from "crypto";
import { getSignedInUserId } from "@/lib/auth/session";
import { SUPPORT_CATEGORY_KEYS } from "@/config/support-categories";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ticketSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(254),
  subject: z.string().min(3).max(200),
  message: z.string().min(10).max(5000),
  priority: z.enum(["Low", "Medium", "High", "Critical"]).default("Medium"),
  pageUrl: z.string().max(500).optional(),
  category: z.enum(SUPPORT_CATEGORY_KEYS).default("other"),
});

/** Human-friendly ticket number, e.g. SUP-20261215-7F3A. */
function newTicketRef(): string {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  return `SUP-${ymd}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

export async function POST(req: NextRequest) {
  let done: (() => Promise<void>) | null = null;
  try {
    if (!(await rateLimit(`support:${clientIp(req)}`, 8, 15 * 60_000))) {
      return NextResponse.json(
        { success: false, code: "RATE_LIMITED", message: "Too many requests. Please try again shortly." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = ticketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          code: "VALIDATION_ERROR",
          message: parsed.error.issues[0]?.message || "Invalid input",
        },
        { status: 400 }
      );
    }

    const name = sanitizePersonName(parsed.data.name);
    const email = parsed.data.email.trim().toLowerCase();
    const subject = sanitizePersonName(parsed.data.subject, 200);
    const message = sanitizeMultilineText(parsed.data.message, 5000);
    const priority = parsed.data.priority;
    const category = parsed.data.category;
    const ticketRef = newTicketRef();
    const userId = await getSignedInUserId().catch(() => null);

    done = await oneAtATime(`support:${email}`);
    const earlier = done ? await openTicket(email, subject) : "";
    if (earlier !== null) {
      return NextResponse.json({ success: false, already: true, code: "ALREADY_OPEN", message: `You already have an open ticket about this${earlier ? ` (${earlier})` : ""}. We answer you by email. To add something, reply to our confirmation email.` }, { status: 409 });
    }

    // Signed-in clients get the ticket linked to their account; guests are matched by email.
    const stored = await insertLead("support_tickets", {
      ...(userId ? { user_id: userId } : {}),
      ticket_ref: ticketRef,
      component: category,
      subject: `[${priority}] ${subject}`,
      message: `From: ${name} (${email})\n\n${message}`,
      status: "Open",
      requester_name: name,
      requester_email: email,
      priority,
      source: "web-form",
      page_url: parsed.data.pageUrl || "/support",
    });

    if (!stored.ok) {
      return NextResponse.json(
        { success: false, code: "SUBMISSION_FAILED", message: stored.message },
        { status: 503 }
      );
    }

    await notifyFounder({ kind: "support", ticketRef, name, subject: `[${priority}] ${subject}` }, `support:${ticketRef}`);

    try {
      await sendEmail({
        to: getLeadNotificationRecipients(),
        from: "noReply",
        replyTo: email,
        subject: `Support ticket: ${subject}`,
        category: "transactional",
        eventType: "support-internal",
        templateKey: "new-lead-notification-email",
        idempotencyKey: `support:${stored.id}:internal`,
        react: React.createElement(NewLeadNotificationEmail, {
          fullName: name,
          companyName: "—",
          email,
          phone: "—",
          service: `Support — ${priority}`,
          requirements: message,
          submissionDate: new Date().toISOString(),
        }),
      });
      await sendEmail({
        to: email,
        from: "hello",
        replyTo: COMPANY.emails.support,
        subject: "We received your support request — Logic Intelligence Technologies",
        category: "transactional",
        eventType: "support-confirmation",
        templateKey: "lead-confirmation-email",
        idempotencyKey: `support:${stored.id}:customer`,
        react: React.createElement(LeadConfirmationEmail, {
          fullName: name,
          service: "Support",
        }),
      });
    } catch (emailErr) {
      console.error("[Support Email]", emailErr);
    }

    // After responding: Logic answers simple product questions itself and closes
    // the ticket; everything else stays with the founder (already alerted above).
    after(() =>
      autoAnswerTicket({ id: stored.id, ticketRef, name, email, category, priority, subject, message }).then(() => undefined),
    );

    return NextResponse.json(
      {
        success: true,
        message: "Support request received",
        id: stored.id,
        ticketId: stored.id,
        ticketRef,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Support API Error]", err);
    return NextResponse.json(
      {
        success: false,
        code: "SUBMISSION_FAILED",
        message: "Could not create the ticket. Please try again.",
      },
      { status: 500 }
    );
  } finally {
    await done?.();
  }
}

import "server-only";
import { NextRequest, NextResponse } from "next/server";
import * as React from "react";
import { createClientNotification } from "@/lib/client-portal/v4-actions";
import { sendEmail } from "@/lib/email/send-email";
import OperationalNoticeEmail from "@/emails/operational-notice-email";
import { requireCapabilityApi } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/safe-next";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    // Only the founder writes to clients in the company's name.
    const auth = await requireCapabilityApi(req, "clients.write");
    if (!auth.ok) return NextResponse.json({ success: false, error: auth.message }, { status: auth.status });

    const body = await req.json().catch(() => ({}));
    const {
      engagementRef,
      clientEmail,
      title,
      message,
      category = "message",
      actionUrl,
      actionLabel,
      sendEmailAlert = true,
    } = body;

    if (!clientEmail || !title || !message) {
      return NextResponse.json(
        { success: false, error: "clientEmail, title, and message are required." },
        { status: 400 }
      );
    }

    const validCategories = [
      "action_required",
      "milestone",
      "document",
      "payment",
      "system",
      "message",
    ];
    const safeCategory = validCategories.includes(category) ? category : "message";

    const projectPage = engagementRef ? `/engagement/${encodeURIComponent(String(engagementRef).trim())}` : "/client/dashboard";
    const defaultActionLabel = actionLabel || "Open my project";

    const created = await createClientNotification({
      clientEmail: clientEmail.trim().toLowerCase(),
      engagementRef: engagementRef ? engagementRef.trim() : null,
      title: title.trim(),
      message: message.trim(),
      category: safeCategory as any,
      actionUrl: safeNextPath(actionUrl, projectPage),
      actionLabel: defaultActionLabel,
      metadata: {
        dispatched_by: "Admin Control Center",
        dispatched_at: new Date().toISOString(),
      },
    });

    if (!created) {
      return NextResponse.json(
        { success: false, error: "Failed to persist notification in client portal database." },
        { status: 500 }
      );
    }

    // Optional email notification alert
    let emailSent = false;
    if (sendEmailAlert) {
      try {
        const sent = await sendEmail({
          to: clientEmail.trim().toLowerCase(),
          subject: `${title.trim()} | Logic Intelligence Technologies`,
          from: "hello",
          category: "operational",
          react: React.createElement(OperationalNoticeEmail, { title: title.trim(), text: message.trim(), brandLogo: "lit", actionUrl: projectPage, actionLabel: "Open my project" }),
        });
        if (!sent.success) throw new Error(sent.message);
        emailSent = true;
      } catch (emailErr) {
        console.warn("[Admin Notification API] Email dispatch non-critical error:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Notification successfully sent to client workspace.",
      emailSent,
    });
  } catch (err: unknown) {
    console.error("[Admin Notification API] Error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

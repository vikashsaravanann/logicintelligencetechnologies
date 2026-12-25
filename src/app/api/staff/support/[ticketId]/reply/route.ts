import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth/session";
import { canHandleTicket } from "@/lib/support/ticket-access";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createElement } from "react";
import OperationalNoticeEmail from "../../../../../../../emails/operational-notice-email";
import { sendEmail } from "@/lib/email/send-email";

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ ticketId: string }> | { ticketId: string } }
) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

    const { ticketId } = await ctx.params;
    const body = await req.json().catch(() => ({}));
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) return NextResponse.json({ error: "Message required" }, { status: 400 });

    const { data: ticket } = await supabaseAdmin
      .from("support_tickets")
      .select("id, ticket_ref, subject, user_id, assigned_staff_id, requester_email, status")
      .eq("id", ticketId)
      .maybeSingle();

    if (!ticket) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    if (!canHandleTicket(session, ticket.assigned_staff_id)) {
      return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
    }

    const { data: emp } = await supabaseAdmin
      .from("staff_employees")
      .select("full_name")
      .eq("auth_user_id", session.userId)
      .maybeSingle();

    const { error: insErr } = await supabaseAdmin.from("support_ticket_messages").insert({
      ticket_id: ticketId,
      sender_id: session.userId,
      sender_type: "staff",
      sender_name: emp?.full_name || session.email || "Staff",
      message,
    });
    if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 });

    await supabaseAdmin
      .from("support_tickets")
      .update({ status: ["resolved", "closed"].includes(String(ticket.status).toLowerCase()) ? ticket.status : "Waiting on Client" })
      .eq("id", ticketId);

    if (ticket.requester_email) {
      try {
        await supabaseAdmin.from("client_notifications").insert({
          client_email: ticket.requester_email.toLowerCase(),
          title: "Support ticket update",
          message: message.slice(0, 200),
          category: "support",
          action_url: "/client/support",
          action_label: "View ticket",
        });
      } catch {
        /* best-effort */
      }
      // Email the requester unless they turned off "Support ticket updates" in Settings.
      try {
        let wantsEmail = true;
        if (ticket.user_id) {
          const { data: prefs } = await (supabaseAdmin as any).from("user_settings").select("notifications").eq("user_id", ticket.user_id).maybeSingle();
          if (prefs?.notifications && prefs.notifications.supportUpdates === false) wantsEmail = false;
        }
        if (wantsEmail) {
          const ref = ticket.ticket_ref ? ` ${ticket.ticket_ref}` : "";
          await sendEmail({
            to: ticket.requester_email,
            from: "noReply",
            subject: `Update on your support ticket${ref}`,
            react: createElement(OperationalNoticeEmail, {
              title: `New reply on ticket${ref}`,
              text: `${emp?.full_name || "Our team"} replied to "${ticket.subject ?? "your ticket"}":\n\n${message.slice(0, 2000)}`,
              actionUrl: "/settings/support",
              actionLabel: "View ticket",
            }),
            category: "transactional",
            eventType: "support-reply",
            templateKey: "support_ticket_reply",
            idempotencyKey: `support-reply:${ticketId}:${Date.now()}`,
          });
        }
      } catch {
        /* best-effort */
      }
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "REPLY_FAILED";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

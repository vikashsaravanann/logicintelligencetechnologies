import { NextResponse } from "next/server";
import { createElement } from "react";
import { z } from "zod";
import OperationalNoticeEmail from "../../../../../emails/operational-notice-email";
import { sendEmail } from "@/lib/email/send-email";
import { rateLimit } from "@/lib/ai/rate-limit";
import { db, getSignedInUser, loadSettings } from "@/lib/logic/server";
import { COMPANY } from "@/config/company";

export const dynamic = "force-dynamic";

function exactIlike(v: string): string {
  return v.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/** GET = download everything we hold for this account as one JSON file (DPDP Act 2023). */
export async function GET() {
  const user = await getSignedInUser();
  if (!user || !user.email) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!(await rateLimit(`settings:export:${user.id}`, 5, 60 * 60_000))) {
    return NextResponse.json({ error: "Too many exports. Please try again in an hour." }, { status: 429 });
  }
  const email = exactIlike(user.email.trim().toLowerCase());
  const rows = async (q: PromiseLike<{ data: unknown[] | null }>) => (await q).data ?? [];
  const [profile, conversations, messages, tickets, payments, bookings, invoices, usage, keys, requests] = await Promise.all([
    db.from("profiles").select("full_name, email, company_name, phone_number, role, created_at").eq("id", user.id).maybeSingle().then((r: { data: unknown }) => r.data),
    rows(db.from("logic_conversations").select("id, title, archived, created_at, updated_at").eq("user_id", user.id)),
    rows(db.from("logic_messages").select("conversation_id, role, content, model, feedback, created_at").eq("user_id", user.id).order("created_at").limit(20000)),
    rows(db.from("support_tickets").select("ticket_ref, subject, message, status, created_at, resolved_at").or(`user_id.eq.${user.id},requester_email.ilike.${email}`)),
    rows(db.from("payment_orders").select("order_reference, item_name, total_paise, currency, status, paid_at, created_at").ilike("customer_email", email)),
    rows(db.from("bookings").select("consultation_type, slot_time, status, created_at").or(`user_id.eq.${user.id},email.ilike.${email}`)),
    rows(db.from("invoices").select("invoice_code, description, amount, currency, status, due_date, paid_at").or(`user_id.eq.${user.id},client_email.ilike.${email}`)),
    rows(db.from("logic_usage_daily").select("day, messages, byok_messages, tokens").eq("user_id", user.id)),
    rows(db.from("user_provider_keys").select("provider, last4, status, created_at").eq("user_id", user.id)),
    rows(db.from("data_requests").select("type, status, created_at, handled_at").eq("user_id", user.id)),
  ]);
  const body = {
    exported_at: new Date().toISOString(),
    exported_by: COMPANY.displayName,
    account: { id: user.id, email: user.email, created_at: user.created_at },
    profile,
    settings: await loadSettings(user.id),
    logic_ai: { conversations, messages, usage, provider_keys: keys },
    support_tickets: tickets,
    payments,
    bookings,
    invoices,
    data_requests: requests,
  };
  await db.from("data_requests").insert({ user_id: user.id, email: user.email, type: "export", status: "completed", handled_at: new Date().toISOString(), note: "Self-service download" });
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="lit-account-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}

const Body = z.object({ action: z.literal("delete_account"), confirm: z.literal("DELETE"), reason: z.string().trim().max(500).optional() });

/** POST = request account deletion. Admin completes it within 30 days; we confirm by email now. */
export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user || !user.email) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Type DELETE to confirm." }, { status: 422 });

  const { data: open } = await db.from("data_requests").select("id").eq("user_id", user.id).eq("type", "delete_account").eq("status", "open").maybeSingle();
  if (open) return NextResponse.json({ ok: true, already: true });

  const { error } = await db.from("data_requests").insert({ user_id: user.id, email: user.email, type: "delete_account", status: "open", note: parsed.data.reason || null });
  if (error) return NextResponse.json({ error: "Could not record your request." }, { status: 500 });

  const text = `We received your request to delete your ${COMPANY.displayName} account (${user.email}). We will delete your account and personal data within 30 days and email you when it is done. Records we must keep by law, such as payment invoices, are kept only for the period the law requires. If you did not make this request, reply to this email straight away.`;
  await sendEmail({
    to: user.email,
    from: "noReply",
    subject: "We received your account deletion request",
    react: createElement(OperationalNoticeEmail, { title: "Account deletion request received", text, preview: "Your account will be deleted within 30 days." }),
    category: "transactional",
    eventType: "transactional",
    templateKey: "account_deletion_request",
    idempotencyKey: `delete-request:${user.id}:${new Date().toISOString().slice(0, 10)}`,
  });
  return NextResponse.json({ ok: true });
}

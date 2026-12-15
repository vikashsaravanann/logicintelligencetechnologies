"use server";

import { cookies } from "next/headers";
import { createServerActionClient } from "@supabase/auth-helpers-nextjs";
import { env } from "@/config/env";
import { Database } from "@/types/database";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";

/** Escape a value for an exact, case-insensitive ilike match. */
function exactIlike(v: string): string {
  return v.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Everything the signed-in client owns, matched by their user id or their
 * verified email. Forms on the public site (₹49 booking, Cashfree checkout,
 * support page, engagements issued by admin) often store only the email, so
 * matching both keeps the profile in step with the admin dashboard.
 * Reads use the service role, scoped strictly to this user's id/email.
 */
export async function getUserPortalData() {
  const cookieStore = await cookies();
  const supabase = createServerActionClient<Database>(
    { cookies: () => cookieStore as any },
    {
      supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
      supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user || user.is_anonymous || !user.email_confirmed_at || !user.email) return null;

  const uid = user.id;
  const email = exactIlike(user.email.trim().toLowerCase());
  const db = supabaseAdmin as any;
  const rows = async (q: PromiseLike<{ data: any[] | null; error: unknown }>) => {
    const { data, error } = await q;
    if (error) console.error("[profile] portal read failed", error);
    return data ?? [];
  };

  const clients = await rows(db.from("clients").select("id").or(`user_id.eq.${uid},contact_email.ilike.${email}`));
  const clientIds: string[] = clients.map((c: { id: string }) => c.id);
  const byClient = (col: string) => (clientIds.length ? `,${col}.in.(${clientIds.join(",")})` : "");

  const [payments, bookings, invoices, supportTickets, projects, engagements, quotations, onboarding] = await Promise.all([
    rows(
      db.from("payment_orders")
        .select("id, order_reference, purpose, item_name, total_paise, currency, status, payment_method, paid_at, created_at, receipt_id, invoice_id")
        .or(`customer_email.ilike.${email},item_options->>userId.eq.${uid}`)
        .in("status", ["paid", "fulfilled", "refunded", "failed"])
        .order("created_at", { ascending: false })
        .limit(50)
    ),
    rows(
      db.from("bookings")
        .select("id, consultation_type, slot_time, status, created_at")
        .or(`user_id.eq.${uid},email.ilike.${email}`)
        .order("created_at", { ascending: false })
        .limit(20)
    ),
    rows(
      db.from("invoices")
        .select("id, invoice_code, description, amount, currency, status, due_date, paid_at, created_at")
        .or(`user_id.eq.${uid},client_email.ilike.${email}`)
        .order("created_at", { ascending: false })
        .limit(50)
    ),
    rows(
      db.from("support_tickets")
        .select("id, ticket_ref, subject, message, status, priority, severity, source, ticket_source, created_at, resolved_at, resolution_notes")
        .or(`user_id.eq.${uid},requester_email.ilike.${email}${byClient("client_id")}`)
        .order("created_at", { ascending: false })
        .limit(50)
    ),
    rows(
      db.from("projects")
        .select("id, project_code, name, status, lifecycle_status, progress, due_date, created_at, engagement_id")
        .or(`user_id.eq.${uid}${byClient("client_id")}`)
        .order("created_at", { ascending: false })
    ),
    rows(
      db.from("client_engagements")
        .select("id, engagement_ref, project_title, company_name, status, current_stage, created_at, updated_at")
        .or(`contact_email.ilike.${email}${byClient("client_id")}`)
        .order("created_at", { ascending: false })
    ),
    rows(
      db.from("quotations")
        .select("id, quotation_ref, project_title, status, total_payable_paise, valid_until, secure_token, created_at")
        .or(`contact_email.ilike.${email}${byClient("client_id")}`)
        .not("status", "in", "(draft,revoked)")
        .order("created_at", { ascending: false })
    ),
    rows(
      db.from("onboarding_submissions")
        .select("id, status, answers_json, intake, created_at")
        .or(`user_id.eq.${uid}${byClient("client_id")}`)
        .order("created_at", { ascending: false })
    ),
  ]);

  return { payments, bookings, invoices, supportTickets, projects, engagements, quotations, onboarding, user };
}

export type PortalData = NonNullable<Awaited<ReturnType<typeof getUserPortalData>>>;

export async function createSupportTicket(formData: FormData) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerActionClient<Database>(
      { cookies: () => cookieStore as any },
      {
        supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
        supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.is_anonymous || !user.email_confirmed_at) return { success: false, error: "Not authenticated" };

    const subject = formData.get("subject") as string;
    const message = formData.get("message") as string;

    if (typeof subject !== "string" || typeof message !== "string" || !subject.trim() || !message.trim() || subject.length > 200 || message.length > 10000) return { success: false, error: "Invalid ticket fields" };

    const { error } = await supabase.from("support_tickets").insert({
      user_id: user.id,
      subject: subject.trim(),
      message: message.trim(),
      status: "Open",
      requester_email: user.email,
      requester_name: (user.user_metadata?.full_name as string | undefined) ?? null,
      source: "profile",
      priority: "Medium",
    } as any);

    if (error) throw error;
    revalidatePath("/settings", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Failed to create ticket" };
  }
}

export async function submitOnboardingForm(answers: any) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerActionClient<Database>(
      { cookies: () => cookieStore as any },
      {
        supabaseUrl: env.NEXT_PUBLIC_SUPABASE_URL,
        supabaseKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user || user.is_anonymous || !user.email_confirmed_at) return { success: false, error: "Not authenticated" };
    if (!answers || typeof answers !== "object" || Array.isArray(answers) || Buffer.byteLength(JSON.stringify(answers)) > 32768) return { success: false, error: "Invalid onboarding answers" };

    const { error } = await supabase.from("onboarding_submissions").insert({
      user_id: user.id,
      answers_json: answers,
      status: "Submitted"
    } as any);

    if (error) throw error;
    revalidatePath("/settings", "layout");
    return { success: true };
  } catch (err: any) {
    return { success: false, error: "Failed to submit form" };
  }
}

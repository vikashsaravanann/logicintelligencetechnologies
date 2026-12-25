import "server-only";
import { redis, withRedisTimeout } from "@/lib/ai/redis";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { exactIlike } from "@/lib/supabase/exact-ilike";
import { must } from "@/lib/supabase/read";
import { isUnansweredTicket } from "./sent-state";

/** Finds what somebody has already sent, so that nothing is stored, emailed or paid twice. */

const MINUTE = 60_000;
export const SLOT_HOLD_MINUTES = 15;

/** The last ten digits: "+91 75500 67712" and "7550067712" are the same phone. */
export const phoneDigits = (phone: string) => phone.replace(/\D/g, "").slice(-10);

/**
 * Lets only one request with this key through at a time, for example after a double click. Returns the function that
 * opens the way again, or null when the same request is still running. Without Redis every request passes.
 */
export async function oneAtATime(key: string, seconds = 30): Promise<(() => Promise<void>) | null> {
  const open = async () => {
    try {
      if (redis) await withRedisTimeout(redis.del(`once:${key}`));
    } catch {
      /* The key ends by itself. */
    }
  };
  if (!redis) return open;
  try {
    return (await withRedisTimeout(redis.set(`once:${key}`, "1", { nx: true, ex: seconds }))) === "OK" ? open : null;
  } catch {
    return open;
  }
}

/** An application of this person (same email address or same phone) for this role that waits for our answer or is accepted. */
export async function earlierApplication(input: { email: string; phone: string; seat: string }): Promise<boolean> {
  const applications = () => supabaseAdmin.from("contact_leads").select("id, phone").eq("source", "careers").eq("project_type", `Jobs — ${input.seat}`).or("last_replied_at.is.null,pipeline_stage.eq.accepted");
  if ((await must(applications().ilike("email", exactIlike(input.email)).limit(1)))?.length) return true;
  const digits = phoneDigits(input.phone);
  if (digits.length < 10) return false;
  // Phones are stored as they were typed, with spaces or a dash between the digits.
  const alike = await must(applications().ilike("phone", `%${[...digits].join("%")}`).limit(50));
  return (alike ?? []).some((row) => phoneDigits(String(row.phone ?? "")) === digits);
}

export interface BookingRow {
  id: string;
  email: string;
  slot_time: string;
  timezone: string | null;
  status: string;
  created_at: string;
}

export type BookingCheck =
  | { kind: "own"; slot: string; timezone: string }
  | { kind: "taken" }
  | { kind: "held" }
  | { kind: "free"; reuse: string | null };

const PAID = ["Pending", "Scheduled", "Rescheduled"];

/**
 * Decides about a new booking. `rows` are the bookings that have not ended yet. A paid booking of the same person or at the
 * same time refuses it. An unpaid booking holds its time for a quarter of an hour; the person's own one is used again.
 */
export function checkBooking(rows: readonly BookingRow[], email: string, slot: string, now: number): BookingCheck {
  const mine = (row: BookingRow) => row.email.trim().toLowerCase() === email;
  const sameTime = (row: BookingRow) => Math.abs(Date.parse(row.slot_time) - Date.parse(slot)) < 60 * MINUTE;
  const own = rows.find((row) => PAID.includes(row.status) && mine(row));
  if (own) return { kind: "own", slot: own.slot_time, timezone: own.timezone || "Asia/Kolkata" };
  if (rows.some((row) => PAID.includes(row.status) && sameTime(row))) return { kind: "taken" };
  const unpaid = rows.filter((row) => row.status === "Awaiting Payment");
  if (unpaid.some((row) => !mine(row) && sameTime(row) && now - Date.parse(row.created_at) < SLOT_HOLD_MINUTES * MINUTE)) return { kind: "held" };
  return { kind: "free", reuse: unpaid.find(mine)?.id ?? null };
}

export async function bookingCheck(email: string, slot: string): Promise<BookingCheck> {
  const rows = await must(
    supabaseAdmin
      .from("bookings")
      .select("id, email, slot_time, timezone, status, created_at")
      .gte("slot_time", new Date().toISOString())
      .in("status", [...PAID, "Awaiting Payment"])
      .order("created_at", { ascending: false })
      .limit(1000),
  );
  return checkBooking((rows ?? []) as BookingRow[], email, slot, Date.now());
}

/** The same message from the same person within a week that is not answered yet, for example after going back and sending again. */
export async function sameMessage(input: { email: string; message: string; source: string }): Promise<string | null> {
  const rows = await must(
    supabaseAdmin
      .from("contact_leads")
      .select("id, message")
      .eq("source", input.source)
      .is("last_replied_at", null)
      .ilike("email", exactIlike(input.email))
      .gte("created_at", new Date(Date.now() - 7 * 24 * 60 * MINUTE).toISOString())
      .limit(50),
  );
  return (rows ?? []).find((row) => row.message === input.message)?.id ?? null;
}

/** The number of a ticket about the same subject from the same person that is not answered yet. */
export async function openTicket(email: string, subject: string): Promise<string | null> {
  // The subject is stored with its priority in front: "[High] Login".
  const plain = (text: string) => text.replace(/^\[\w+\]\s*/, "").trim().toLowerCase();
  const rows = await must(supabaseAdmin.from("support_tickets").select("ticket_ref, subject, status").ilike("requester_email", exactIlike(email)).order("created_at", { ascending: false }).limit(100));
  const same = (rows ?? []).find((row) => isUnansweredTicket(row.status) && plain(String(row.subject ?? "")) === plain(subject));
  return same ? String(same.ticket_ref ?? "") : null;
}

/** A paid project enquiry of this person that waits for our answer. Nobody pays a second time by mistake. */
export async function hasPaidEnquiry(email: string): Promise<boolean> {
  const rows = await must(supabaseAdmin.from("contact_leads").select("id").eq("enquiry_type", "paid_project").eq("payment_status", "paid").is("last_replied_at", null).ilike("email", exactIlike(email)).limit(1));
  return (rows ?? []).length > 0;
}

/** The unpaid project enquiry of this person from the last day. It is used again, so that a second attempt to pay does not add a second enquiry. */
export async function unpaidEnquiry(email: string): Promise<string | null> {
  const rows = await must(
    supabaseAdmin
      .from("contact_leads")
      .select("id")
      .eq("enquiry_type", "paid_project")
      .eq("payment_status", "pending")
      .ilike("email", exactIlike(email))
      .gte("created_at", new Date(Date.now() - 24 * 60 * MINUTE).toISOString())
      .order("created_at", { ascending: false })
      .limit(1),
  );
  return rows?.[0]?.id ?? null;
}

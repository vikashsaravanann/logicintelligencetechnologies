import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { confirmConsultation } from "@/lib/bookings/confirm-consultation";
import { formatConsultationDateTime, getConsultationDurationMinutes } from "@/lib/calendar/consultation-ics";
import { createMeetForBooking } from "@/lib/google/account";

export type AutoMeetResult = { ok: true; link: string } | { ok: false; reason: string };

/** Create a Google Meet link for a booking on the connected Google account (no confirmation yet). */
export async function createMeetLink(bookingId: string): Promise<AutoMeetResult> {
  const { data: b } = await supabaseAdmin
    .from("bookings")
    .select("id, name, email, consultation_type, slot_time, notes, company, calendar_event_id")
    .eq("id", bookingId)
    .maybeSingle();
  if (!b) return { ok: false, reason: "booking_not_found" };
  if (typeof b.calendar_event_id === "string" && b.calendar_event_id.startsWith("https://meet.google.com/")) return { ok: true, link: b.calendar_event_id };
  if (!b.slot_time || !b.email) return { ok: false, reason: "booking_incomplete" };
  try {
    const { link } = await createMeetForBooking(b, getConsultationDurationMinutes(b.consultation_type || ""));
    return { ok: true, link };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : "meet_failed" };
  }
}

/**
 * Fully automatic: create the Meet link, confirm the consultation (client email +
 * reminders) and WhatsApp the founder the link. Never throws.
 */
export async function autoScheduleConsultation(bookingId: string): Promise<AutoMeetResult> {
  try {
    const meet = await createMeetLink(bookingId);
    if (!meet.ok) return meet;
    const { data: booking } = await supabaseAdmin.from("bookings").select("*").eq("id", bookingId).maybeSingle();
    if (!booking) return { ok: false, reason: "booking_not_found" };
    if (booking.status !== "Scheduled") {
      const res = await confirmConsultation(booking, meet.link);
      if (!res.ok) return { ok: false, reason: res.errorCode };
    }
    await notifyFounderOfMeeting(booking, meet.link);
    return meet;
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : "auto_meet_failed" };
  }
}

export async function notifyFounderOfMeeting(
  booking: { id: string; name: string; consultation_type: string | null; slot_time: string | null; timezone?: string | null },
  link: string,
): Promise<void> {
  const { notifyFounder } = await import("@/lib/omnichannel/founder");
  await notifyFounder(
    {
      kind: "meeting",
      customer: booking.name,
      topic: booking.consultation_type || "Consultation",
      when: booking.slot_time ? formatConsultationDateTime(booking.slot_time, booking.timezone || "Asia/Kolkata") : "",
      link,
    },
    `meeting:${booking.id}:${link}`,
  );
}

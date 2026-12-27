import "server-only";
import * as React from "react";
import * as Sentry from "@sentry/nextjs";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/send-email";
import ConsultationBookingConfirmationEmail from "@/emails/consultation-booking-confirmation-email";
import {
  generateConsultationIcs,
  getGoogleCalendarUrl,
  formatConsultationDateTime,
  getConsultationDurationMinutes,
} from "@/lib/calendar/consultation-ics";
import { extractMeetLink } from "@/lib/notify/founder-alerts";
import { scheduleConsultationReminders } from "@/lib/qstash/client";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type ConsultationConfirmResult =
  | { ok: true; booking: any; messageId?: string; delivered: boolean; remindersScheduled: boolean }
  | { ok: false; booking: any; errorCode: string; message: string };

/**
 * Marks a consultation Scheduled with its meeting link, emails the client the
 * confirmation + calendar invite and schedules reminders. Used by Admin and by
 * the founder's "reply with a Meet link" WhatsApp flow. Callers do the auditing.
 */
export async function confirmConsultation(booking: any, customMeetingUrl?: string, customSlotTime?: string): Promise<ConsultationConfirmResult> {
  const bookingId: string = booking.id;
  // Only a real Google Meet, Zoom or Teams link goes to the client.
  const meetingUrl = extractMeetLink(customMeetingUrl?.trim() || booking.calendar_event_id || "");
  if (!meetingUrl) return { ok: false, booking, errorCode: "missing_meeting_link", message: "Add the Google Meet link first. The client gets it by email." };
  const slotTime = (customSlotTime && customSlotTime.trim()) || booking.slot_time;

  // Persist updated status, real meeting URL, and slot time in database
  const { error: saveError } = await supabaseAdmin
    .from("bookings")
    .update({
      status: "Scheduled",
      calendar_event_id: meetingUrl,
      slot_time: slotTime,
      updated_at: new Date().toISOString(),
    })
    .eq("id", bookingId);
  if (saveError) return { ok: false, booking, errorCode: "not_saved", message: "The booking could not be saved, so no email was sent. Please try again." };

  const durationMinutes = getConsultationDurationMinutes(booking.consultation_type || "");
  const durationLabel = `${durationMinutes} Mins`;
  const slotFormatted = formatConsultationDateTime(slotTime, booking.timezone || "Asia/Kolkata");

  const calendarDescription = [
    `Technical Consultation: ${booking.consultation_type}`,
    `Client: ${booking.name}${booking.company ? ` (${booking.company})` : ""}`,
    `Scheduled Time: ${slotFormatted}`,
    booking.notes ? `Agenda / Notes: ${booking.notes}` : "",
    `Join Video Teleconference: ${meetingUrl}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const icsContent = generateConsultationIcs({
    bookingId: booking.id,
    title: `LIT Consultation: ${booking.consultation_type} — ${booking.name}`,
    description: calendarDescription,
    startTime: slotTime,
    durationMinutes,
    meetingUrl,
    attendeeEmail: booking.email,
    attendeeName: booking.name,
  });

  const calendarAddUrl = getGoogleCalendarUrl({
    title: `LIT Consultation: ${booking.consultation_type}`,
    description: calendarDescription,
    startTime: slotTime,
    durationMinutes,
    meetingUrl,
  });

  const emailRes = await sendEmail({
    to: booking.email,
    from: "hello",
    subject: `Consultation Confirmed: ${booking.consultation_type} — Logic Intelligence Technologies`,
    category: "transactional",
    eventType: "booking-confirmation",
    templateKey: "consultation-booking-confirmation-email",
    idempotencyKey: `consultation-dispatch:${booking.id}:${Date.now()}`,
    attachments: [
      {
        filename: "consultation-invitation.ics",
        content: icsContent,
        contentType: "text/calendar; charset=utf-8; method=REQUEST",
      },
    ],
    react: React.createElement(ConsultationBookingConfirmationEmail, {
      fullName: booking.name,
      consultationType: booking.consultation_type,
      bookingRef: booking.id,
      slotFormatted,
      timezone: `${booking.timezone || "Asia/Kolkata"} (${(booking.timezone || "Asia/Kolkata") === "Asia/Kolkata" ? "IST · UTC+05:30" : booking.timezone})`,
      duration: durationLabel,
      meetingUrl,
      calendarAddUrl,
      companyName: booking.company || undefined,
      notes: booking.notes || undefined,
    }),
  });

  if (!emailRes.success) {
    return { ok: false, booking, errorCode: emailRes.errorCode || "email_delivery_failed", message: emailRes.message || "Could not dispatch consultation confirmation email." };
  }

  // Arranged in a chat: the same message there. The email has gone out already, so a failure here stops nothing.
  try {
    const { tellMeetingChat } = await import("@/lib/orders/service");
    await tellMeetingChat(booking.id, meetingUrl, slotFormatted);
  } catch (error) {
    const { recordFailure } = await import("@/lib/ops/failure");
    await recordFailure("meeting: chat message", error);
  }

  let remindersScheduled = false;
  try {
    remindersScheduled = await scheduleConsultationReminders({
      bookingId: booking.id,
      slotTime,
    });
  } catch {
    Sentry.captureMessage("Could not schedule consultation reminder jobs", {
      level: "error",
      tags: { feature: "email-outbox", surface: "web" },
    });
  }

  return { ok: true, booking, messageId: emailRes.messageId, delivered: emailRes.status === "sent", remindersScheduled };
}

import { NextResponse } from "next/server";
import { z } from "zod";
import { formatConsultationDateTime } from "@/lib/calendar/consultation-ics";
import { sendConsultationReminderEmail } from "@/lib/email/send-ecosystem-email";
import { db } from "@/lib/logic/server";
import { withQStashSignature } from "@/lib/qstash/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Payload = z.object({
  bookingId: z.string().uuid(),
  window: z.enum(["24h", "1h"]),
});

async function handle(request: Request): Promise<Response> {
  const parsed = Payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid consultation reminder payload" }, { status: 400 });

  const { bookingId, window } = parsed.data;
  const { data: booking, error } = await db
    .from("bookings")
    .select("id, name, email, slot_time, timezone, status, calendar_event_id")
    .eq("id", bookingId)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "Could not load consultation booking" }, { status: 503 });
  if (!booking || !["scheduled", "confirmed"].includes(String(booking.status).toLowerCase())) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const slot = new Date(booking.slot_time).getTime();
  const reminderAt = slot - (window === "24h" ? 24 * 60 * 60_000 : 60 * 60_000);
  if (!Number.isFinite(slot) || slot <= Date.now()) return NextResponse.json({ ok: true, skipped: true });
  if (Date.now() < reminderAt) {
    return NextResponse.json({ error: "Consultation reminder is not due yet" }, { status: 503 });
  }

  await sendConsultationReminderEmail({
    email: booking.email,
    name: booking.name,
    slotLabel: formatConsultationDateTime(booking.slot_time, booking.timezone || "Asia/Kolkata"),
    bookingId: booking.id,
    reminderWindow: window,
  });
  const { remindMeetingChat } = await import("@/lib/orders/service");
  await remindMeetingChat(booking.id, booking.calendar_event_id, formatConsultationDateTime(booking.slot_time, booking.timezone || "Asia/Kolkata"), booking.name).catch(() => undefined);
  return NextResponse.json({ ok: true });
}

export const POST = withQStashSignature("/api/jobs/consultation-reminder", handle);

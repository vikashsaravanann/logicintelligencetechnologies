import { NextRequest, NextResponse } from "next/server";
import { getSignedInUserId } from "@/lib/auth/session";
import { z } from "zod";
import { insertLead } from "@/lib/forms/persist";
import { sanitizePersonName, sanitizeMultilineText } from "@/lib/email/validation";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { CheckoutError, startCheckout } from "@/lib/payments/start-checkout";
import { PaymentProviderUnavailableError } from "@/lib/payments/cashfree";
import {
  formatConsultationDateTime,
  convertZonedDateTimeToUtcIso,
} from "@/lib/calendar/consultation-ics";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bookingSchema = z.object({
  name: z.string().min(2, "Name is required").max(100),
  email: z.string().email("Valid email required").max(254),
  phone: z.string().trim().min(10, "Phone number is required for payment").max(40),
  company: z.string().max(160).optional(),
  consultationType: z.string().min(2).max(100),
  slotTime: z.string().min(5).max(80),
  timezone: z.string().min(2).max(100).default("Asia/Kolkata"),
  notes: z.string().max(2000).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!(await rateLimit(`booking:${clientIp(req)}`, 8, 15 * 60_000))) {
      return NextResponse.json(
        { success: false, message: "Too many requests. Please try again shortly." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || "Invalid booking inputs" },
        { status: 400 }
      );
    }

    const name = sanitizePersonName(parsed.data.name);
    const email = parsed.data.email.trim().toLowerCase();
    const phone = parsed.data.phone ? sanitizePersonName(parsed.data.phone, 40) : "";
    const company = parsed.data.company ? sanitizePersonName(parsed.data.company, 160) : "";
    const consultationType = sanitizePersonName(parsed.data.consultationType, 100);
    const rawSlotTime = parsed.data.slotTime.trim();
    const timezone = sanitizePersonName(parsed.data.timezone || "Asia/Kolkata", 100);
    const notes = sanitizeMultilineText(parsed.data.notes || "", 2000);

    // Defensively normalize any input slotTime to valid ISO 8601 UTC timestamp
    function normalizeSlotTimeToIso(raw: string, tz = "Asia/Kolkata"): string {
      // 1. If already contains explicit UTC or timezone offset, parse directly
      if (raw.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(raw)) {
        const d = new Date(raw);
        if (!isNaN(d.getTime())) return d.toISOString();
      }
      // 2. Parse date and 12-hour or 24-hour time components with client timezone
      const dateMatch = raw.match(/(\d{4}-\d{2}-\d{2})/);
      const timeMatch = raw.match(/(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)/i);
      const dateStr = dateMatch ? dateMatch[1] : new Date().toISOString().slice(0, 10);
      const timeStr = timeMatch ? timeMatch[1] : "10:00:00";
      return convertZonedDateTimeToUtcIso(dateStr, timeStr, tz);
    }

    const normalizedSlotTime = normalizeSlotTimeToIso(rawSlotTime, timezone);

    // The slot is held as "Awaiting Payment" until the ₹49 consultation fee is paid via Cashfree.
    const userId = await getSignedInUserId();
    const stored = await insertLead("bookings", {
      ...(userId ? { user_id: userId } : {}),
      name,
      email,
      phone: phone || null,
      company: company || null,
      consultation_type: consultationType,
      slot_time: normalizedSlotTime,
      timezone,
      notes: notes || null,
      status: "Awaiting Payment",
    });

    if (!stored.ok) {
      console.error("[Booking API] Insert failed for normalized slot:", normalizedSlotTime);
      return NextResponse.json({ success: false, message: stored.message }, { status: 503 });
    }

    // Open the ₹49 Cashfree checkout. The amount comes from the catalogue, not the request.
    let checkout: Awaited<ReturnType<typeof startCheckout>>;
    try {
      checkout = await startCheckout({
        purpose: "consultation",
        slug: "consultation",
        customer: { name, email, phone: phone || "", company },
        requirements: { summary: notes || undefined, timeline: consultationType },
        bookingId: stored.id,
        ip: clientIp(req),
        userId,
      });
    } catch (payErr) {
      const message =
        payErr instanceof CheckoutError || payErr instanceof PaymentProviderUnavailableError
          ? payErr.message
          : "The payment could not be started. Please try again.";
      console.error("[Booking API] checkout failed:", payErr);
      return NextResponse.json({ success: false, message }, { status: 503 });
    }

    const slotFormatted = formatConsultationDateTime(normalizedSlotTime, timezone);

    return NextResponse.json(
      {
        success: true,
        requestId: stored.id,
        bookingId: stored.id,
        status: "Awaiting Payment",
        slotFormatted,
        orderReference: checkout.orderReference,
        paymentSessionId: checkout.paymentSessionId,
        cashfreeMode: checkout.mode,
        message: "Your slot is held. Complete the ₹49 consultation payment to confirm it.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[Booking API Error]", err);
    return NextResponse.json(
      { success: false, message: "Could not schedule the consultation. Please try again." },
      { status: 500 }
    );
  }
}

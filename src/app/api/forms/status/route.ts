import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { betaState, bookingState, leadState, ticketState } from "@/lib/forms/sent-state";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const Query = z.object({ form: z.enum(["job", "contact", "enquiry", "repair", "consultation", "support", "beta"]), id: z.string().uuid() });

/** "waiting", "accepted" or "answered" for one entry. The random number is known only to the browser that sent it; nothing else is told. */
export async function GET(req: Request) {
  if (!(await rateLimit(`form-status:${clientIp(req)}`, 60, 15 * 60_000))) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { form, id } = parsed.data;
  try {
    const state = form === "support"
      ? ticketState(await must(supabaseAdmin.from("support_tickets").select("status").eq("id", id).maybeSingle()))
      : form === "beta"
      ? betaState(await must(supabaseAdmin.from("beta_requests").select("status").eq("id", id).maybeSingle()))
      : form === "consultation"
      ? bookingState(await must(supabaseAdmin.from("bookings").select("status, slot_time").eq("id", id).maybeSingle()), Date.now())
      : leadState(await must(supabaseAdmin.from("contact_leads").select("last_replied_at, pipeline_stage").eq("id", id).maybeSingle()));
    return NextResponse.json({ state }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[form status]", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Please try again." }, { status: 503 });
  }
}

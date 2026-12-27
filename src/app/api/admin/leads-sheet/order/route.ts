import { NextResponse } from "next/server";
import { z } from "zod";
import { requireCapabilityApi } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";
import { recordFailure } from "@/lib/ops/failure";
import { phoneDigits, type Lead } from "@/lib/leads-sheet/logic";
import { whatsAppOpen } from "@/lib/omnichannel/channels";
import { NO_SECRET, looksSecret } from "@/config/website-intake";
import { askBigger, cannotRepair, giveAccess } from "@/lib/orders/repair";
import { markRepaired, orderById, orderUrl, pricePaise, quoteForLead, sendOrder, stopOrder } from "@/lib/orders/service";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** The customer reads these words, so a password never belongs there. */
const words = (max: number) => z.string().trim().max(max).refine((t) => !looksSecret(t), NO_SECRET);
const Body = z.discriminatedUnion("do", [
  z.object({ do: z.literal("send"), id: z.string().uuid() }),
  z.object({ do: z.literal("stop"), id: z.string().uuid() }),
  z.object({ do: z.literal("access"), id: z.string().uuid() }),
  z.object({ do: z.literal("repaired"), id: z.string().uuid(), report: z.object({ copy: words(900), wrong: words(900), changed: words(900), preview: words(400) }).partial().optional() }),
  z.object({ do: z.literal("bigger"), id: z.string().uuid(), price: z.string().trim().min(1, "Please write the new price.").max(40), hours: z.number().int().min(1).max(40).nullable(), reason: words(500).refine((t) => t.length >= 10, "Please write what you found.") }),
  z.object({ do: z.literal("cannot"), id: z.string().uuid(), reason: words(500).refine((t) => t.length >= 10, "Please write the reason.") }),
  z.object({ do: z.literal("quote"), leadId: z.string().min(3).max(160) }),
]);
const no = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

/** The buttons for quotations and repairs in Admin › Leads Sheet. The press of the founder counts as his OK. */
export async function POST(request: Request) {
  const auth = await requireCapabilityApi(request, "outreach.manage");
  if (!auth.ok) return no(auth.status, auth.message);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return no(400, parsed.error.issues[0]?.path.at(0) === "do" ? "Please load the sheet again." : parsed.error.issues[0]?.message ?? "Please load the sheet again.");
  const body = parsed.data;
  const done = async (ok: boolean) => recordAdminAction({ actor: { userId: auth.session.userId, email: auth.session.email, role: auth.session.role }, action: `leads.order_${body.do}`, capability: "outreach.manage", outcome: ok ? "succeeded" : "failed", request });
  try {
    if (body.do === "stop") {
      const ok = await stopOrder(body.id);
      await done(ok);
      return ok ? NextResponse.json({ ok }) : no(409, "This order is running or paid already.");
    }
    if (body.do === "repaired") {
      const r = await markRepaired(body.id, body.report);
      await done(!!r);
      return r ? NextResponse.json({ ok: true, way: r.way, url: orderUrl(r.order) }) : no(409, "This order is not open any more.");
    }
    if (body.do === "access") {
      const o = await orderById(body.id), x = o ? await giveAccess(o, "founder") : null;
      await done(!!x);
      return x ? NextResponse.json({ ok: true }) : no(409, "They have not said yes yet, or the access is noted already.");
    }
    if (body.do === "bigger") {
      const paise = pricePaise(body.price);
      if (!paise) return no(400, "Please write the new price like ₹2,999 or $60.");
      const r = await askBigger(body.id, { paise, price_text: body.price.includes("$") ? body.price : null, hours: body.hours, reason: body.reason });
      await done(typeof r !== "string");
      return typeof r === "string" ? no(409, r) : NextResponse.json({ ok: true, way: r.way, url: orderUrl(r.order) });
    }
    if (body.do === "cannot") {
      const r = await cannotRepair(body.id, body.reason);
      await done(!!r);
      return r ? NextResponse.json({ ok: true, way: r.way, url: orderUrl(r.order) }) : no(409, "This order is not open any more.");
    }
    let id = body.do === "send" ? body.id : null;
    if (body.do === "quote") {
      const { data } = await supabaseAdmin.from("outreach_leads").select("*").eq("id", body.leadId).maybeSingle();
      if (!data) return no(404, "This business is no longer in the sheet.");
      const lead = data as Lead, digits = phoneDigits(lead.whatsapp || lead.phone), wa = digits.length === 10 ? `91${digits}` : digits;
      const chat = wa && (await whatsAppOpen(wa)) ? { channel: "whatsapp" as const, chatId: wa } : { channel: lead.email ? ("email" as const) : ("admin" as const) };
      const o = await quoteForLead(lead, chat, { sendNow: true });
      if (!o) return no(409, "There is an open order for this business already, or the price or the work is missing.");
      id = o.id;
    }
    const sent = await sendOrder(id!, "founder"), o = await orderById(id!);
    await done(sent === "sent");
    if (sent === "nothing" || !o) return no(409, "This quotation was sent or paid already.");
    return NextResponse.json({ ok: sent === "sent", url: orderUrl(o), way: o.channel, error: sent === "sent" ? undefined : "It could not be sent. Copy the link and send it yourself." });
  } catch (e) {
    await recordFailure("leads sheet: order", e);
    return no(503, "This did not work just now. Please try again in a minute.");
  }
}

import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { insertLead } from "@/lib/forms/persist";
import { sanitizeMultilineText, sanitizePersonName } from "@/lib/email/validation";
import { recordFailure } from "@/lib/ops/failure";
import { NO_SECRET, looksSecret } from "@/config/website-intake";
import { Setup } from "@/lib/orders/intake";
import { accessRemoved, answerBigger, giveAccess, nameHelper, saveSetup } from "@/lib/orders/repair";
import { canStart, due, inSupport } from "@/lib/orders/rules";
import { acceptOrder, deliver, orderByToken, orderUrl, payOrder, saveDetails, tell } from "@/lib/orders/service";
import { AlreadyPaidError } from "@/lib/payments/checkout";
import { PaymentProviderUnavailableError } from "@/lib/payments/cashfree";
import { CheckoutError, customerSchema } from "@/lib/payments/start-checkout";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const Details = customerSchema.extend({ address: z.string().trim().max(300).optional(), city: z.string().trim().max(80).optional(), state: z.string().trim().max(80).optional(), postalCode: z.string().trim().max(12).optional() });
const Note = z.string().trim().max(600, "Please write a little less.").refine((t) => !looksSecret(t), NO_SECRET).default("");
const Body = z.discriminatedUnion("do", [
  z.object({ do: z.literal("opened") }),
  z.object({ do: z.literal("pay"), details: Details, setup: Setup.prefault({}), consent: z.boolean().default(false) }),
  z.object({ do: z.literal("start"), details: Details, setup: Setup.prefault({}), consent: z.boolean().default(false) }),
  z.object({ do: z.literal("access"), setup: Setup.prefault({}), consent: z.boolean().default(false), note: Note, helper: z.object({ name: z.string().trim().min(2, "Please write the name.").max(120), contact: z.string().trim().min(6, "Please write the phone number or the email address.").max(160) }).optional() }),
  z.object({ do: z.literal("bigger"), answer: z.enum(["yes", "no"]) }),
  z.object({ do: z.literal("removed") }),
  z.object({ do: z.literal("consent") }),
  z.object({ do: z.literal("problem"), text: z.string().trim().min(5, "Please describe the problem in a few words.").max(3000) }),
  z.object({ do: z.literal("stars"), stars: z.number().int().min(1).max(5), text: z.string().trim().max(2000).default("") }),
]);
const no = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

/** Everything that a customer can do on his order page. The secret link is the key; prices always come from the database. */
export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!(await rateLimit(`order:${clientIp(request)}`, 40, 10 * 60_000))) return no(429, "Too many attempts. Please wait a few minutes.");
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return no(400, parsed.error.issues[0]?.message ?? "Please check your details.");
  const body = parsed.data;
  try {
    const o = await orderByToken(token);
    if (!o || ["ask", "held"].includes(o.status)) return no(404, "This page is not ready. Please ask us for a new link.");
    if (body.do === "opened") {
      if (!o.opened_at) await supabaseAdmin.from("service_orders").update({ opened_at: new Date().toISOString() }).eq("id", o.id).is("opened_at", null);
      return NextResponse.json({ ok: true });
    }
    if (body.do === "problem") {
      const now = new Date(), ref = `SUP-${now.toISOString().slice(0, 10).replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`, text = sanitizeMultilineText(body.text, 3000);
      const stored = await insertLead("support_tickets", {
        ticket_ref: ref, component: "billing", subject: `[High] Order ${o.number}`, message: `From: ${o.customer_name} (${o.customer_email ?? "no email"}, ${o.customer_phone ?? "no phone"})\nOrder: ${o.number}, ${o.title}\nPage: ${orderUrl(o)}\n\n${text}`,
        status: "Open", requester_name: sanitizePersonName(o.customer_name), requester_email: o.customer_email ?? `order-${o.number.toLowerCase()}@chat.invalid`, priority: "High", source: "web-form", page_url: `/order/${o.number}`,
      });
      if (!stored.ok) return no(503, stored.message);
      await tell(o, "problem", `Ticket ${ref}: “${text.slice(0, 400)}”${inSupport(o, now) ? "\nThe 7 days of support are still running: if it is the same fault, repair it without a new invoice." : ""}`);
      return NextResponse.json({ ok: true, ticket: ref });
    }
    if (body.do === "stars") {
      if (o.status !== "paid") return no(409, "You can give your stars as soon as everything is paid.");
      const { data } = await supabaseAdmin.from("service_orders").update({ stars: body.stars, feedback: sanitizeMultilineText(body.text, 2000) || null }).eq("id", o.id).select("*").single();
      await tell({ ...o, ...data }, "stars", body.text ? `“${body.text.slice(0, 400)}”` : "");
      return NextResponse.json({ ok: true });
    }
    if (body.do === "removed") return (await accessRemoved(o)) ? NextResponse.json({ ok: true }) : no(409, "This is noted already. Thank you.");
    if (o.status === "stopped") return no(410, "This order was withdrawn. Please ask us for a new link.");
    if (body.do === "bigger") return (await answerBigger(o, body.answer)) ? NextResponse.json({ ok: true }) : no(409, "This is decided already. Please load the page again.");
    const repair = o.kind === "repair";
    if (body.do === "consent") return repair && o.status === "accepted" ? NextResponse.json({ ok: !!(await saveSetup(o, {}, true)) }) : no(409, "This is noted already. Thank you.");
    const missing = repair && ["sent", "accepted"].includes(o.status) && !o.consent_at && !body.consent;
    if (missing) return no(400, "Please tick the box first: we need your permission to work on your website.");
    if (body.do === "access") {
      if (!repair || o.status !== "accepted") return no(409, "We do not need access at the moment. Please load the page again.");
      const saved = await saveSetup(o, body.setup, body.consent);
      if (body.helper) await nameHelper(saved, body.helper, body.note);
      else if (!(await giveAccess(saved, "customer", body.note))) return no(409, "We have the access already. Thank you.");
      return NextResponse.json({ ok: true });
    }
    const details = { ...body.details, company: body.details.company || undefined, gstin: body.details.gstin || undefined };
    if (body.do === "start") {
      if (!canStart(o)) return no(409, due(o) ? "Please pay the first part to start. Load the page again to see the button." : "This order has started already.");
      await saveDetails(o, details);
      if (repair) await saveSetup(o, body.setup, body.consent);
      const started = await acceptOrder(o.id, "our website");
      if (!started) return no(409, "This order has started already.");
      // The page shows the next step at once; the message brings the customer back to it later.
      await deliver(started, "started").catch((e: unknown) => recordFailure("order: started", e));
      return NextResponse.json({ ok: true });
    }
    if (repair && o.status !== "repaired") await saveSetup(o, body.setup, body.consent);
    const ipHash = crypto.createHash("sha256").update(`lit-order:${clientIp(request)}`).digest("hex");
    return NextResponse.json({ ok: true, ...(await payOrder(o, details, ipHash)) });
  } catch (err) {
    if (err instanceof AlreadyPaidError) return no(409, "We have received your payment already. Thank you. Please load the page again.");
    if (err instanceof CheckoutError) return no(err.status, err.message);
    await recordFailure("order page", err);
    return no(503, err instanceof PaymentProviderUnavailableError ? err.message : "This did not work just now. Please try again in a minute, or press “Problem?”.");
  }
}

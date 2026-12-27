import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RememberSent } from "@/components/shared/AlreadySent";
import { COMPANY, whatsappChatUrl } from "@/config/company";
import { formatPaise } from "@/config/catalog";
import { typicalTime } from "@/config/repair-details";
import { siteAddress } from "@/lib/orders/intake";
import { domainMatters } from "@/lib/orders/repair";
import { canStart, changePrice, due, howToPay, price, reportOf } from "@/lib/orders/rules";
import { orderById, orderByToken } from "@/lib/orders/service";
import { settleCashfreePayment, type PaymentOrderRow } from "@/lib/payments/checkout";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { indiaToday } from "@/lib/leads-sheet/logic";
import { OrderView, type OrderPage } from "./OrderView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order | Logic Intelligence Technologies", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** A payment that was opened in the last six hours and has no result yet. */
async function runningPayment(orderId: string): Promise<PaymentOrderRow | null> {
  const { data } = await supabaseAdmin.from("payment_orders").select("*").contains("item_options", { serviceOrderId: orderId }).eq("status", "active").gte("updated_at", new Date(Date.now() - 6 * 3_600_000).toISOString()).order("updated_at", { ascending: false }).limit(1).maybeSingle();
  return data as PaymentOrderRow | null;
}

/** The customer's own page: what we do, the price, his details, and the button to pay. The secret link is the key. */
export default async function OrderPageRoute({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let o = await orderByToken(token);
  if (!o || o.status === "ask" || o.status === "held") return <Closed title="This page is not ready" text="The link is not complete, or the quotation is not ready yet." />;
  if (o.kind === "project" && o.quotation_id) {
    const { data: q } = await supabaseAdmin.from("quotations").select("secure_token").eq("id", o.quotation_id).maybeSingle();
    if (q?.secure_token) redirect(`/quotation/${q.secure_token}`);
  }
  const sorry = o.status === "stopped" ? o.report.sorry : undefined;
  if (o.status === "stopped" && !sorry) return <Closed title="This order was withdrawn" text="Please ask us for a new link." number={o.number} />;

  // The browser may come back before the bank has answered: ask the payment company once more.
  let confirming = false;
  const open = await runningPayment(o.id);
  if (open?.cashfree_order_id) {
    const outcome = await settleCashfreePayment(open).then((r) => r.outcome, () => "processing" as const);
    if (outcome === "paid" || outcome === "already_paid") o = (await orderById(o.id)) ?? o;
    confirming = outcome === "review";
  }

  const decide = o.kind === "repair" && o.status === "accepted" && o.change && !o.change.answer ? o.change : null, since = o.access_at ? new Date(o.access_at).toLocaleString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : null;
  const pay = due(o), india = o.country === "IN", half = o.kind === "repair" && o.first_paise > 0 && india;
  const at = o.status === "paid" ? 4 : o.status === "repaired" ? 3 : o.status === "accepted" ? 2 : 1;
  const steps = o.kind === "repair" && !sorry ? [half ? "First half" : "Your yes", "We repair", half ? "Second half" : "You pay", "Finished"] : [];
  const state =
    sorry ? { title: "We could not repair this fault", text: `${sorry} You pay nothing.${o.first_paid_at ? ` The ${formatPaise(o.first_paise)} that you have paid come back to you in full.` : ""}`, tone: "wait" as const }
    : o.status === "paid" ? { title: o.kind === "meeting" ? "Your meeting is confirmed" : "Paid. Thank you!", text: o.kind === "meeting" ? "The invitation with the Google Meet link comes by email in a few minutes." : "The invoice and the receipt are in your mailbox.", tone: "good" as const }
      : confirming ? { title: "We are checking your payment", text: "Please do not pay again. We contact you within one business day.", tone: "wait" as const }
        : decide ? { title: "We have stopped and need your OK", text: "We found more than we saw at first. Please read it below and decide.", tone: "wait" as const }
        : o.status === "accepted" && !o.access_at ? { title: half ? "The first half is paid. One thing is missing." : "Thank you. One thing is missing.", text: "Please let us into your website. The short steps stand below.", tone: "good" as const }
        : o.status === "accepted" ? { title: "We are repairing your website", text: `We are in since ${since}. ${o.duration ?? ""}${o.duration ? "." : ""} We tell you as soon as it works. You pay ${half ? "the second half" : ""} after that, on this page.`.replace(/\s+/g, " "), tone: "good" as const }
          : o.status === "repaired" ? { title: "Your website is repaired", text: pay ? "Please have a look at it. If everything is fine, you can pay at the bottom of this page." : "Please have a look at it. We send you the payment details in a separate email.", tone: "good" as const }
            : null;

  const site = siteAddress(o.intake.url ?? o.facts.find(([k]) => k === "Website")?.[1] ?? "")?.url ?? null, r = reportOf(o);
  const page: OrderPage = {
    token: o.token, number: o.number, kind: o.kind, title: o.title, state, steps, at,
    facts: o.facts, work: o.work, todo: o.steps, duration: o.kind === "meeting" ? null : o.duration, picture: o.picture, price: sorry ? "" : price(o), howToPay: o.status === "paid" ? "" : howToPay(o),
    pay: pay && !confirming ? { label: `Pay ${formatPaise(pay.paise)} securely`, amount: formatPaise(pay.paise), what: pay.part === "first" ? "First half, before we start" : pay.part === "rest" ? "Second half" : "Full amount" } : null,
    start: canStart(o), unopened: !o.opened_at, stars: o.status === "paid" && o.kind === "repair" ? { given: o.stars, review: COMPANY.googleReviewUrl || null } : null,
    details: { name: o.customer_name, email: o.customer_email ?? "", phone: o.customer_phone ?? "", company: o.company_name ?? "", address: o.billing.address ?? "", city: o.billing.city ?? "", state: o.billing.state ?? "", postalCode: o.billing.postalCode ?? "", gstin: o.billing.gstin ?? "" },
    whatsapp: whatsappChatUrl(`Hi Logic Intelligence Technologies, I have a question about my order ${o.number}.`), today: indiaToday(),
    repair: o.kind === "repair" ? {
      intake: { built: o.intake.built, host: o.intake.host, code: o.intake.code, domain: o.intake.domain, needBy: o.intake.needBy, approver: o.intake.approver }, domain: await domainMatters(o), consented: !!o.consent_at,
      ask: ["sent", "accepted"].includes(o.status) && (!!pay || canStart(o)), access: o.status === "accepted" && !o.access_at && !decide && !pay, permit: o.status === "accepted" && !!o.access_at && !o.consent_at, helper: o.access.helper ?? null,
      decide: decide ? { before: price(o), now: changePrice(decide), time: decide.hours ? typicalTime(`${decide.hours} hours`) : null, reason: decide.reason } : null,
      report: o.status === "repaired" || o.status === "paid" ? { wrong: r.wrong, changed: r.changed, until: r.until, preview: siteAddress(o.report.preview ?? "")?.url ?? null, site } : null,
      takeBack: (o.status === "paid" || !!sorry) && !!o.access_at && !o.access_removed_at,
    } : null,
  };
  const { data: b } = o.kind === "meeting" && o.status === "paid" && o.booking_id ? await supabaseAdmin.from("bookings").select("id, slot_time").eq("id", o.booking_id).maybeSingle() : { data: null };
  return (
    <>
      {/* The booking page then knows on this device that a meeting is booked. */}
      {b ? <RememberSent form="consultation" id={b.id} note={o.facts.find(([k]) => k === "Date and time")?.[1]} until={b.slot_time} /> : null}
      <OrderView page={page} />
    </>
  );
}

function Closed({ title, text, number }: { title: string; text: string; number?: string }) {
  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-[#F5F9FD] px-4 py-24">
      <div className="w-full max-w-md rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-[var(--lit-navy,#0B2545)]">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{text}</p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <a href={whatsappChatUrl(`Hi Logic Intelligence Technologies, my order page does not open${number ? ` (${number})` : ""}.`)} className="lit-btn lit-btn-primary justify-center">Ask on WhatsApp</a>
          <Link href="/support" className="lit-btn lit-btn-secondary justify-center">Support ticket</Link>
        </div>
      </div>
    </main>
  );
}

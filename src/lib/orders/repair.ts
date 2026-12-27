import "server-only";
import { CONSENT, extraTime, needsDomain } from "@/config/website-intake";
import { typicalTime } from "@/config/repair-details";
import { formatPaise } from "@/config/catalog";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { recordFailure } from "@/lib/ops/failure";
import { intakeLines, mergeIntake, type SetupAnswers } from "./intake";
import { accessStep, changePrice, price, type Change, type ServiceOrder } from "./rules";
import { deliver, noteInSheet, openOrders, orderById, orderUrl, tell } from "./service";

/**
 * A website repair between the yes and the payment: the answers of the customer, his consent, the access to his website,
 * a new price when the work is bigger, and the end when a fault cannot be repaired. Prices always come from the database.
 */
const orders = () => supabaseAdmin.from("service_orders");
const noted = (o: ServiceOrder, line: string) => noteInSheet(o, line).catch((e: unknown) => recordFailure("leads sheet: repair", e));

/** Is the fault at the address, the certificate or the mail? Then we also ask who can change the domain. */
export async function domainMatters(o: Pick<ServiceOrder, "intake" | "lead_id">): Promise<boolean> {
  if (needsDomain(o.intake.problem)) return true;
  if (!o.lead_id) return false;
  const { data } = await supabaseAdmin.from("outreach_leads").select("fault_key").eq("id", o.lead_id).maybeSingle();
  return needsDomain(data?.fault_key);
}

/** The answers from the page. Only a folder or a ZIP file: the time gets longer, the price stays. */
export async function saveSetup(o: ServiceOrder, answers: Partial<SetupAnswers>, consent: boolean): Promise<ServiceOrder> {
  const intake = mergeIntake(o.intake, answers), more = extraTime(intake).reduce((n, x) => n + x.hours, 0);
  return (await must(orders().update({
    intake, ...(o.hours ? { duration: typicalTime(`${o.hours + more} hours`) } : {}),
    ...(consent && !o.consent_at ? { consent_at: new Date().toISOString(), consent_text: CONSENT } : {}),
  }).eq("id", o.id).select("*").single())) as ServiceOrder;
}

/** "You have access now": the time starts. A second press changes nothing. */
export async function giveAccess(o: ServiceOrder, by: "customer" | "founder", note = ""): Promise<ServiceOrder | null> {
  const x = (await must(orders().update({ access: { ...o.access, by, ...(note ? { note } : {}) }, access_at: new Date().toISOString(), reminders: 0 }).eq("id", o.id).eq("status", "accepted").is("access_at", null).select("*").maybeSingle())) as ServiceOrder | null;
  if (!x) return null;
  if (by === "customer") await tell(x, "access", [...intakeLines(x.intake).filter(([k]) => ["Built with", "Hosted at", "The files are at", "Who can change the domain", "Needed by", "Who says OK"].includes(k)).map(([k, v]) => `${k}: ${v}`), note ? `Note: “${note}”` : ""].filter(Boolean).join("\n"));
  await noted(x, by === "customer" ? "let us in, the time starts now" : "access is there, the time starts now");
  return x;
}
/** Somebody else looks after the website: the founder calls him. */
export async function nameHelper(o: ServiceOrder, helper: { name: string; contact: string }, note = ""): Promise<ServiceOrder> {
  const x = (await must(orders().update({ access: { ...o.access, helper, ...(note ? { note } : {}) } }).eq("id", o.id).select("*").single())) as ServiceOrder;
  await tell(x, "helper", `${helper.name}: ${helper.contact}${note ? `\nNote: “${note}”` : ""}`);
  await noted(x, `the website is looked after by ${helper.name}, ${helper.contact}`);
  return x;
}

/** The founder found more than planned. The work stops until the customer has decided. */
export async function askBigger(id: string, more: { paise: number; price_text?: string | null; hours: number | null; reason: string }): Promise<{ order: ServiceOrder; way: string | null } | string> {
  const o = await orderById(id);
  if (!o || o.kind !== "repair" || o.status !== "accepted") return "Only a repair that is running can get a new price.";
  if (o.change && !o.change.answer) return "They have not answered your last new price yet.";
  if (more.paise <= o.total_paise) return `The new price must be above the present price (${price(o)}).`;
  const change: Change = { paise: more.paise, price_text: more.price_text ?? null, hours: more.hours, reason: more.reason, at: new Date().toISOString() };
  const x = (await must(orders().update({ change }).eq("id", id).eq("status", "accepted").select("*").maybeSingle())) as ServiceOrder | null;
  if (!x) return "This order is not open any more.";
  const way = await deliver(x, "bigger").catch(async (e: unknown) => { await recordFailure("order: new price", e); return null; });
  await noted(x, `asked for a new price: ${changePrice(change)} (before ${price(o)})${way ? `, sent by ${way}` : ""}`);
  return { order: x, way };
}
/** Yes or no of the customer to the new price. Only the first answer counts. */
export async function answerBigger(o: ServiceOrder, answer: "yes" | "no"): Promise<ServiceOrder | null> {
  const c = o.change;
  if (!c || c.answer || o.status !== "accepted") return null;
  const change: Change = { ...c, answer, answered_at: new Date().toISOString() }, more = extraTime(o.intake).reduce((n, x) => n + x.hours, 0), before = price(o);
  const x = (await must(orders().update({
    change, ...(answer === "yes" ? { total_paise: c.paise, price_text: c.price_text ?? null, ...(c.hours ? { hours: c.hours, duration: typicalTime(`${c.hours + more} hours`) } : {}) } : {}),
  }).eq("id", o.id).eq("status", "accepted").is("change->>answer", null).select("*").maybeSingle())) as ServiceOrder | null;
  if (!x) return null;
  await tell(x, answer === "yes" ? "bigger-yes" : "bigger-no", answer === "yes" ? `Before: ${before}` : `They keep ${before}. Asked: ${changePrice(c)}`);
  await noted(x, answer === "yes" ? `said yes to the new price ${changePrice(c)}` : `said no to the new price ${changePrice(c)}`);
  return x;
}

/** The rule on every page: not repaired, not paid. The money of a first half is sent back by the founder in Admin › Payments. */
export async function cannotRepair(id: string, reason: string): Promise<{ order: ServiceOrder; way: string | null } | null> {
  const before = await orderById(id);
  if (!before || before.kind !== "repair") return null;
  const o = (await must(orders().update({ status: "stopped", report: { ...before.report, sorry: reason } }).eq("id", id).in("status", ["sent", "accepted"]).select("*").maybeSingle())) as ServiceOrder | null;
  if (!o) return null;
  const way = await deliver(o, "sorry").catch(async (e: unknown) => { await recordFailure("order: cannot repair", e); return null; });
  await tell(o, "sorry", [way ? `Told by ${way}.` : `Please tell them yourself: ${orderUrl(o)}`, o.first_paid_at ? `Please send the first half back now: ${formatPaise(o.first_paise)}, in Admin → Payments.` : "Nothing was paid."].join("\n"));
  await noted(o, `could not be repaired: ${reason}`);
  return { order: o, way };
}

/** The customer has taken our access back. */
export async function accessRemoved(o: ServiceOrder): Promise<boolean> {
  const x = await must(orders().update({ access_removed_at: new Date().toISOString() }).eq("id", o.id).in("status", ["paid", "stopped"]).is("access_removed_at", null).select("id").maybeSingle());
  if (x) await noted(o, "took our access back");
  return !!x;
}

/** Everybody who said yes but has not let us in: two reminders, then the founder calls. */
export async function remindAccess(now: Date): Promise<number> {
  let sent = 0;
  for (const o of await openOrders(["accepted"])) {
    const step = accessStep(o, now);
    if (!step || o.access.helper) continue;
    const mine = (await must(orders().update({ reminders: o.reminders + 1, reminded_at: now.toISOString() }).eq("id", o.id).eq("reminders", o.reminders).eq("status", "accepted").is("access_at", null).select("*").maybeSingle())) as ServiceOrder | null;
    if (!mine) continue;
    if (step === "tell") await tell(mine, "locked");
    else if (await deliver(mine, "access").catch(() => null)) sent++;
  }
  return sent;
}

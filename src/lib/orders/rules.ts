/**
 * Orders that a customer opens with one link on our website (/order/<token>): a website repair, a meeting,
 * a payment that the founder asks for, or a project quotation. This file has the rules and all texts:
 * no network and no database, so that every case can be tested.
 */
import { formatPaise } from "@/config/catalog";
import { REPAIR_PAY_AFTER_BELOW_PAISE } from "@/config/website-repair";
import { NO_SECRET, SUPPORT_DAYS, looksSecret, type Intake } from "@/config/website-intake";
import { readAnswer, ownWords } from "@/lib/leads-sheet/answers";
import type { ReplyLanguage } from "@/lib/omnichannel/language";

/** Up to this amount a quotation goes out by itself. Above it the founder is asked first, with the reasons for the price. */
export const AUTO_LIMIT_PAISE = 5_000_000;
/** The founder can stop a quotation during this time. */
export const HOLD_MINUTES = 10;
/** Days after which somebody who has not answered or paid gets a reminder. After the last one the founder is told. */
export const REMIND_DAYS = [2, 5] as const;
export const TELL_FOUNDER_DAYS = 7;
/** Days after the start on which we remind somebody who has not let us in yet. After the last one the founder calls. */
export const ACCESS_DAYS = [1, 3] as const;
export const ACCESS_CALL_DAYS = 5;
/** After the last payment the client appears in the sheet again: offer website care. */
export const CARE_AFTER_DAYS = 30;

export type OrderKind = "repair" | "meeting" | "payment" | "project";
export type OrderStatus = "ask" | "held" | "sent" | "accepted" | "repaired" | "paid" | "stopped";
export type OrderChannel = "email" | "whatsapp" | "instagram" | "telegram" | "admin";
/** How we get into the website: who gave it, a short note (never a password), or the person who looks after the website. */
export interface Access { by?: "customer" | "founder"; note?: string; helper?: { name: string; contact: string } }
/** The work is bigger than planned: the customer decides. */
export interface Change { paise: number; price_text?: string | null; hours: number | null; reason: string; at: string; answer?: "yes" | "no"; answered_at?: string }
/** What stands on the page when the work is finished. "sorry": it could not be repaired. */
export interface Report { copy?: string; wrong?: string; changed?: string; preview?: string; sorry?: string }
export interface ServiceOrder {
  id: string; token: string; number: string; kind: OrderKind; status: OrderStatus; channel: OrderChannel; chat_id: string | null;
  lead_id: string | null; booking_id: string | null; quotation_id: string | null;
  customer_name: string; company_name: string | null; customer_email: string | null; customer_phone: string | null;
  billing: Partial<Record<"address" | "city" | "state" | "postalCode" | "gstin", string>>; country: string;
  title: string; /** Label, value, and a longer explanation. */ facts: Array<[string, string, string?]>; work: string; steps: string[]; duration: string | null; picture: string | null;
  total_paise: number; first_paise: number; price_text: string | null; why: string | null;
  send_at: string | null; sent_at: string | null; opened_at: string | null; accepted_at: string | null; first_paid_at: string | null; repaired_at: string | null; paid_at: string | null;
  reminders: number; reminded_at: string | null; stars: number | null; feedback: string | null; created_at: string; updated_at: string;
  /** Only for a repair. */
  intake: Intake; hours: number | null; consent_at: string | null; consent_text: string | null; access: Access; access_at: string | null; access_removed_at: string | null; change: Change | null; report: Report;
}

/** What is paid before the start: nothing below ₹5,000, else one half in full rupees. */
export function firstPart(totalPaise: number): number {
  return totalPaise < REPAIR_PAY_AFTER_BELOW_PAISE ? 0 : Math.ceil(totalPaise / 200) * 100;
}
export type PayPart = "first" | "rest" | "all";
/** What the customer can pay right now with the button on the page. Null: nothing. */
export function due(o: Pick<ServiceOrder, "kind" | "status" | "country" | "total_paise" | "first_paise" | "first_paid_at">): { part: PayPart; paise: number } | null {
  // Foreign cards are not active at our payment company: customers abroad get the details from the founder.
  if (o.country !== "IN" || o.kind === "project" || !["sent", "accepted", "repaired"].includes(o.status)) return null;
  if (o.kind !== "repair") return { part: "all", paise: o.total_paise };
  if (o.status === "repaired") {
    const paise = o.total_paise - (o.first_paid_at ? o.first_paise : 0);
    return { part: paise === o.total_paise ? "all" : "rest", paise };
  }
  return o.first_paise > 0 && !o.first_paid_at ? { part: "first", paise: o.first_paise } : null;
}
/** A repair that is paid afterwards starts with a yes on the page or in the chat. */
export const canStart = (o: Pick<ServiceOrder, "kind" | "status" | "country" | "first_paise">) => o.kind === "repair" && o.status === "sent" && (o.first_paise === 0 || o.country !== "IN");

export const price = (o: Pick<ServiceOrder, "total_paise" | "price_text">) => o.price_text || formatPaise(o.total_paise);
export function howToPay(o: Pick<ServiceOrder, "kind" | "first_paise" | "total_paise" | "country" | "first_paid_at">): string {
  if (o.kind === "meeting") return "You pay before the meeting. Your time is confirmed as soon as the payment is there.";
  if (o.kind === "payment") return "You pay the full amount with the button on this page.";
  if (o.kind === "project") return "You pay one half before the start and the other half when you have accepted the result.";
  if (o.country !== "IN" || o.first_paise === 0) return "You pay when the repair works, not before.";
  return `You pay ${formatPaise(o.first_paise)} before the start and ${formatPaise(o.total_paise - o.first_paise)} when everything works.`;
}
/** Money came in for it: it can be cancelled, never deleted. */
export const paidOrder = (o: Pick<ServiceOrder, "status" | "first_paid_at" | "paid_at">) => (o.status === "paid" || o.first_paid_at || o.paid_at ? ("paid" as const) : null);
/** One line for the founder and the customer about where the order stands. */
export function stateText(o: ServiceOrder, time: (iso: string) => string): string {
  switch (o.status) {
    case "ask": return "Waits for your OK";
    case "held": return `Goes out at ${o.send_at ? time(o.send_at) : "once"}`;
    case "stopped": return "Stopped";
    case "paid": return "Paid";
    case "repaired": return "Repaired, waiting for the payment";
    case "accepted": {
      if (o.kind !== "repair") return "Accepted";
      if (o.change && !o.change.answer) return "Waits for their OK to the new price";
      return o.access_at ? `Access is there since ${time(o.access_at)}: repair it now` : `${o.first_paid_at ? "First half paid" : "Said yes"}: waits for the access`;
    }
    default: return `${o.kind === "meeting" || o.kind === "payment" ? "Payment page" : "Quotation"} sent${o.opened_at ? ", page opened" : ""}`;
  }
}

const HELD_BACK = /\b(but|already|not|no|none|don'?t|do not|later|busy|wait|vend(aa|a)m|venda|illa|illai|appuram|apparam)\b/;
/** A yes without an "if" or a "but": only this starts something by itself. Everything else is for a person or the assistant. */
export function clearYes(text: string): boolean {
  const t = ownWords(text).toLowerCase();
  return readAnswer(text) === "Send it" && t.length <= 200 && !HELD_BACK.test(t);
}

/** Why this price: the founder reads it before the quotation goes out. */
export function whyRepair(l: { fault: string | null; work_now: string | null; duration: string | null; price_now: string | null }): string {
  return [`Problem: ${l.fault || "not written down"}`, `Work: ${l.work_now || "repair"}`, `Time: ${l.duration || "not written down"}`, `Price from our list: ${l.price_now}`].join("\n");
}

export type OrderEvent = "waiting" | "ask" | "sent" | "failed" | "accepted" | "opened" | "first" | "paid" | "silent" | "problem" | "stars" | "access" | "helper" | "locked" | "bigger-yes" | "bigger-no" | "sorry";
/** The message to the founder. */
export function founderNote(o: ServiceOrder, event: OrderEvent, extra = ""): { title: string; lines: string[] } {
  const who = o.company_name || o.customer_name, code = o.number.split("-").at(-1);
  const what = o.kind === "meeting" ? "meeting" : o.kind === "payment" ? "payment page" : "quotation";
  const head = [`${o.title}`, `Price: ${price(o)}`];
  switch (event) {
    case "waiting": return { title: `⏳ ${what === "quotation" ? "Quotation" : "Order"} for ${who} goes out in ${HOLD_MINUTES} minutes`, lines: [...head, o.why ?? "", `Way: ${o.channel}`, "", "Answer STOP to hold it."] };
    case "ask": return { title: `❓ May I send this quotation to ${who}?`, lines: [...head, o.why ?? "", "", extra || `The price is above ${formatPaise(AUTO_LIMIT_PAISE)}, so I ask you first.`, `Answer SEND ${code} to send it, or STOP ${code} to drop it.`] };
    case "sent": return { title: `📤 The ${what} for ${who} was sent`, lines: [...head, `Way: ${o.channel}`, extra] };
    case "failed": return { title: `⚠️ The ${what} for ${who} could not be sent`, lines: [...head, extra, `Send the link yourself, or answer SEND ${code} to try again.`] };
    case "accepted": return { title: `✅ ${who} said yes`, lines: [...head, o.work, o.customer_phone ? `Phone: ${o.customer_phone}` : "", extra, "They see now how to let us in. I tell you as soon as the access is there. The time starts then.", `Are you in already? Answer ACCESS ${code}.`] };
    case "first": return { title: `💰 ${who} paid the first half`, lines: [...head, o.work, o.customer_phone ? `Phone: ${o.customer_phone}` : "", o.access_at ? "The access is there already: please start." : `They see now how to let us in. I tell you as soon as the access is there. The time starts then. Are you in already? Answer ACCESS ${code}.`] };
    case "access": return { title: `🔑 ${who} has let us in: the time starts now`, lines: [...head, o.work, o.duration ?? "", extra, "Save a copy of the website first. The steps for this hosting stand in Admin → Leads Sheet.", `When it works, answer REPAIRED ${code}: what you changed. The payment page then goes out by itself.`] };
    case "helper": return { title: `📞 Please call the person who looks after the website of ${who}`, lines: [...head, extra, "Say that the owner has ordered the repair. Ask for an invitation, never for a password.", `When you are in, answer ACCESS ${code}.`] };
    case "locked": return { title: `🔒 ${who} has not let us in yet`, lines: [...head, o.customer_phone ? `Phone: ${o.customer_phone}` : "", "I have reminded them twice. A short call helps most: you can invite us together.", `When you are in, answer ACCESS ${code}.`] };
    case "bigger-yes": return { title: `✅ ${who} said yes to the new price`, lines: [...head, extra, "Please go on."] };
    case "bigger-no": return { title: `✋ ${who} said no to the new price`, lines: [...head, extra, `Finish what was agreed, or answer CANNOT ${code}: the reason. Then they pay nothing.`] };
    case "sorry": return { title: `↩️ ${who} is told that we cannot repair it`, lines: [...head, extra] };
    case "paid": return { title: `💰 ${who} has paid everything`, lines: [...head, extra] };
    case "silent": return { title: `🔕 No answer from ${who} after two reminders`, lines: [...head, o.customer_phone ? `Phone: ${o.customer_phone}` : "", "I do not write again. A short call may help."] };
    case "problem": return { title: `🛟 ${who} has a problem with the page`, lines: [...head, extra, `Ticket in Admin → Support.`] };
    case "stars": return { title: `⭐ ${o.stars ?? ""} of 5 from ${who}`, lines: [o.title, extra] };
    default: return { title: `👀 ${who} opened the page`, lines: head };
  }
}

export const changePrice = (c: Change) => c.price_text || formatPaise(c.paise);
export interface Card { text: string; button: string }
type Say = "wait" | "offer" | "started" | "again" | "repaired" | "remind" | "first" | "paid" | "no" | "later" | "meeting" | "confirmed" | "stars" | "access" | "bigger" | "sorry";
/** What was wrong and what we did: from the founder's report, else from the quotation. */
export function reportOf(o: Pick<ServiceOrder, "report" | "facts" | "work" | "repaired_at">): { wrong: string; changed: string; until: string | null } {
  const until = o.repaired_at ? new Date(Date.parse(o.repaired_at) + SUPPORT_DAYS * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : null;
  return { wrong: o.report.wrong || o.facts.find(([k]) => k === "What is wrong")?.[1] || "", changed: o.report.changed || o.work, until };
}
/** Is the same fault still covered? */
export const inSupport = (o: Pick<ServiceOrder, "kind" | "repaired_at">, now: Date): boolean => o.kind === "repair" && !!o.repaired_at && now.getTime() - Date.parse(o.repaired_at) <= SUPPORT_DAYS * 86_400_000;
/** The texts for the chat, in the way the customer writes: English, or Tamil in English letters. */
export function chatText(say: Say, o: ServiceOrder | null, language: ReplyLanguage, extra = ""): Card {
  const ta = language !== "english", d = o ? due(o) : null, amount = d ? formatPaise(d.paise) : "";
  const rows = (o?.facts ?? []).map(([k, v]) => `**${k}:** ${v}`).join("\n");
  const pay = !o ? "" : !ta ? howToPay(o) : o.kind !== "repair" ? "" : o.country !== "IN" || o.first_paise === 0 ? "Repair work aana piragu mattum pay pannunga, munnadi venda." : `Start-ku munnadi ${formatPaise(o.first_paise)}, ellam work aana piragu ${formatPaise(o.total_paise - o.first_paise)}.`;
  const open = ta ? "Open pannunga" : "Open the page", payNow = `Pay ${amount}`;
  switch (say) {
    case "wait": return { button: "", text: ta ? "Nandri! Vikash ippo picture-um price-um ready panraar. Innum 10 nimishathula inga varum." : "Thank you! Vikash prepares the picture and the price for you now. You get them here in about 10 minutes." };
    case "offer": {
      const about = [`**${o!.title}**`, rows, `**${ta ? "Enna panrom" : "What we do"}:** ${o!.work}`, o!.duration ? `**${ta ? "Neram" : "Time"}:** ${o!.duration}` : "", `**Price:** ${price(o!)}`].filter(Boolean).join("\n");
      return { button: d ? "Open and start" : open, text: `${about}\n\n${pay} ${ta ? "Ella details-um namma page-la irukku. Start pannalama?" : "All details are on our page. Shall we start?"}` };
    }
    case "started": return { button: ta ? "Access kudunga" : "Let us in", text: ta ? "Nandri! Unga project start aagiduchu. Ippo unga website-ku engaluku access venum. Page-la unga hosting company-a choose pannunga, adhula irukka chinna steps follow pannunga. Password yaarukum anuppa vendam. Vera oruthar website-a paathukita, avanga name-um phone number-um page-la ezhudhunga." : "Thank you, your project has started. We now need to get into your website. Please open your page, choose your hosting company and follow the short steps. Never send a password. If somebody else looks after your website, write the name and the phone number there." };
    case "again": return { button: payNow, text: ta ? `Super! Start panna, indha page-la ${amount} pay pannunga. Unga details ellam already fill aagi irukku.` : `Great! To start, please pay ${amount} on this page. Your details are filled in already.` };
    case "repaired": {
      const r = reportOf(o!), what = [r.wrong ? `**${ta ? "Problem" : "What was wrong"}:** ${r.wrong}` : "", `**${ta ? "Enna pannom" : "What we changed"}:** ${r.changed}`].filter(Boolean).join("\n");
      return { button: d ? payNow : open, text: ta ? `Unga website ippo sari aagiduchu. Neenga oru thadava paarunga.\n\n${what}\n\n${d ? `Ellam sari-na, indha page-la ${amount} pay pannunga. ` : ""}Adhe problem ${SUPPORT_DAYS} naal-la thirumba vandha, naanga marubadiyum sari panrom, puthu bill illa.` : `Your website is repaired. Please have a look at it.\n\n${what}\n\n${d ? `If everything is fine, you can pay ${amount} on this page. ` : ""}${SUPPORT_DAYS} days of support are included: if the same fault comes back, we repair it again without a new invoice.` };
    }
    case "access": return { button: ta ? "Access kudunga" : "Let us in", text: ta ? `Oru chinna reminder: ${o!.title} start panna unga website-ku access venum. Page-la 2 nimisham pothum. Doubt irundha inga kelunga, naanga phone-la help panrom.` : `A short reminder: to start with “${o!.title}” we need to get into your website. It takes about two minutes on this page. Do you need help? Just write here, and we do it together on the phone.` };
    case "bigger": return { button: ta ? "Paathu sollunga" : "Read and decide", text: ta ? `Unga website-la work konjam perusa irukku: ${o!.change!.reason}\n\n**Puthu price:** ${changePrice(o!.change!)} (munnadi ${price(o!)})\n\nNeenga sari-nu sonna mattum naanga adhukku mela panrom.` : `The work on your website is bigger than we saw at first: ${o!.change!.reason}\n\n**New price:** ${changePrice(o!.change!)} (before: ${price(o!)})\n\nWe have stopped and go on only with your OK.` };
    case "sorry": return { button: "", text: ta ? `Mannikanum, indha problem-a engalaala sari panna mudiyala. ${extra}\n\nNeenga edhuvum pay panna vendam.${o!.first_paid_at ? ` Neenga already pay panna ${formatPaise(o!.first_paise)} muzhusa thirumba varum.` : ""}` : `We are sorry, we could not repair this fault. ${extra}\n\nYou pay nothing.${o!.first_paid_at ? ` The ${formatPaise(o!.first_paise)} that you have paid come back to you in full.` : ""}` };
    case "remind": return { button: d ? payNow : open, text: ta ? `Oru chinna reminder: ${o!.title}. Page innum open-a irukku. Edhavadhu doubt irundha inga kelunga.` : `A short reminder about: ${o!.title}. Your page is still open. If you have a question, just ask here.` };
    case "first": {
      const enter = o?.kind === "repair" && !o.access_at;
      return { button: enter ? (ta ? "Access kudunga" : "Let us in") : "", text: ta ? `Nandri, ${extra} vandhuduchu. Unga project start aagiduchu. Invoice-um receipt-um unga email-ku varum.${enter ? " Ippo unga website-ku access venum: page-la irukka chinna steps follow pannunga. Password anuppa vendam." : ""}` : `Thank you, we have received ${extra}. Your project has started. The invoice and the receipt come to your email address.${enter ? " Now we need to get into your website: please follow the short steps on your page. Never send a password." : ""}` };
    }
    case "paid": return { button: "", text: ta ? `Nandri, ${extra} vandhuduchu. Invoice-um receipt-um unga email-ku varum. Ungaloda work panna romba sandhosham.` : `Thank you, we have received ${extra}. The invoice and the receipt come to your email address. It was a pleasure to work for you.` };
    case "no": return { button: "", text: ta ? "Sari, purinjudhu. Naanga ini message anuppa maattom. Unga business nalla nadakka vaazhthukkal." : "Understood. We will not write to you again. We wish you and your business all the best." };
    case "later": return { button: "", text: ta ? `Sari, ${extra} appo pesalaam. Munnadiye venum-na inga oru message anuppunga.` : `Of course. We will write to you again on ${extra}. If you need it earlier, just send a message here.` };
    case "meeting": return { button: payNow, text: ta ? `**Unga meeting**\n${rows}\n\nIndha page-la ${amount} pay pannina udane confirm aagidum. Indha time 15 nimisham ungalukaga vechirukom.` : `**Your meeting**\n${rows}\n\nPlease pay ${amount} on this page to confirm it. We keep this time for you for 15 minutes.` };
    case "confirmed": return { button: "Open Google Meet", text: ta ? `**Meeting confirm aagiduchu**\n${rows}\n\nCalendar invitation unga email-ku vandhirukum. Time maatha venum-na "change meeting" nu anuppunga.` : `**Your meeting is confirmed**\n${rows}\n\nThe calendar invitation is in your mailbox. To change the time, write "change meeting".` };
    default: return { button: ta ? "Star kudunga" : "Give your stars", text: ta ? "Namma work epdi irundhuchu? Oru nimisham-la 1 to 5 star kudunga." : "How was our work? It takes one minute to give us 1 to 5 stars." };
  }
}

/** The same steps as an email. */
export function emailText(say: "offer" | "repaired" | "remind" | "started" | "access" | "bigger" | "sorry", o: ServiceOrder): { subject: string; title: string; paragraphs: string[]; button: string } {
  const d = due(o), amount = d ? formatPaise(d.paise) : "", site = o.facts.find(([k]) => k === "Website")?.[1] ?? "your website";
  switch (say) {
    case "offer": return { subject: `The picture and the price for ${site}`, title: o.title, button: d ? "Open and start" : "Open the quotation", paragraphs: ["Thank you for your answer. Here is the picture, what we do, and the price.", `${howToPay(o)} You see all details on our page, and you start with one tap.`, "Do you have a question? Just answer this email."] };
    case "started": return { subject: `We start with ${site}: please let us in`, title: "Thank you, your project has started", button: "Let us in", paragraphs: ["We now need to get into your website. Open your page, choose your hosting company and follow the short steps. It takes about two minutes.", "Please never send a password. You invite us, and you can take the access back at any time.", "Does somebody else look after your website? Write the name and the phone number on the page, and we call them.", `The time starts when we are in. ${howToPay(o)}`] };
    case "access": return { subject: `One thing is missing for ${site}`, title: "Please let us in", button: "Let us in", paragraphs: [`To start with “${o.title}” we need to get into your website. The steps for your hosting company stand on your page. It takes about two minutes.`, "Do you need help? Answer this email with a time that suits you, and we do it together on the phone.", "Please never send a password."] };
    case "bigger": return { subject: `Please decide: new price for ${site}`, title: "The work is bigger than planned", button: "Read and decide", paragraphs: ["We have stopped, because we found more than we saw at first.", o.change!.reason, `New price: ${changePrice(o.change!)}. Before it was ${price(o)}.`, "We go on only with your OK. If you say no, you pay nothing for the additional work."] };
    case "sorry": return { subject: `We could not repair ${site}`, title: "We are sorry", button: "Open your order", paragraphs: ["We could not repair this fault.", o.report.sorry ?? "", `You pay nothing.${o.first_paid_at ? ` The ${formatPaise(o.first_paise)} that you have paid come back to you in full. You get a message as soon as the money is on its way.` : ""}`, "Please also take our access back. The steps stand on your page."].filter(Boolean) };
    case "repaired": {
      const r = reportOf(o);
      return { subject: `${site} is repaired`, title: "Your website is repaired", button: d ? `Pay ${amount}` : "Open your order", paragraphs: [r.wrong ? `What was wrong: ${r.wrong}.`.replace("..", ".") : "", `What we changed: ${r.changed}.`.replace("..", "."), "Please have a look at your website. If something is not right, press “Problem?” on the page, or answer this email.", d ? `If everything is fine, you can pay ${amount} on this page with UPI, card or net banking. Your details are filled in already.` : "We send you the payment details in a separate email.", `${SUPPORT_DAYS} days of support are included: if the same fault comes back${r.until ? ` until ${r.until}` : ""}, we repair it again without a new invoice.`].filter(Boolean) };
    }
    default: return { subject: `Your page is still open: ${o.title}`, title: "A short reminder", button: d ? `Open and pay ${amount}` : "Open the quotation", paragraphs: [`Your page for “${o.title}” is still open.`, d ? `You can pay ${amount} there with UPI, card or net banking.` : `${howToPay(o)} One tap on the page is enough, and we start.`, "If you do not need it, answer “no”, and we do not write again."] };
  }
}

export type FounderOrder =
  | { act: "stop"; name: string } | { act: "send"; name: string } | { act: "access"; name: string }
  | { act: "repaired"; name: string; note?: string } | { act: "cannot"; name: string; note?: string }
  | { act: "bigger"; name: string; rupees: number; hours: number | null; note: string };
/**
 * "STOP", "SEND LIT-2026-1001", "ACCESS 1001", "REPAIRED 1001: the certificate was renewed", "CANNOT 1001: the reason",
 * "BIGGER 1001 2,999, 3 hours: the plugin is broken too" from the founder.
 */
export function founderOrder(text: string): FounderOrder | null {
  const t = text.trim();
  const more = /^bigger\s+([\w-]{3,20})[\s,:]+(?:₹|rs\.?|inr)?\s*([\d,]{3,9})(?:\s*(?:rupees|rs))?(?:[\s,]+(\d{1,2})\s*hours?)?\s*[:,-]\s*([\s\S]{5,500})$/i.exec(t);
  if (more) return { act: "bigger", name: more[1], rupees: Number(more[2].replace(/,/g, "")), hours: more[3] ? Number(more[3]) : null, note: more[4].trim() };
  const told = /^(repaired|cannot)\s+([^:\n]{2,60}?)\s*:\s*([\s\S]{3,900})$/i.exec(t);
  if (told) return { act: told[1].toLowerCase() as "repaired" | "cannot", name: told[2].trim(), note: told[3].trim() };
  const m = /^(stop|hold|niruthu|send|release|repaired|access|cannot)\b[\s:,-]*(?:(?:it|all|the quotation for|quotation for|for)\b)?[\s:,-]*(.{0,80}?)[\s.!]*$/i.exec(t);
  if (!m) return null;
  const word = m[1].toLowerCase(), name = m[2].trim();
  if (word === "access" || word === "cannot") return /\d{3,}$/.test(name) ? { act: word, name } : null; // "Access to …" is a normal sentence.
  return { act: /^(stop|hold|niruthu)$/.test(word) ? "stop" : /^(send|release)$/.test(word) ? "send" : "repaired", name };
}
/** The orders that the founder means: by number, by name, or all of them when he names none. */
export function pickOrders<T extends Pick<ServiceOrder, "number" | "customer_name" | "company_name">>(orders: readonly T[], name: string): T[] {
  const want = name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (!want) return [...orders];
  const digits = /(\d{3,6})$/.exec(want)?.[1];
  return orders.filter((o) => (digits && o.number.endsWith(`-${digits}`)) || [o.company_name, o.customer_name].some((n) => (n ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").includes(want)));
}

/** The next reminder, or that the founder should be told. */
export function reminderStep(o: Pick<ServiceOrder, "kind" | "status" | "sent_at" | "repaired_at" | "reminders">, now: Date): "remind" | "tell" | null {
  if (o.kind === "meeting" || o.kind === "project") return null;
  const from = o.status === "repaired" ? o.repaired_at : o.status === "sent" ? o.sent_at : null;
  if (!from) return null;
  const days = (now.getTime() - Date.parse(from)) / 86_400_000;
  if (o.reminders < REMIND_DAYS.length) return days >= REMIND_DAYS[o.reminders] ? "remind" : null;
  return o.reminders === REMIND_DAYS.length && days >= TELL_FOUNDER_DAYS ? "tell" : null;
}
/** Said yes or paid the first half, but we cannot get into the website yet. */
export function accessStep(o: Pick<ServiceOrder, "kind" | "status" | "accepted_at" | "first_paid_at" | "access_at" | "reminders">, now: Date): "remind" | "tell" | null {
  if (o.kind !== "repair" || o.status !== "accepted" || o.access_at || !o.accepted_at) return null;
  const days = (now.getTime() - Date.parse(o.accepted_at)) / 86_400_000;
  if (o.reminders < ACCESS_DAYS.length) return days >= ACCESS_DAYS[o.reminders] ? "remind" : null;
  return o.reminders === ACCESS_DAYS.length && days >= ACCESS_CALL_DAYS ? "tell" : null;
}
/** Notes that everybody writes on the page. Null: fine. */
export const refuseSecret = (text: string | null | undefined): string | null => (looksSecret(text) ? NO_SECRET : null);

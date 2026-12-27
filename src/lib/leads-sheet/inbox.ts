import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { suppressEmail } from "@/lib/email/suppression";
import { notifyFounder } from "@/lib/omnichannel/founder";
import { COMPANY } from "@/config/company";
import { bouncedAddress, mobileIn, ownWords, readAnswer } from "./answers";
import { indiaToday, nextStep, phoneDigits, showDay, todayList, type Lead } from "./logic";

interface Written { id: string; name: string; email: string; answer: string | null; notes: string | null; replied_at: string | null; whatsapp?: string | null; country?: string }
const FREE_MAIL = /@(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|icloud|me|rediffmail|aol|proton|protonmail|zoho)\./;

/** The businesses that received a letter: their answers belong to the founder, not to the automatic assistant. */
export async function writtenLeads(): Promise<Written[]> {
  const { data, error } = await supabaseAdmin.from("outreach_leads").select("id, name, email, answer, notes, replied_at, whatsapp, country").not("first_on", "is", null).not("email", "is", null).limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []) as Written[];
}
export function leadOf(from: string, leads: Written[]): Written | null {
  const exact = leads.find((l) => l.email === from);
  if (exact || FREE_MAIL.test(from)) return exact ?? null;
  // Somebody else in the same company answers: same domain, for example owner@ instead of info@.
  const domain = from.slice(from.indexOf("@"));
  return leads.find((l) => l.email.endsWith(domain)) ?? null;
}
/** Rows of people who came to us: a chat, a form on our website, or a booked meeting. The others got a letter from us. */
export const cameToUs = (id: string): boolean => /^(chat|web|meeting)-/.test(id);
const newer = (l: Pick<Written, "replied_at">, at: Date) => !l.replied_at || Date.parse(l.replied_at) < at.getTime();

/** An answer from a business: written into the sheet, "no" onto the stop list, and the founder gets a message. */
export async function takeAnswer(l: Omit<Written, "email"> & { email: string | null }, text: string, at: Date, by = ""): Promise<void> {
  if (!newer(l, at)) return;
  const day = indiaToday(at);
  // While we work for this business, "no" and "later" are part of the talk and not an answer to our letter.
  const { data: running } = await supabaseAdmin.from("service_orders").select("id").eq("lead_id", l.id).in("status", ["accepted", "repaired", "paid"]).limit(1).maybeSingle();
  const answer = running ? "Send it" : readAnswer(text);
  const words = ownWords(text).replace(/\s+/g, " ").slice(0, 400);
  // A mobile number in an answer by email: from now on the WhatsApp button is there, too.
  const mobile = !by && !l.whatsapp && l.country === "IN" && answer !== "No" ? mobileIn(text, COMPANY.phone) : null;
  const { error } = await supabaseAdmin.from("outreach_leads").update({ ...(mobile ? { whatsapp: mobile } : {}), answer, answer_on: day, replied_at: at.toISOString(), notes: `${showDay(day)}${by ? `, ${by}` : ""}: “${words}”${l.notes ? `\n${l.notes}` : ""}`.slice(0, 4000) }).eq("id", l.id);
  if (error) throw new Error(error.message);
  // Only for our letters: a customer who asked us himself still gets his invoice after a "no".
  if (answer === "No" && l.email && !cameToUs(l.id)) await suppressEmail(l.email, "manual", "answer-no");
  const about = running ? `${by || "Email"}, during the work: “${words.slice(0, 300)}”` : `${by ? `${by} answer` : "Answer"} to your letter: ${answer}. “${words.slice(0, 300)}”${mobile ? `. Mobile number: ${mobile}` : ""}`;
  await notifyFounder({ kind: "lead", name: l.name, email: l.email ?? "", topic: about }, `lead-answer:${l.id}:${at.getTime()}`);
  // A clear yes by email starts the quotation, or the work. In a chat the assistant does the same and answers there.
  if (!by) {
    const { onAnswer } = await import("@/lib/orders/service");
    await onAnswer(l.id, text, { channel: "email" });
  }
}
/**
 * A WhatsApp message from a business that we wrote to. It is written into the sheet like an answer by email.
 */
export async function takeChatAnswer(phone: string, text: string, at: Date): Promise<{ id: string; name: string } | null> {
  const digits = phoneDigits(phone).slice(-10);
  if (digits.length < 8) return null;
  const { data, error } = await supabaseAdmin.from("outreach_leads").select("id, name, email, answer, notes, replied_at, phone, whatsapp").not("first_on", "is", null).eq("archived", false).limit(3000);
  if (error) throw new Error(error.message);
  const lead = (data ?? []).find((l) => [l.whatsapp, l.phone].some((p) => phoneDigits(p).slice(-10) === digits));
  if (!lead) return null;
  // Somebody who wrote to us first keeps talking to the assistant; the sheet only notes that there is news.
  // As soon as he has a quotation from us, a "yes" counts here as well.
  const { data: open } = cameToUs(lead.id) ? await supabaseAdmin.from("service_orders").select("id").eq("lead_id", lead.id).in("kind", ["repair", "project"]).not("status", "in", "(ask,held,paid,stopped)").limit(1).maybeSingle() : { data: null };
  if (cameToUs(lead.id) && !open) {
    if (!lead.replied_at || at.getTime() - Date.parse(lead.replied_at) > 12 * 3_600_000) await takeAnswer(lead, text, at, "WhatsApp");
    return null;
  }
  await takeAnswer(lead, text, at, "WhatsApp");
  return { id: lead.id, name: lead.name };
}
const COUNTRY_OF: ReadonlyArray<[string, string]> = [["91", "IN"], ["971", "AE"], ["353", "IE"], ["65", "SG"], ["60", "MY"], ["94", "LK"], ["61", "AU"], ["64", "NZ"], ["44", "GB"], ["1", "US"]];
/** Somebody wrote to us in a chat and shows real interest: a new row in the sheet, one for each chat. */
export async function addChatLead(c: { channel: string; chatId: string; name: string; phone: string | null; email: string | null; topic: string; words: string }, at: Date): Promise<void> {
  const id = `chat-${c.channel}-${c.chatId}`.toLowerCase().slice(0, 160), digits = phoneDigits(c.phone), day = indiaToday(at);
  const { data: last, error: readError } = await supabaseAdmin.from("outreach_leads").select("no").order("no", { ascending: false }).limit(1).maybeSingle();
  if (readError) throw new Error(readError.message);
  const by = c.channel === "whatsapp" ? "WhatsApp" : "Form";
  const { error } = await supabaseAdmin.from("outreach_leads").upsert({
    id, no: (last?.no ?? 0) + 1, priority: "Own lead", region: "Came to us", country: COUNTRY_OF.find(([p]) => digits.startsWith(p))?.[1] ?? "IN",
    name: c.name.slice(0, 200) || "New chat", phone: digits ? `+${digits}` : null, whatsapp: c.channel === "whatsapp" && digits ? `+${digits}` : null, email: c.email?.toLowerCase() ?? null, email_source: c.email ? "their message" : null,
    trade: c.topic.slice(0, 120), looked_on: day, still_there: true, first_on: day, way: by, answer: "Other answer", answer_on: day, replied_at: at.toISOString(),
    notes: `${showDay(day)}, ${c.channel}: “${c.words.replace(/\s+/g, " ").slice(0, 600)}”`,
  }, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}

/** The state of the sheet in a few lines, for the founder's own chat on WhatsApp. */
export async function sheetDigest(now = new Date()): Promise<string> {
  const { data, error } = await supabaseAdmin.from("outreach_leads").select("id, no, name, email, phone, whatsapp, priority, archived, checked_on, looked_on, still_there, recheck, recheck_on, first_on, second_on, third_on, answer, answer_on, quote_on, paid_on, again_on").eq("archived", false).limit(3000);
  if (error) throw new Error(error.message);
  const leads = (data ?? []) as unknown as Lead[], today = indiaToday(now), { due } = todayList(leads, today), fresh = leads.filter((l) => l.answer_on === today);
  const line = (l: Lead) => `- ${l.name}${l.whatsapp || l.phone ? `, ${l.whatsapp || l.phone}` : ""}: ${nextStep(l, today).text}`;
  return [
    `LEADS SHEET: ${leads.length} businesses, ${leads.filter((l) => l.first_on).length} contacted, ${leads.filter((l) => l.answer && l.answer !== "Came back").length} answers, ${leads.filter((l) => l.paid_on).length} clients.`,
    `Due today: ${due.length}`, ...due.slice(0, 8).map(line),
    `Answers today: ${fresh.length}`, ...fresh.slice(0, 8).map((l) => `- ${l.name}: ${l.answer}`),
  ].join("\n");
}
/** A letter that came back: nobody writes to this address again; the sheet shows the phone or the form. */
export async function takeBounce(text: string, leads: Written[]): Promise<boolean> {
  const email = bouncedAddress(text, new Set(leads.map((l) => l.email)));
  if (!email) return false;
  await suppressEmail(email, "bounce", "inbox");
  return true;
}

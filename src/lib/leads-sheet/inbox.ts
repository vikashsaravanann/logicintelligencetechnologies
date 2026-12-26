import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { suppressEmail } from "@/lib/email/suppression";
import { notifyFounder } from "@/lib/omnichannel/founder";
import { bouncedAddress, ownWords, readAnswer } from "./answers";
import { indiaToday, showDay } from "./logic";

interface Written { id: string; name: string; email: string; answer: string | null; notes: string | null; replied_at: string | null }
const FREE_MAIL = /@(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|icloud|me|rediffmail|aol|proton|protonmail|zoho)\./;

/** The businesses that received a letter: their answers belong to the founder, not to the automatic assistant. */
export async function writtenLeads(): Promise<Written[]> {
  const { data, error } = await supabaseAdmin.from("outreach_leads").select("id, name, email, answer, notes, replied_at").not("first_on", "is", null).not("email", "is", null).limit(2000);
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
const newer = (l: Written, at: Date) => !l.replied_at || Date.parse(l.replied_at) < at.getTime();

/** An answer from a business: written into the sheet, "no" onto the stop list, and the founder gets a message. */
export async function takeAnswer(l: Written, text: string, at: Date): Promise<void> {
  if (!newer(l, at)) return;
  const answer = readAnswer(text), day = indiaToday(at);
  const words = ownWords(text).replace(/\s+/g, " ").slice(0, 400);
  const { error } = await supabaseAdmin.from("outreach_leads").update({ answer, answer_on: day, replied_at: at.toISOString(), notes: `${showDay(day)}: “${words}”${l.notes ? `\n${l.notes}` : ""}`.slice(0, 4000) }).eq("id", l.id);
  if (error) throw new Error(error.message);
  if (answer === "No") await suppressEmail(l.email, "manual", "answer-no");
  await notifyFounder({ kind: "lead", name: l.name, email: l.email, topic: `Answer to your letter: ${answer}. “${words.slice(0, 160)}”` }, `lead-answer:${l.id}:${at.getTime()}`);
}
/** A letter that came back: nobody writes to this address again; the sheet shows the phone or the form. */
export async function takeBounce(text: string, leads: Written[]): Promise<boolean> {
  const email = bouncedAddress(text, new Set(leads.map((l) => l.email)));
  if (!email) return false;
  await suppressEmail(email, "bounce", "inbox");
  return true;
}

import "server-only";
import { CHAT_MEETING_TYPE } from "@/config/booking";
import { resolveCatalogItem } from "@/config/catalog";
import { siteUrl } from "@/lib/payments/checkout";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { bookingCheck, oneAtATime } from "@/lib/forms/earlier";
import { insertLead } from "@/lib/forms/persist";
import { recordFailure } from "@/lib/ops/failure";
import { formatConsultationDateTime, getConsultationDurationMinutes, slotProblem } from "@/lib/calendar/consultation-ics";
import { chatText, due } from "@/lib/orders/rules";
import { meetingPage, orderUrl } from "@/lib/orders/service";
import { detectLanguage } from "./language";
import { sendCard, sendChoices, type InboundMessage } from "./channels";
import { freeSlots, menuChoices, missing, pickSlot, serviceAnswer, slotTitle, takeDetails, wantsChange, wantsFounder, wantsMeeting, wantsMenu, type MeetingState } from "./chat-flows-pure";

const MINUTES = getConsultationDurationMinutes(CHAT_MEETING_TYPE), ZONE = "Asia/Kolkata";
const setPending = (msg: InboundMessage, pending: MeetingState | null) => supabaseAdmin.from("channel_chats").update({ pending }).eq("channel", msg.channel).eq("chat_id", msg.chatId);

/** Everything that already stands in the founder's calendar or is booked on the website. */
async function openTimes(now = new Date()): Promise<string[]> {
  const until = new Date(now.getTime() + 21 * 86_400_000);
  const { busyTimes } = await import("@/lib/google/account");
  const [calendar, { data: booked }] = await Promise.all([
    busyTimes(now, until).catch(async (e: unknown) => { await recordFailure("meeting: calendar", e); return []; }),
    supabaseAdmin.from("bookings").select("slot_time, duration_minutes, status, created_at").gte("slot_time", now.toISOString()).in("status", ["Pending", "Scheduled", "Rescheduled", "Awaiting Payment"]).limit(500),
  ]);
  const taken = (booked ?? []).filter((b) => b.status !== "Awaiting Payment" || now.getTime() - Date.parse(b.created_at) < 15 * 60_000).map((b) => ({ start: Date.parse(b.slot_time), end: Date.parse(b.slot_time) + Number(b.duration_minutes || 45) * 60_000 }));
  return freeSlots([...calendar, ...taken], now, MINUTES);
}
async function offerTimes(msg: InboundMessage, state: MeetingState, ta: boolean): Promise<void> {
  const slots = await openTimes();
  if (!slots.length) {
    await setPending(msg, null);
    await sendCard(msg.channel, msg.chatId, { text: ta ? "Innum 3 vaarathuku ella time-um full. Vikash ungalukku inga message pannuvaar." : "All times of the next three weeks are taken. Vikash writes to you here with a time.", });
    return;
  }
  await must(setPending(msg, { ...state, slots, at: new Date().toISOString() }));
  await sendChoices(msg.channel, msg.chatId, ta ? "Endha time ungalukku okay? (India time, 30 nimisham, Google Meet, ₹49)" : "Which time suits you? (India time, 30 minutes on Google Meet, ₹49)", ta ? "Time choose pannunga" : "Choose a time", slots.map((s, i) => ({ id: `slot:${i}`, title: slotTitle(s) })));
}
async function book(msg: InboundMessage, state: MeetingState, slot: string, ta: boolean): Promise<void> {
  const say = (en: string, tanglish: string) => sendCard(msg.channel, msg.chatId, { text: ta ? tanglish : en });
  const done = slotProblem(slot, ZONE) ? null : await oneAtATime(`slot:${slot}`);
  try {
    const check = done ? await bookingCheck(state.email!, slot) : ({ kind: "held" } as const);
    if (check.kind === "own") {
      await setPending(msg, null);
      await say(`You have a meeting already: ${slotTitle(check.slot)}. To move it, write "change meeting".`, `Ungalukku already oru meeting irukku: ${slotTitle(check.slot)}. Time maatha "change meeting" nu anuppunga.`);
      return;
    }
    if (check.kind !== "free") {
      await say("This time was just taken. Here are the free times:", "Andha time ippo dhaan yaaro book pannitaanga. Free-a irukura time idho:");
      return await offerTimes(msg, state, ta);
    }
    const phone = msg.channel === "whatsapp" ? `+${msg.chatId}` : null;
    const row = { name: state.name!, email: state.email!, phone, company: null, consultation_type: CHAT_MEETING_TYPE, slot_time: slot, duration_minutes: MINUTES, timezone: ZONE, notes: state.topic ?? null, status: "Awaiting Payment" };
    let id: string | null = null;
    if (check.reuse) id = (await must(supabaseAdmin.from("bookings").update({ ...row, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", check.reuse).eq("status", "Awaiting Payment").select("id").maybeSingle()))?.id ?? null;
    if (!id) {
      const stored = await insertLead("bookings", row);
      if (!stored.ok) throw new Error(stored.message);
      id = stored.id;
    }
    const fee = resolveCatalogItem("consultation", "consultation", {})!.totalPaise;
    const o = await meetingPage({ bookingId: id!, name: state.name!, email: state.email!, phone, topic: state.topic!, founder: state.founder, when: formatConsultationDateTime(slot, ZONE), minutes: MINUTES, paise: fee, channel: msg.channel, chatId: msg.chatId });
    await setPending(msg, null);
    const card = chatText("meeting", { ...o, facts: o.facts.slice(0, 3).map(([k, v]) => [k, v]) }, ta ? "tanglish" : "english");
    await sendCard(msg.channel, msg.chatId, { ...card, url: due(o) ? orderUrl(o) : undefined });
  } finally {
    await done?.();
  }
}
/** A meeting that is paid already gets a new time or is cancelled, in the calendar too. */
async function changeMeeting(msg: InboundMessage, what: "change" | "cancel", ta: boolean): Promise<boolean> {
  const o = await must(supabaseAdmin.from("service_orders").select("id, booking_id").eq("channel", msg.channel).eq("chat_id", msg.chatId).eq("kind", "meeting").not("booking_id", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle());
  const b = o ? await must(supabaseAdmin.from("bookings").select("*").eq("id", o.booking_id).maybeSingle()) : null;
  if (!b || Date.parse(b.slot_time) < Date.now() || /cancel/i.test(b.status)) return false;
  if (what === "change") {
    await offerTimes(msg, { flow: "meeting", name: b.name, email: b.email, topic: b.notes ?? "Meeting", change: b.id, at: new Date().toISOString() }, ta);
    return true;
  }
  const paid = b.status !== "Awaiting Payment";
  await must(supabaseAdmin.from("bookings").update({ status: "Cancelled", updated_at: new Date().toISOString() }).eq("id", b.id));
  await supabaseAdmin.from("service_orders").update({ status: "stopped" }).eq("id", o!.id).neq("status", "paid");
  const { moveMeet } = await import("@/lib/google/account");
  await moveMeet(b.calendar_event_id, b.slot_time, null, MINUTES).catch((e: unknown) => recordFailure("meeting: cancel in the calendar", e));
  const { notifyFounder } = await import("./founder");
  await notifyFounder({ kind: "order", title: `❌ ${b.name} cancelled the meeting`, lines: [`It was on ${slotTitle(b.slot_time)}.`, paid ? "The fee of ₹49 is paid. Please offer another time, or give it back in Admin → Payments." : "Nothing was paid."] }, `meeting-cancel:${b.id}`);
  await sendCard(msg.channel, msg.chatId, { text: ta ? `Unga meeting cancel aagiduchu.${paid ? " ₹49 pathi Vikash ungalukku inga message pannuvaar." : ""}` : `Your meeting is cancelled.${paid ? " Vikash writes to you here about the ₹49." : ""}` });
  return true;
}
async function moveTo(msg: InboundMessage, state: MeetingState, slot: string, ta: boolean): Promise<void> {
  const b = await must(supabaseAdmin.from("bookings").select("*").eq("id", state.change!).maybeSingle());
  await setPending(msg, null);
  if (!b) return;
  if (b.status === "Awaiting Payment" || !b.calendar_event_id) {
    await must(supabaseAdmin.from("bookings").update({ slot_time: slot, updated_at: new Date().toISOString() }).eq("id", b.id));
    if (b.status === "Awaiting Payment") return await book(msg, { ...state, change: undefined }, slot, ta);
    const { autoScheduleConsultation } = await import("@/lib/bookings/auto-meet");
    await autoScheduleConsultation(b.id);
    return;
  }
  const { moveMeet } = await import("@/lib/google/account");
  await moveMeet(b.calendar_event_id, b.slot_time, slot, MINUTES).catch((e: unknown) => recordFailure("meeting: move in the calendar", e));
  const { confirmConsultation } = await import("@/lib/bookings/confirm-consultation");
  const r = await confirmConsultation(b, b.calendar_event_id, slot); // sends the new email and the message in this chat
  const { notifyFounder } = await import("./founder");
  await notifyFounder({ kind: "order", title: `🔁 ${b.name} moved the meeting`, lines: [`From ${slotTitle(b.slot_time)} to ${slotTitle(slot)}.`, r.ok ? "The new invitation is sent." : `The email was not sent: ${r.message}`] }, `meeting-move:${b.id}:${slot}`);
}

/** Handles the fixed steps. True: this message is answered. False: the assistant answers it. */
export async function runChatFlow(msg: InboundMessage): Promise<boolean> {
  const text = msg.text.trim(), ta = !["english", null].includes(detectLanguage(text));
  const service = msg.choice ? serviceAnswer(msg.choice) : null;
  if (service) return await sendCard(msg.channel, msg.chatId, { text: service.text, button: "See the details", url: `${siteUrl()}${service.path}` });
  if (wantsMenu(text) && msg.channel === "whatsapp") return await sendChoices(msg.channel, msg.chatId, "Here is what we do, with the starting prices. Choose one to see the details.", "Our services", menuChoices());
  const change = wantsChange(text);
  if (change && (await changeMeeting(msg, change, ta))) return true;

  const { data } = await supabaseAdmin.from("channel_chats").select("pending, deal_email").eq("channel", msg.channel).eq("chat_id", msg.chatId).maybeSingle();
  const old = data?.pending as MeetingState | null, running = old?.flow === "meeting" && Date.now() - Date.parse(old.at) < 24 * 3_600_000 ? old : null;
  const start = msg.choice === "meeting" || wantsMeeting(text);
  if (!running && !start) return false;
  if (running && /^(no|cancel|stop|vendam|venda|leave it)[\s.!]*$/i.test(text)) {
    await setPending(msg, null);
    return await sendCard(msg.channel, msg.chatId, { text: ta ? "Sari. Venum-na eppo venumnaalum \"meeting\" nu anuppunga." : "All right. Write \"meeting\" whenever you need one." });
  }
  if (running?.slots) {
    const slot = pickSlot(text, msg.choice, running.slots);
    if (slot) { await (running.change ? moveTo(msg, running, slot, ta) : book(msg, running, slot, ta)); return true; }
    if (!start) return false; // a question in between: the assistant answers, the times stay valid
  }
  const state = takeDetails(msg.choice === "meeting" ? "" : text, running ?? { flow: "meeting", email: (data?.deal_email as string | null) ?? undefined, at: "" }, msg.senderName, !!running);
  if (wantsFounder(text)) state.founder = true;
  const lacks = missing(state);
  // Nothing new and a question: the assistant answers it, and the talk about the meeting goes on afterwards.
  if (running && !start && lacks.length === missing(running).length && text.includes("?")) return false;
  if (!lacks.length) { await offerTimes(msg, state, ta); return true; }
  await must(setPending(msg, { ...state, at: new Date().toISOString() }));
  const words = { name: ta ? "unga name" : "your name", email: ta ? "unga email address" : "your email address", topic: ta ? "edha pathi pesanum" : "what the meeting is about" };
  const list = lacks.map((k) => words[k]);
  const needed = list.length > 1 ? `${list.slice(0, -1).join(", ")} ${ta ? "," : "and"} ${list.at(-1)}`.replace(" ,", ",") : list[0];
  return await sendCard(msg.channel, msg.chatId, { text: ta ? `Super, meeting fix pannalaam: ${state.founder ? "Vikash-oda" : "namma team-oda"} 30 nimisham, Google Meet-la, ₹49. Oru message-la anuppunga: ${needed}.` : `With pleasure: 30 minutes with ${state.founder ? "Vikash" : "our team"} on Google Meet, for ₹49. Please send me in one message: ${needed}.` });
}

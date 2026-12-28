/** One night against an invented database: which chats are read, what is saved, and that an answer never depends on it. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { fakeAdmin, type Row, type Tables } from "../fixtures/fake-supabase";

const put = (id: string, exports: unknown) => { const p = require.resolve(id); require.cache[p] = { id: p, filename: p, loaded: true, exports } as unknown as NodeModule; };
const db: Tables = {}, failing = new Set<string>();
put("server-only", {});
const admin = fakeAdmin(db, { failing });
let search: () => Promise<{ data: unknown; error: unknown }> = async () => ({ data: [], error: null });
admin.rpc = () => ({ abortSignal: () => search() });
put("../../src/lib/supabase/admin", { supabaseAdmin: admin });
put("../../src/lib/ops/failure", { recordFailure: async () => undefined });
process.env.FOUNDER_WHATSAPP_NUMBER = "919811100000";
/* eslint-disable @typescript-eslint/no-require-imports */
const C = require("../../src/lib/logic/learning/chats") as typeof import("../../src/lib/logic/learning/chats");
const F = require("../../src/lib/omnichannel/founder-lessons") as typeof import("../../src/lib/omnichannel/founder-lessons");
/* eslint-enable @typescript-eslint/no-require-imports */

const NIGHT = new Date("2027-01-05T02:00:00+05:30"), DAY = "2027-01-04T06:";
const chat = (chat_id: string, more: Row = {}): Row => ({ channel: "whatsapp", chat_id, display_name: "Ravi", last_message_at: `${DAY}05:00.000Z`, learned_until: null, learning_told_at: `${DAY}01:00.000Z`, no_learning: false, deal_email: null, quotation_id: null, project_id: null, ...more });
const talk = (chat_id: string): Row[] => [["in", "How do we start with a website?"], ["out", "Tell me what your business does, then I suggest the right package."], ["in", `I sell flowers, call 98111 2223${chat_id.at(-1)}`]].map(([direction, body], i) => ({ channel: "whatsapp", chat_id, direction, body, status: "sent", sent_by: null, external_id: null, created_at: `${DAY}0${i + 1}:00.000Z` }));
const answer = JSON.stringify({ lessons: [{ situation: "Somebody asks how the work on a website starts", how_they_ask: "How do we start with a website?", good_answer: "Tell me what your business does, then I suggest the right package.", tone: "warm and short", topic: "new website", answer_no: 2 }] });
const asked: string[] = [], ask = async (t: string) => { asked.push(t); return answer; };
beforeEach(() => { for (const k of Object.keys(db)) delete db[k]; asked.length = 0; failing.clear(); });

test("before 1 January 2027 nothing is read", async () => {
  failing.add("channel_chats");
  assert.match(await C.learnFromChats(new Date("2026-12-31T23:59:00+05:30"), ask), /starts on/);
  assert.equal(await C.lessonsFor("website price", "english", new Date("2026-12-31T12:00:00Z")), "");
});
test("a finished chat becomes one lesson without personal data, and is not read twice", async () => {
  db.channel_chats = [chat("919811122231")]; db.channel_messages = talk("919811122231");
  assert.match(await C.learnFromChats(NIGHT, ask), /1 new lessons/);
  assert.doesNotMatch(asked[0], /98111|Ravi/);
  assert.equal(db.agent_lessons.length, 1);
  assert.doesNotMatch(JSON.stringify(db.agent_lessons), /9198|channel|chat_id/);
  assert.equal(await C.learnFromChats(NIGHT, ask), "no finished chat");
});
test("the founder, a client with a project, a paid order and somebody who said stop are never read", async () => {
  db.channel_chats = [chat("919811100000"), chat("919811122231"), chat("919811122232"), chat("919811122233", { no_learning: true }), chat("919811122234", { project_id: "p" })];
  db.channel_messages = db.channel_chats.flatMap((c) => talk(String(c.chat_id)));
  db.client_engagements = [{ id: "e", contact_phone: "+91 98111 22231", contact_email: "x@example.com" }];
  db.payment_orders = [{ id: "o", customer_phone: "98111 22232", customer_email: null, paid_at: `${DAY}00:00Z`, purpose: "website_repair" }];
  await C.learnFromChats(NIGHT, ask);
  assert.equal(asked.length, 0);
});
test("when the list of clients cannot be read, nothing is learned", async () => {
  db.channel_chats = [chat("919811122231")]; db.channel_messages = talk("919811122231"); failing.add("client_engagements");
  await assert.rejects(C.learnFromChats(NIGHT, ask));
  assert.equal(asked.length, 0);
});
test("at most 12 questions to the model, and doubles only add weight", async () => {
  db.channel_chats = Array.from({ length: 25 }, (_, i) => chat(`9198111223${String(i).padStart(2, "0")}`)); db.channel_messages = db.channel_chats.flatMap((c) => talk(String(c.chat_id)));
  await C.learnFromChats(NIGHT, ask);
  assert.equal(asked.length, 12);
  assert.equal(db.agent_lessons.length, 1);
  assert.equal(db.agent_lessons[0].weight, 9);
});
test("when the model fails, the chat is read again; when somebody stops in between, nothing is saved", async () => {
  db.channel_chats = [chat("919811122231")]; db.channel_messages = talk("919811122231");
  await assert.rejects(C.learnFromChats(NIGHT, async () => { throw new Error("busy"); }));
  assert.equal(db.channel_chats[0].learned_until, null);
  for (const wish of ["stop", "forget"] as const) {
    Object.assign(db.channel_chats[0], { no_learning: false, learned_until: null });
    await C.learnFromChats(NIGHT, async () => { await C.setLearning({ channel: "whatsapp", chatId: "919811122231" }, wish, NIGHT); return answer; });
    assert.equal(db.agent_lessons?.length ?? 0, 0, wish);
  }
});
test("lessons are examples; an error or a slow database gives an answer without them", async () => {
  search = async () => ({ data: [JSON.parse(answer).lessons[0]], error: null });
  assert.match(await C.lessonsFor("start a website", "english", NIGHT), /EXAMPLES FROM EARLIER CHATS[\s\S]*right package/);
  search = async () => ({ data: null, error: { message: "no function" } });
  assert.equal(await C.lessonsFor("start a website", "english", NIGHT), "");
  search = async () => { throw new Error("down"); };
  assert.equal(await C.lessonsFor("start a website", "english", NIGHT), "");
  search = () => new Promise((ok) => setTimeout(() => ok({ data: [], error: null }), 3000));
  const from = Date.now();
  assert.equal(await C.lessonsFor("start a website", "english", NIGHT), "");
  assert.ok(Date.now() - from < 1000);
});
test("everybody is told once, and not before the start", async () => {
  db.channel_chats = [chat("919811122231", { learning_told_at: null })];
  const c = { channel: "whatsapp", chatId: "919811122231" };
  assert.equal(await C.claimNote(c, "english", new Date("2026-12-30T00:00:00Z")), "");
  assert.match(await C.claimNote(c, "english", NIGHT), /STOP LEARNING/);
  assert.equal(await C.claimNote(c, "english", NIGHT), "");
});
test("the founder adds a lesson with one yes, sees it on Monday and forgets it", async () => {
  const id = "919811100000", now = new Date("2027-01-11T09:00:00+05:30");
  db.channel_chats = [chat(id)]; db.channel_messages = [];
  const say = (text: string) => F.runFounderLessons({ channel: "whatsapp", chatId: id, externalId: "x", senderName: null, text }, db.channel_chats[0].pending, now);
  assert.match((await say("learn: when somebody asks how we start, answer tell me what your business does"))!, /Shall I learn this/);
  assert.equal(db.agent_lessons?.length ?? 0, 0);
  assert.match((await say("yes"))!, /Learned/);
  assert.equal(db.agent_lessons[0].weight, 3);
  assert.equal(await say("yes"), null, "the question is answered");
  Object.assign(db.agent_lessons[0], { number: 12, status: "on", created_at: "2027-01-10T00:00:00Z" });
  assert.match((await F.mondayLessons(now)).join("\n"), /last week: 1[\s\S]*#12/);
  assert.deepEqual(await F.mondayLessons(new Date("2027-01-12T09:00:00+05:30")), []);
  db.channel_messages = [{ channel: "whatsapp", chat_id: id, direction: "out", body: "• *#12* How we start: x", created_at: now.toISOString() }];
  assert.match((await say("forget this"))!, /Forgotten: #12/);
  assert.equal(db.agent_lessons[0].status, "off");
  assert.match((await say("learn: when people ask for the cost, answer a business website costs ₹1,000 only"))!, /price/);
});

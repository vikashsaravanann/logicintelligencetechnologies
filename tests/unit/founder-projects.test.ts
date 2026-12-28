/** The founder's orders for projects, from his message to the order that is given: one yes, two for deleting, and nobody else. */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";
import { STEPS } from "../../src/lib/projects/steps";

const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
stub("server-only", {});
process.env.FOUNDER_WHATSAPP_NUMBER = "+91 90000 00001";
delete process.env.GROQ_API_KEY;

const db: Tables = {}, acts: { ref: string; act: Record<string, unknown>; by: string }[] = [], opened: Record<string, unknown>[] = [], binned: string[] = [], sent: string[] = [], saved: string[] = [];
let keep: string | null = null, planned = '{"action":"none"}';
const V = { requirements: null, wish: {}, quotation: null, payments: { first: null, second: null, creditPaise: 0 }, corrections: [], tickets: [], progress: { percent: 20, note: "", link: "", pictures: ["/api/projects/ENG-1/files/11111111-1111-4111-8111-111111111111.jpg"], rows: [{ title: "Header", details: "", status: "now" }] } };
stub("../../src/lib/supabase/admin", { supabaseAdmin: fakeAdmin(db), isAdminClientConfigured: () => true });
stub("../../src/lib/admin/audit", { recordAdminAction: async () => undefined });
stub("../../src/lib/ops/failure", { recordFailure: async (_a: string, e: unknown) => { throw e; } });
stub("../../src/lib/logic/providers", { streamReply: async function* () { yield { type: "text", text: planned }; } });
stub("../../src/lib/projects/founder-actions", { founderAct: async (ref: string, act: Record<string, unknown>, by: string) => { acts.push({ ref, act, by }); return { ok: true, text: "Done." }; } });
stub("../../src/lib/projects/open", { openProject: async (p: Record<string, unknown>) => { opened.push(p); return { ok: true, id: "new", ref: "ENG-9", url: "", already: false }; } });
stub("../../src/lib/projects/view", { projectForFounder: async () => V });
stub("../../src/lib/projects/files", { saveProjectFile: async (_r: string, _b: Buffer, mime: string) => { saved.push(mime); return { ok: true, name: "22222222-2222-4222-8222-222222222222.jpg" }; } });
stub("../../src/lib/admin/bin", { BinRefused: class extends Error {}, binCheck: async () => ({ keep, test: false }), binDelete: async (_k: string, id: string) => { binned.push(id); return { bin: "b" }; } });
stub("../../src/lib/orders/service", { openOrders: async () => db.service_orders ?? [], sendOrder: async (id: string) => { sent.push(id); return "sent"; }, istTime: () => "", orderUrl: () => "", markRepaired: async () => null, paymentPage: async () => null, quoteForLead: async () => null, stopOrder: async () => null });
stub("../../src/lib/orders/repair", {}); stub("../../src/lib/orders/report", {});
stub("../../src/lib/omnichannel/channels", { sendCard: async () => true, whatsAppOpen: async () => true, sendChannelMessage: async () => true, postWhatsApp: async () => ({ ok: true, id: null }) });
stub("../../src/lib/omnichannel/media", { fetchMedia: async () => ({ buf: Buffer.from("x"), mime: "image/jpeg" }) });
stub("../../src/lib/omnichannel/founder-lessons", { LESSONS_HELP: "- Lessons", runFounderLessons: async () => null });

const { runFounderDesk } = require("../../src/lib/omnichannel/founder-desk") as typeof import("../../src/lib/omnichannel/founder-desk");
const { runFounderAction } = require("../../src/lib/omnichannel/founder-actions") as typeof import("../../src/lib/omnichannel/founder-actions");
const { executeProject, previewProject } = require("../../src/lib/omnichannel/founder-projects") as typeof import("../../src/lib/omnichannel/founder-projects");
const FOUNDER = "919000000001";
let n = 0;
const message = (text: string, more: Record<string, unknown> = {}) => ({ channel: "whatsapp" as const, chatId: FOUNDER, externalId: `m${++n}`, senderName: null, text, ...more });
/** Like handleFounderCommand: the desk first, then the orders. */
const say = async (text: string, more: Record<string, unknown> = {}) => {
  const msg = message(text, more);
  (db.channel_messages ??= []).push({ channel: "whatsapp", chat_id: FOUNDER, direction: "in", body: text, external_id: msg.externalId, created_at: new Date(Date.now() + n).toISOString() });
  return (await runFounderDesk(msg)) ?? (await runFounderAction(msg));
};
const at = (done: number, status: string) => { db.engagement_stages = STEPS.map((s) => ({ engagement_id: "p1", stage_key: s.key, status: s.number <= done ? "approved" : s.number === done + 1 ? status : "locked", updated_at: new Date().toISOString() })); };
const nothing = () => assert.equal(acts.length + opened.length + binned.length + sent.length, 0, "nothing happens before the yes");

beforeEach(() => {
  for (const t of Object.keys(db)) delete db[t];
  acts.length = opened.length = binned.length = sent.length = saved.length = 0; keep = null; planned = '{"action":"none"}';
  db.channel_chats = [{ channel: "whatsapp", chat_id: FOUNDER, pending: null }];
  db.client_engagements = [{ id: "p1", engagement_ref: "ENG-1", project_title: "Online shop", company_name: "Ravi Stores", contact_name: "Ravi Kumar", contact_email: "ravi@example.com", contact_phone: null, status: "active", created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z" }];
  db.quotations = []; db.outreach_leads = [];
  at(5, "in_progress");
});

test("looking answers at once", async () => {
  assert.match((await say("projects"))!, /1 running project, 1 waits for you[\s\S]*Ravi Stores.*Step 6 of 9: Development.*Your turn/);
  assert.match((await say("open project Ravi"))!, /Price: no quotation yet[\s\S]*\/admin\/projects\/p1/);
  nothing();
});
test("progress with a picture and a link from the messages before, after one yes", async () => {
  assert.equal(await say("[photo]", { media: { kind: "image", id: "12345" } }), null, "a picture alone is no order");
  await say("https://www.example.com/preview");
  const ask = (await say("Ravi 60 percent: header and shop are done, payment comes next"))!;
  assert.match(ask, /60 percent[\s\S]*Done: Header, Shop[\s\S]*Next: Payment[\s\S]*example\.com\/preview[\s\S]*1 picture[\s\S]*YES/);
  nothing();
  await say("yes");
  const { ref, act, by } = acts[0];
  assert.deepEqual([ref, by, act.do, act.percent, act.link], ["p1", "founder on WhatsApp", "progress", 60, "https://www.example.com/preview"]);
  assert.deepEqual(act.pictures, ["11111111-1111-4111-8111-111111111111.jpg", "22222222-2222-4222-8222-222222222222.jpg"], "earlier pictures stay");
  assert.deepEqual((act.rows as { title: string; status: string }[]).map((r) => [r.title, r.status]), [["Header", "done"], ["Shop", "done"], ["Payment", "now"]]);
  await say("yes");
  assert.equal(acts.length, 1, "the same yes does not count twice");
});
test("a no, or another sentence, sends nothing", async () => {
  await say("write to Ravi: We start on Monday.");
  assert.match((await say("no"))!, /Nothing was sent/);
  nothing();
});
test("the other orders: each one asks once and then gives exactly one order", async () => {
  const order = async (text: string, want: Record<string, unknown>) => { acts.length = 0; assert.match((await say(text))!, /YES/, text); nothing(); await say("yes"); assert.equal(acts.length, 1, text); for (const [k, v] of Object.entries(want)) assert.deepEqual(acts[0].act[k], v, `${text}: ${k}`); };
  await order("Ravi is ready for the check, link https://www.example.com", { do: "ready", link: "https://www.example.com" });
  await order("write to Ravi: We start on Monday.", { do: "message", text: "We start on Monday." });
  await order("ask Ravi to change the logo", { do: "message", text: "Please change the logo." });
  await order("handover for Ravi: domain, hosting, code", { do: "handover" });
  at(4, "available");
  await order("ask Ravi to change the contact person", { do: "askChange", step: "onboarding" });
  await order("remind Ravi of the project", { do: "message" });
  at(2, "under_review");
  await order("Ravi's agreement is OK", { do: "approve", step: "sow" });
  at(1, "available");
  await order("new price for Ravi 32,000: two more pages", { do: "changePrice", paise: 3200000, reason: "Two more pages" });
  at(8, "available");
  await order("finish the project of Ravi", { do: "finish" });
});
test("what does not fit the step is refused with the reason, without a question", async () => {
  assert.match((await say("new price for Ravi 32,000: two more pages"))!, /signed, so the price stays/);
  assert.match((await say("finish the project of Ravi"))!, /not at the last step/);
  assert.match((await say("requirements of Ravi are fine"))!, /Nothing to confirm/);
  assert.match((await say("open project Priya"))!, /no project for "Priya"/);
  nothing();
});
test("fine requirements send the waiting quotation, or say that the price is missing", async () => {
  at(0, "under_review");
  assert.match((await say("requirements of Ravi are fine"))!, /price is missing[\s\S]*quotations\/new\?project=p1/);
  db.quotations = [{ id: "q1", engagement_id: "p1", status: "draft", total_payable_paise: 6000000 }]; db.service_orders = [{ id: "o1", quotation_id: "q1", status: "ask", total_paise: 6000000 }];
  assert.match((await say("requirements of Ravi are fine"))!, /₹60,000[\s\S]*YES/);
  nothing();
  await say("yes");
  assert.deepEqual(sent, ["o1"]);
});
test("a new project needs an email address that he has written", async () => {
  assert.match((await say("new project for Asha Travels: website"))!, /send me the email address/);
  assert.match((await say("new project for Asha Travels: online shop, asha@example.com"))!, /An online shop[\s\S]*asha@example\.com[\s\S]*YES/);
  nothing();
  await say("ok");
  assert.deepEqual([opened[0].name, opened[0].email, opened[0].kind, opened[0].source], ["Asha Travels", "asha@example.com", "shop", "founder"]);
  planned = '{"action":"project_new","name":"Asha","project":"website","email":"invented@example.com"}';
  assert.match((await say("please open a website project for my friend Asha"))!, /send me the email address/, "an address from the model does not count");
});
test("deleting asks twice, and paid things stay", async () => {
  assert.match((await say("delete the project of Ravi"))!, /question 1 of 2/);
  assert.match((await say("yes"))!, /question 2 of 2/);
  nothing();
  assert.match((await say("yes"))!, /in the bin/);
  assert.deepEqual(binned, ["p1"]);
  keep = "paid";
  assert.match((await say("delete the project of Ravi"))!, /cannot be deleted/);
});
test("two projects of one name lead to a question", async () => {
  db.client_engagements.push({ ...db.client_engagements[0], id: "p2", engagement_ref: "ENG-2", company_name: "Ravi Homes" });
  assert.match((await say("write to Ravi: Hello there"))!, /Which project\?[\s\S]*ENG-1[\s\S]*ENG-2/);
  nothing();
});
test("in his own words the planner reads it, and it still asks first", async () => {
  planned = '{"action":"project_progress","name":"Ravi","percent":60,"note":"The header and the shop are ready.","done":["Header","Shop"],"next":["Payment"],"link":"https://invented.example.com"}';
  const ask = (await say("Ravi website 60 percent mudinjiduchu, header shop ready, next payment"))!;
  assert.match(ask, /60 percent[\s\S]*YES/); assert.doesNotMatch(ask, /invented/);
  nothing();
});
test("another number can do nothing here", async () => {
  const stranger = { ...message("x"), chatId: "919000000002" };
  for (const plan of [{ action: "project_list" }, { action: "project_delete", name: "p1", sure: true }, { action: "project_message", name: "p1", text: "Hello" }] as const) {
    assert.match(await executeProject(plan, stranger), /only possible from the founder/);
    assert.match(String(await previewProject(plan, stranger)), /only possible from the founder/);
  }
  assert.match(await executeProject({ action: "project_list" }, { ...stranger, channel: "telegram", chatId: FOUNDER }), /only possible/);
  nothing();
});

/**
 * The whole way of an order against an invented database: a yes, ten minutes, the quotation, the work, the payment and
 * the leads sheet. Nothing leaves this computer: emails, chat messages and timers are only written down.
 */
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { fakeDb, type Tables } from "../helpers/fake-db";
import type { ServiceOrder } from "../../src/lib/orders/rules";

const put = (id: string, exports: unknown) => { const p = require.resolve(id); require.cache[p] = { id: p, filename: p, loaded: true, exports } as unknown as NodeModule; };
const tables: Tables = {};
let number = 1000;
const log = { stopped: [] as string[], mails: [] as Array<{ to: string; subject: string; attachments?: unknown[] }>, cards: [] as Array<{ to: string; text: string; url?: string }>, files: [] as string[], founder: [] as string[], jobs: [] as Array<{ body: Record<string, unknown>; at: number }>, open: true };

put("server-only", {});
const db = fakeDb(tables, { service_orders: () => ({ number: `LIT-2026-${++number}`, status: "held", first_paise: 0, reminders: 0, facts: [], steps: [], billing: {}, country: "IN", picture: null, duration: null, price_text: null, why: null, send_at: null, sent_at: null, opened_at: null, accepted_at: null, first_paid_at: null, repaired_at: null, paid_at: null, chat_id: null, lead_id: null, booking_id: null, quotation_id: null, stars: null, company_name: null, customer_email: null, customer_phone: null, intake: {}, hours: null, consent_at: null, consent_text: null, access: {}, access_at: null, access_removed_at: null, change: null, report: {} }) },
  (table, row, rows) => (table === "service_orders" && row.kind === "repair" && row.lead_id && rows.some((r) => r.lead_id === row.lead_id && r.kind === "repair" && !["paid", "stopped"].includes(String(r.status))) ? "one open order" : table === "outreach_lead_messages" && rows.some((r) => r.lead_id === row.lead_id && r.step === row.step) ? "once" : null));
put("../../src/lib/supabase/admin", { supabaseAdmin: db });
put("../../src/lib/qstash/client", { publishJsonJob: async (_p: string, body: Record<string, unknown>, o: { notBefore: number }) => { log.jobs.push({ body, at: o.notBefore }); return "job"; } });
put("../../src/lib/ops/failure", { recordFailure: async (area: string, e: unknown) => { throw new Error(`${area}: ${e instanceof Error ? e.message : e}`); } });
put("../../src/lib/omnichannel/founder", { notifyFounder: async (a: { title?: string; lines?: string[]; topic?: string }) => { log.founder.push([a.title ?? "", ...(a.lines ?? [a.topic ?? ""])].join("\n")); } });
put("../../src/lib/email/send-email", { sendEmail: async (m: { to: string; subject: string; attachments?: unknown[] }) => { log.mails.push(m); return { success: true, status: "sent", outboxId: null }; } });
put("../../src/lib/omnichannel/channels", { sendCard: async (_c: string, to: string, card: { text: string; url?: string }) => { if (log.open) log.cards.push({ to, ...card }); return log.open; }, sendFile: async (_c: string, _to: string, f: { name: string }) => { log.files.push(f.name); return true; } });
put("../../src/lib/omnichannel/templates", { sendTemplate: async () => false });
put("../../src/lib/orders/pdf", { orderPdf: async () => Buffer.from("%PDF") });
put("../../src/lib/quotations/db", { createQuotationDraft: async (d: { line_items: Array<{ quoted_unit_price_paise: number }> }) => ({ id: "q1", quotation_ref: "LIT-QT-2026-0007", total_payable_paise: d.line_items.reduce((n, l) => n + l.quoted_unit_price_paise, 0) }) });
put("../../src/lib/omnichannel/deal-flow", { publishQuotationById: async () => ({ url: "https://www.logicintelligencetechnologies.in/quotation/tok", ref: "LIT-QT-2026-0007", to: "x", total: "y" }) });
put("../../src/lib/email/suppression", { suppressEmail: async (mail: string) => { log.stopped.push(mail); } });
put("../../src/lib/ai/rate-limit", { clientIp: () => "127.0.0.1", rateLimit: async () => true });
/* eslint-disable @typescript-eslint/no-require-imports */
const S = require("../../src/lib/orders/service") as typeof import("../../src/lib/orders/service");
const R = require("../../src/lib/orders/repair") as typeof import("../../src/lib/orders/repair");
const I = require("../../src/lib/leads-sheet/inbox") as typeof import("../../src/lib/leads-sheet/inbox");
const { POST } = require("../../src/app/api/order/[token]/route") as typeof import("../../src/app/api/order/[token]/route");
/* eslint-enable @typescript-eslint/no-require-imports */
/** What the customer's page sends. */
const press = async (o: ServiceOrder, body: Record<string, unknown>) => { const r = await POST(new Request("http://test/api/order/x", { method: "POST", body: JSON.stringify(body) }), { params: Promise.resolve({ token: o.token }) }); return { status: r.status, ...((await r.json()) as { ok: boolean; error?: string }) }; };
const DETAILS = { name: "Ravi Kumar", email: "ravi@example.com", phone: "+91 90000 00001" };

const lead = (o: Record<string, unknown> = {}) => ({ id: "ravi", no: 7, name: "Ravi Stores", contact: "Mr. Ravi Kumar", email: "ravi@example.com", phone: "+91 90000 00001", whatsapp: null, country: "IN", website: "example.com", fault: "The call button does not work", fault_key: "tel_other", seen: "It opens an old number.", effect: "Customers cannot call.", price_now: "₹999", work_now: "The correct link on every page, tested before and after", duration: "1 hour", shot: null, notes: null, answer: "Send it", quote_on: null, quote_paise: null, paid_on: null, paid_paise: null, again_on: null, ...o });
const orders = () => tables.service_orders as unknown as ServiceOrder[], row = () => tables.outreach_leads[0];
const past = () => { for (const o of orders()) o.send_at = new Date(Date.now() - 1000).toISOString(); };
const pay = (o: ServiceOrder, part: string, paise: number) => ({ id: `p-${part}`, item_options: { serviceOrderId: o.id, part, orderToken: o.token }, total_paise: paise, paid_at: new Date().toISOString(), order_reference: "LIT-ORD-1" }) as unknown as Parameters<typeof S.recordOrderPayment>[0];
beforeEach(() => { for (const k of Object.keys(tables)) tables[k].length = 0; tables.outreach_leads = [lead()]; tables.service_orders ??= []; Object.assign(log, { mails: [], cards: [], files: [], founder: [], jobs: [], stopped: [], open: true }); });

test("small repair by email: yes, quotation with PDF, yes, repaired, paid afterwards, noted in the sheet", async () => {
  await S.onAnswer("ravi", "Yes, please send me the picture.", { channel: "email" });
  assert.equal(orders().length, 1);
  assert.equal(orders()[0].status, "held");
  assert.equal(orders()[0].duration, "Typically 1 to 2 hours");
  assert.equal(orders()[0].steps.length, 4);
  assert.match(log.founder[0], /goes out in 10 minutes[\s\S]*₹999[\s\S]*Answer STOP/);
  assert.ok(Math.abs(log.jobs[0].at - Date.now() - 600_000) < 5000);
  await S.onAnswer("ravi", "yes", { channel: "email" });
  assert.equal(orders().length, 1, "a second yes makes no second quotation");
  assert.equal(await S.sendOrder(orders()[0].id, "timer"), "nothing", "not before the ten minutes are over");
  past();
  assert.equal(await S.sendOrder(orders()[0].id, "timer"), "sent");
  assert.equal(await S.sendOrder(orders()[0].id, "timer"), "nothing", "never twice");
  assert.equal(log.mails.length, 1);
  assert.equal(log.mails[0].attachments?.length, 1, "the PDF is attached");
  assert.equal(row().quote_paise, 99_900);
  assert.ok(row().quote_on);
  await S.onAnswer("ravi", "Yes, please start", { channel: "email" });
  assert.equal(orders()[0].status, "accepted");
  assert.match(log.founder.at(-1)!, /said yes[\s\S]*ACCESS 100\d/);
  assert.match(log.mails.at(-1)!.subject, /We start/);
  const done = await S.markRepaired(orders()[0].id);
  assert.equal(done?.way, "email");
  assert.equal(await S.markRepaired(orders()[0].id), null, "a second press sends nothing");
  const next = await S.recordOrderPayment(pay(orders()[0], "all", 99_900));
  assert.match(next!.nextSteps, /Everything is paid/);
  await S.recordOrderPayment(pay(orders()[0], "all", 99_900));
  assert.equal(orders()[0].status, "paid");
  assert.equal(row().paid_paise, 99_900, "the same payment is counted once");
  assert.ok(row().again_on, "website care is offered later");
  assert.equal(log.jobs.filter((j) => j.body.step === "stars").length, 1);
});
test("large repair on WhatsApp: first half before the start, second half at the end, together the full price", async () => {
  tables.outreach_leads = [lead({ price_now: "₹6,999", duration: "13 hours", fault_key: "spam" })];
  const wait = await S.onAnswer("ravi", "Seri anuppunga", { channel: "whatsapp", chatId: "919000000001" });
  assert.match(wait!.text, /10 nimishathula/);
  past();
  await S.sendOrder(orders()[0].id, "timer");
  assert.equal(log.cards.length, 1);
  assert.match(log.cards[0].url!, /\/order\/[\w-]{32}$/);
  assert.equal(log.files.length, 1, "the PDF comes as a file");
  assert.equal(log.mails.length, 1, "and by email");
  const again = await S.onAnswer("ravi", "ok start", { channel: "whatsapp", chatId: "919000000001" });
  assert.equal(again!.button, "Pay ₹3,500");
  assert.equal(orders()[0].status, "sent", "the work starts with the first half, not with the word");
  await S.recordOrderPayment(pay(orders()[0], "first", 350_000));
  assert.equal(orders()[0].status, "accepted");
  assert.match(log.cards.at(-1)!.text, /₹3,500[\s\S]*email/);
  await S.markRepaired(orders()[0].id);
  assert.match(log.cards.at(-1)!.text, /₹3,499/);
  await S.recordOrderPayment(pay(orders()[0], "rest", 349_900));
  assert.equal(orders()[0].status, "paid");
  assert.equal(row().paid_paise, 699_900);
});
test("no and STOP: nothing goes out any more", async () => {
  await S.onAnswer("ravi", "yes", { channel: "email" });
  const no = await S.onAnswer("ravi", "No, thank you", { channel: "whatsapp", chatId: "919000000001" });
  assert.match(no!.text, /will not write to you again/);
  past();
  assert.equal(await S.sendOrder(orders()[0].id, "timer"), "nothing");
  assert.equal(log.mails.length, 0);
  await S.onAnswer("ravi", "yes please", { channel: "email" });
  assert.equal(await S.stopOrder(orders()[1].id), true);
  past();
  assert.equal(await S.sendOrder(orders()[1].id, "timer"), "nothing", "the founder stopped it");
  assert.equal(await S.sendOrder(orders()[1].id, "founder"), "sent", "and can release it");
});
test("a no during the work does not stop the work", async () => {
  await S.onAnswer("ravi", "yes", { channel: "email" }); past(); await S.sendOrder(orders()[0].id, "timer"); await S.onAnswer("ravi", "yes", { channel: "email" });
  assert.equal(await S.onAnswer("ravi", "No, I do not have the password", { channel: "whatsapp", chatId: "919000000001" }), null);
  assert.equal(orders()[0].status, "accepted");
});
test("a price above the limit waits for the founder, whatever the timer does", async () => {
  tables.outreach_leads = [lead({ price_now: "₹75,000" })];
  await S.onAnswer("ravi", "yes", { channel: "email" });
  assert.equal(orders()[0].status, "ask");
  assert.match(log.founder[0], /May I send[\s\S]*₹75,000[\s\S]*SEND 100\d|₹75,000/);
  past();
  assert.equal(await S.sendOrder(orders()[0].id, "timer"), "nothing");
  assert.match(await S.runOrders(), /^0 sent/);
  assert.equal(await S.sendOrder(orders()[0].id, "founder"), "sent");
});
test("a new website becomes a project quotation with exactly the price of the letter", async () => {
  tables.outreach_leads = [lead({ price_now: "₹25,000", work_now: "Business Website: 5 pages, made for phones, with contact form and map", duration: null, fault_key: "nomobile" })];
  await S.onAnswer("ravi", "yes, send it", { channel: "whatsapp", chatId: "919000000001" });
  assert.deepEqual([orders()[0].kind, orders()[0].total_paise, orders()[0].quotation_id], ["project", 2_500_000, "q1"]);
  past();
  assert.equal(await S.sendOrder(orders()[0].id, "timer"), "sent");
  assert.match(log.cards[0].url!, /\/quotation\/tok$/);
  const more = await S.onAnswer("ravi", "yes", { channel: "whatsapp", chatId: "919000000001" });
  assert.match(more!.text, /accept the quotation/);
  assert.equal(orders().length, 1);
});
test("a business abroad gets the quotation in its own currency and no payment button", async () => {
  tables.outreach_leads = [lead({ country: "GB", price_now: "$25" })];
  await S.onAnswer("ravi", "Yes please", { channel: "email" }); past(); await S.sendOrder(orders()[0].id, "timer");
  assert.equal(orders()[0].price_text, "$25");
  assert.equal(orders()[0].first_paise, 0);
  await S.onAnswer("ravi", "yes, go ahead", { channel: "email" });
  assert.equal(orders()[0].status, "accepted");
});
test("closed chat and no email address: the founder gets the link and the order waits", async () => {
  tables.outreach_leads = [lead({ email: null })];
  await S.onAnswer("ravi", "yes", { channel: "whatsapp", chatId: "919000000001" });
  log.open = false; past();
  assert.equal(await S.sendOrder(orders()[0].id, "timer"), "failed");
  assert.equal(orders()[0].status, "ask");
  assert.match(log.founder.at(-1)!, /could not be sent[\s\S]*\/order\//);
});
test("reminders after two and five days, then the founder is told once", async () => {
  await S.onAnswer("ravi", "yes", { channel: "email" }); past(); await S.sendOrder(orders()[0].id, "timer");
  const day = (n: number) => new Date(Date.now() + n * 86_400_000), mails = log.mails.length;
  await S.runOrders(day(1)); assert.equal(log.mails.length, mails);
  await S.runOrders(day(2.1)); await S.runOrders(day(2.2)); assert.equal(log.mails.length, mails + 1);
  await S.runOrders(day(5.1)); assert.equal(log.mails.length, mails + 2);
  const told = log.founder.length;
  await S.runOrders(day(7.1)); await S.runOrders(day(9)); assert.equal(log.mails.length, mails + 2); assert.equal(log.founder.length, told + 1);
});

test("the page: no start without the permission, then access without a password, report, payment, access back", async () => {
  tables.outreach_leads = [lead({ intake: { url: "https://example.com", host: "hostinger" } })];
  await S.onAnswer("ravi", "yes please", { channel: "email" });
  past();
  await S.sendOrder(orders()[0].id, "timer");
  assert.equal(orders()[0].hours, 1);
  assert.equal(orders()[0].intake.host, "hostinger", "what they wrote in the form comes along");
  const refused = await press(orders()[0], { do: "start", details: DETAILS });
  assert.equal(refused.status, 400);
  assert.match(refused.error!, /tick the box/);
  assert.equal(orders()[0].status, "sent");
  assert.ok((await press(orders()[0], { do: "start", details: DETAILS, consent: true, setup: { built: "code", code: "folder", host: "unknown", approver: "Ravi" } })).ok);
  const o = () => orders()[0];
  assert.equal(o().status, "accepted");
  assert.ok(o().consent_at && /I authorise Logic Intelligence Technologies/.test(o().consent_text!), "the permission is kept with the time and the words");
  assert.deepEqual(o().intake, { url: "https://example.com", host: "hostinger", built: "code", code: "folder", approver: "Ravi" });
  assert.equal(o().duration, "Typically 2 to 3 hours", "a ZIP file takes one hour more");
  assert.equal(o().total_paise, 99_900, "the price stays");
  assert.match(log.mails.at(-1)!.subject, /please let us in/);
  assert.equal(o().access_at, null, "the time has not started");
  const secret = await press(o(), { do: "access", note: "Password: Ravi@123" });
  assert.equal(secret.status, 400);
  assert.match(secret.error!, /do not send a password/i);
  assert.ok(!JSON.stringify(tables.service_orders).includes("Ravi@123"), "a password is never stored");
  assert.ok((await press(o(), { do: "access", note: "https://drive.google.com/x", helper: { name: "Kumar", contact: "+91 90000 00002" } })).ok);
  assert.equal(o().access_at, null, "a helper is not yet an access");
  assert.match(log.founder.at(-1)!, /Please call[\s\S]*Kumar: \+91 90000 00002[\s\S]*never for a password/);
  assert.ok((await press(o(), { do: "access" })).ok);
  assert.ok(o().access_at);
  assert.match(log.founder.at(-1)!, /let us in: the time starts now[\s\S]*Hosted at: Hostinger[\s\S]*REPAIRED/);
  assert.equal((await press(o(), { do: "access" })).status, 409, "only once");
  await S.markRepaired(o().id, { copy: "Laptop, folder ravi", changed: "The right number in the header", wrong: "", preview: "" });
  assert.deepEqual(o().report, { copy: "Laptop, folder ravi", changed: "The right number in the header" });
  assert.equal((await press(o(), { do: "removed" })).status, 409, "not before everything is paid");
  await S.recordOrderPayment(pay(o(), "all", 99_900));
  assert.ok((await press(o(), { do: "removed" })).ok);
  assert.ok(o().access_removed_at);
  assert.match(String(row().notes), /took our access back/);
});
test("the work is bigger: it stops, the customer decides, and only the first answer counts", async () => {
  await S.onAnswer("ravi", "yes", { channel: "whatsapp", chatId: "919000000001" });
  past();
  await S.sendOrder(orders()[0].id, "timer");
  const o = () => orders()[0];
  assert.equal(await R.askBigger(o().id, { paise: 299_900, hours: 3, reason: "The plugin is broken too." }), "Only a repair that is running can get a new price.");
  const started = await S.onAnswer("ravi", "yes start", { channel: "whatsapp", chatId: "919000000001" });
  assert.match(started!.url!, /\/order\//, "the yes in the chat comes with the page for the access");
  assert.match(String(await R.askBigger(o().id, { paise: 99_900, hours: 1, reason: "Same price." })), /must be above/);
  const asked = await R.askBigger(o().id, { paise: 299_900, hours: 3, reason: "The plugin is broken too." });
  assert.ok(typeof asked !== "string" && asked.way === "WhatsApp");
  assert.match(log.cards.at(-1)!.text, /₹2,999[\s\S]*₹999/);
  assert.equal(o().total_paise, 99_900, "nothing changes before the yes");
  assert.ok((await press(o(), { do: "bigger", answer: "yes" })).ok);
  assert.equal(o().total_paise, 299_900);
  assert.equal(o().duration, "Typically 3 to 4 hours");
  assert.equal((await press(o(), { do: "bigger", answer: "no" })).status, 409);
  assert.equal(o().total_paise, 299_900);
  assert.equal(typeof await R.askBigger(o().id, { paise: 399_900, hours: 4, reason: "One more thing." }), "object", "a second question is possible after an answer");
  assert.ok((await press(o(), { do: "bigger", answer: "no" })).ok);
  assert.equal(o().total_paise, 299_900, "a no keeps the price that was agreed");
  assert.match(log.founder.at(-1)!, /said no to the new price[\s\S]*CANNOT/);
});
test("not repaired, not paid: the customer is told and the founder sends the first half back", async () => {
  tables.outreach_leads = [lead({ price_now: "₹6,999", duration: "13 hours", fault_key: "spam" })];
  await S.onAnswer("ravi", "yes", { channel: "email" });
  past();
  await S.sendOrder(orders()[0].id, "timer");
  await S.recordOrderPayment(pay(orders()[0], "first", 350_000));
  assert.equal(orders()[0].status, "accepted");
  const r = await R.cannotRepair(orders()[0].id, "The hosting company has deleted the website.");
  assert.equal(r?.way, "email");
  assert.equal(orders()[0].status, "stopped");
  assert.match(log.founder.at(-1)!, /send the first half back now: ₹3,500/);
  assert.equal(await R.cannotRepair(orders()[0].id, "Again."), null, "never twice");
  assert.equal((await press(orders()[0], { do: "pay", details: DETAILS, consent: true })).status, 410, "nothing can be paid any more");
});
test("nobody lets us in: two reminders, then the founder calls; a named helper stops the reminders", async () => {
  await S.onAnswer("ravi", "yes", { channel: "email" });
  past();
  await S.sendOrder(orders()[0].id, "timer");
  await S.onAnswer("ravi", "yes, please start", { channel: "email" });
  const start = Date.parse(orders()[0].accepted_at!), at = (days: number) => new Date(start + days * 86_400_000 + 60_000), before = log.mails.length;
  await S.runOrders(at(0.5));
  assert.equal(log.mails.length, before);
  await S.runOrders(at(1)); await S.runOrders(at(1.1)); await S.runOrders(at(3)); await S.runOrders(at(4));
  assert.equal(log.mails.length, before + 2);
  assert.match(log.mails.at(-1)!.subject, /One thing is missing/);
  await S.runOrders(at(5)); await S.runOrders(at(9));
  assert.equal(log.founder.filter((t) => /has not let us in yet/.test(t)).length, 1);
  assert.equal(log.mails.length, before + 2);
});
test("somebody who came with our form: no price before the founder has looked, then his yes in the chat counts", async () => {
  tables.outreach_leads = [lead({ id: "web-1", first_on: "2026-12-28", archived: false, whatsapp: "+91 90000 00001", replied_at: null, answer: null, notes: null })];
  assert.equal(await I.takeChatAnswer("919000000001", "yes please", new Date()), null, "the assistant keeps talking to him");
  await I.takeAnswer(row() as never, "Yes, please send it", new Date(Date.now() + 1000), "");
  assert.equal(orders().length, 0, "the price from our list does not go out by itself");
  const o = await S.quoteForLead(row() as never, { channel: "whatsapp", chatId: "919000000001" }, { sendNow: true });
  await S.sendOrder(o!.id, "founder");
  assert.equal(orders()[0].status, "sent");
  const known = await I.takeChatAnswer("919000000001", "yes start", new Date(Date.now() + 2000));
  assert.equal(known?.id, "web-1");
  const card = await S.onAnswer("web-1", "yes start", { channel: "whatsapp", chatId: "919000000001" });
  assert.equal(orders()[0].status, "accepted");
  assert.match(card!.url!, /\/order\//);
  await I.takeAnswer({ ...(row() as never as { id: string; name: string; email: string; answer: null; notes: null; replied_at: null }) }, "No", new Date(Date.now() + 3000), "");
  assert.deepEqual(log.stopped, [], "a customer never lands on the stop list: he still gets his invoice");
});

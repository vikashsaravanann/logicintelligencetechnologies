import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, chatPatch, chatStep, doubles, draft, emailStep, isFresh, nextStep, paidAfterwards, tally, todayList, weeks, type Lead } from "@/lib/leads-sheet/logic";
import { COLUMNS, alongWith, csv, letter, parse, parseDay, show } from "@/lib/leads-sheet/columns";
import { bouncedAddress, mobileIn, ownWords, readAnswer } from "@/lib/leads-sheet/answers";
import { TEMPLATES, letterBase, renderLetter } from "@/lib/leads-sheet/letters";
import { WEBSITE_REPAIRS } from "@/config/website-repair";
import { existsSync, readFileSync } from "node:fs";

const TODAY = "2026-12-28";
// An invented business: real leads never stand in this repository.
const base: Lead = {
  id: "example.test", no: 1, page: 12, priority: "Write first", region: "Example", country: "IN", name: "Example & Sons <Hotel>", trade: "Hotel", town: "Exampletown", website: "example.test", url: "https://example.test/",
  phone: "+91 90000 00000", phone_source: "contact page", whatsapp: null, email: "info@example.test", email_source: "its website", route: null, contact: "The owner", language: "English", best_time: "11:00", story: null,
  fault: "Call link does not reach the business", fault_key: "tel_other", seen: "The call link dials another number.", see_it: "Tap it.", effect: "Guests reach somebody else.", say_en: "May I send you a picture of it?", say_tanglish: null, topic: "the call link on your website",
  subject: "Your call link", message: ["Hello Example & Sons team,", "The call link dials another number.", "Shall I send you a picture?"], follow_subject: "Re: Your call link", follow_up: ["Hello again,", "It is still the same."], tanglish_subject: null, tanglish: [],
  price_now: "₹999", work_now: "Correct link", duration: "1 hour", price_all: "₹2,499", work_all: "Also the title", shot: null, checked_on: "2026-12-26",
  looked_on: null, still_there: null, first_on: null, way: null, second_on: null, third_on: null, answer: null, answer_on: null, quote_on: null, quote_paise: null, paid_on: null, paid_paise: null, again_on: null, notes: null,
  recheck_on: null, recheck: null, recheck_note: null, archived: false, edited: [], updated_at: "2026-12-27T00:00:00Z",
};
const lead = (p: Partial<Lead> = {}): Lead => ({ ...base, ...p });

test("the next step follows the dates and answers", () => {
  const s = (p: Partial<Lead>) => nextStep(lead(p), TODAY);
  assert.deepEqual([s({}).kind, s({}).due], ["first", null]);
  assert.equal(s({ checked_on: "2026-11-01" }).kind, "look");
  assert.equal(s({ checked_on: "2026-11-01", looked_on: TODAY, still_there: true }).kind, "first");
  assert.equal(s({ still_there: false, looked_on: TODAY }).kind, "repaired");
  assert.deepEqual([s({ first_on: TODAY }).kind, s({ first_on: TODAY }).due], ["second", "2027-01-02"]);
  assert.deepEqual([s({ first_on: TODAY, second_on: "2027-01-02" }).kind, s({ first_on: TODAY, second_on: "2027-01-02" }).due], ["third", "2027-01-09"]);
  assert.equal(s({ first_on: TODAY, second_on: TODAY, third_on: TODAY }).kind, "stop");
  assert.equal(s({ first_on: TODAY, answer: "Send it", answer_on: TODAY }).kind, "price");
  assert.deepEqual([s({ quote_on: TODAY, answer: "Send it" }).kind, s({ quote_on: TODAY }).due], ["quote", "2026-12-31"]);
  assert.equal(s({ paid_on: TODAY, answer: "Send it" }).kind, "client");
  assert.equal(s({ answer: "No", first_on: TODAY }).kind, "stop");
});

test("the automatic check counts, but a later look by hand counts more", () => {
  assert.equal(nextStep(lead({ recheck: "Repaired", recheck_on: "2026-12-27" }), TODAY).kind, "repaired");
  assert.equal(nextStep(lead({ recheck: "Repaired", recheck_on: "2026-12-27", looked_on: TODAY, still_there: true }), TODAY).kind, "first");
  assert.equal(isFresh(lead({ checked_on: "2026-10-01", recheck: "Still there", recheck_on: "2026-12-20" }), TODAY), true);
  // Unclear: a finding of yesterday still counts, an old one needs a look.
  assert.equal(nextStep(lead({ recheck: "Not clear", recheck_on: "2026-12-27" }), TODAY).kind, "first");
  assert.equal(nextStep(lead({ checked_on: "2026-12-01", recheck: "Not clear", recheck_on: "2026-12-27" }), TODAY).text, "Open the website and look");
  assert.equal(nextStep(lead({ recheck: "Does not open", recheck_on: "2026-12-27" }), TODAY).kind, "look");
  assert.equal(nextStep(lead({ recheck: "Does not open", recheck_on: "2026-12-27", looked_on: TODAY, still_there: true }), TODAY).kind, "first");
});

test("no email after a no, after three messages, without an address, or to a repaired website", () => {
  assert.equal(emailStep(lead()), 1);
  assert.equal(emailStep(lead({ first_on: TODAY })), 2);
  assert.equal(emailStep(lead({ first_on: TODAY, second_on: TODAY })), 3);
  assert.equal(emailStep(lead({ first_on: TODAY, answer: "Send it" })), 4);
  for (const p of [{ answer: "No" }, { answer: "Came back" }, { email: null }, { first_on: TODAY, second_on: TODAY, third_on: TODAY }, { still_there: false }, { paid_on: TODAY }, { archived: true }, { answer: "Send it", quote_on: TODAY }] as Partial<Lead>[]) assert.equal(emailStep(lead(p)), null, JSON.stringify(p));
});

test("today shows late steps first, then the best new businesses", () => {
  const { due, next } = todayList([lead({ id: "a", no: 1 }), lead({ id: "b", no: 2, first_on: "2026-12-20" }), lead({ id: "c", no: 3, first_on: "2026-12-15" }), lead({ id: "d", no: 4, priority: "Top twenty" })], TODAY);
  assert.deepEqual(due.map((l) => l.id), ["c", "b"]);
  assert.deepEqual(next.map((l) => l.id), ["d", "a"]);
});

test("cells understand dates and amounts, and refuse nonsense", () => {
  const col = (k: string) => COLUMNS.find((c) => c.key === k)!;
  for (const t of ["28 Dec 2026", "28 december", "28/12/2026", "28.12.", "2026-12-28", "today"]) assert.equal(parseDay(t, TODAY), "2026-12-28", t);
  for (const t of ["31/02/2027", "abc", "12", "2026-13-01"]) assert.equal(parseDay(t, TODAY), null, t);
  assert.deepEqual(parse(col("quote_paise"), "₹1,999", TODAY), { ok: true, value: 199900 });
  assert.equal(parse(col("quote_paise"), "-5", TODAY).ok, false);
  assert.deepEqual(parse(col("answer"), "send it", TODAY), { ok: true, value: "Send it" });
  assert.equal(parse(col("answer"), "perhaps", TODAY).ok, false);
  assert.deepEqual(parse(col("still_there"), "no", TODAY), { ok: true, value: false });
  assert.deepEqual(parse(col("email"), " Info@Example.TEST ", TODAY), { ok: true, value: "info@example.test" });
  assert.equal(parse(col("email"), "not a mail", TODAY).ok, false);
  assert.equal(parse(col("name"), "", TODAY).ok, false);
  assert.equal(parse(col("step"), "x", TODAY).ok, false);
  assert.deepEqual(alongWith(lead(), "answer", "Send it", TODAY), { answer_on: TODAY });
  assert.deepEqual(alongWith(lead({ paid_on: "2026-12-01" }), "paid_paise", 5, TODAY), {});
  assert.deepEqual([letter(0), letter(25), letter(26), letter(51)], ["A", "Z", "AA", "AZ"]);
  assert.equal(show(lead({ quote_paise: 12345600 }), col("quote_paise"), TODAY), "₹1,23,456");
});

test("the download for Excel cannot start a formula", () => {
  const out = csv([lead({ name: "=HYPERLINK(1)", notes: 'He said "yes"' })], COLUMNS, TODAY);
  assert.ok(out.includes(`"'=HYPERLINK(1)"`) && out.includes('"He said ""yes"""') && out.includes('"+91 90000 00000"'));
});

test("answers from the inbox are understood", () => {
  for (const t of ["No", "no thanks", "Hi, no thank you.", "Not interested", "STOP", "Please remove us from your list", "vendam", "We are not interested in this."]) assert.equal(readAnswer(t), "No", t);
  for (const t of ["Yes", "Yes, please send me the picture.", "ok send", "Sure", "Hello, yes please", "Send"]) assert.equal(readAnswer(t), "Send it", t);
  assert.equal(readAnswer("Please write again next month, we are busy."), "Later");
  assert.equal(readAnswer("Who gave you this address?"), "Other answer");
  assert.equal(readAnswer("No problem, please send the details"), "Other answer");
  assert.equal(readAnswer('Yes\n\nOn Mon, 28 Dec 2026 at 10:00, Vikash wrote:\n> If you do not want to hear from me, answer "no"'), "Send it");
  assert.equal(ownWords("Hello\n-- \nSignature"), "Hello");
  const known = new Set(["info@example.test"]);
  assert.equal(bouncedAddress("Delivery has failed to these recipients: Info@example.test", known), "info@example.test");
  assert.equal(bouncedAddress("Your invoice for info@example.test", known), null);
  assert.equal(bouncedAddress("Undelivered: other@example.test", known), null);
});

test("prices below ₹5,000 are paid after the repair, also in dollars", () => {
  assert.deepEqual([paidAfterwards("₹999"), paidAfterwards("₹4,999"), paidAfterwards("₹5,000"), paidAfterwards("$25"), paidAfterwards("$59"), paidAfterwards("$120"), paidAfterwards(null)], [true, true, false, true, false, false, false]);
  assert.match(draft(lead(), 4).paragraphs.join(" "), /costs ₹999\. Typically 1 to 2 hours\. You pay when the repair works/);
  assert.match(draft(lead({ price_now: "₹25,000" }), 4).paragraphs.join(" "), /one half before the start/);
});

const assets = "https://www.logicintelligencetechnologies.in/email-assets", unsubscribe = "https://www.logicintelligencetechnologies.in/unsubscribe?token=abc";
const make = (id: (typeof TEMPLATES)[number]["id"], l = lead(), values: Record<string, string> = {}, step: 1 | 4 = 1) => renderLetter(id, { base: letterBase(l, step), values, pictures: {}, assets, unsubscribe });

test("every letter carries sender, address and the way out, and stays small enough for Gmail", () => {
  assert.deepEqual(TEMPLATES.map((t) => t.name), ["LIT Template Two", "LIT Template Three", "LIT Template Four", "Simple letter"]);
  for (const t of TEMPLATES) {
    const l = make(t.id);
    for (const part of [l.html, l.text]) for (const must of [unsubscribe, "Eachanari, Coimbatore", "Vikash Saravanan", "hello@logicintelligencetechnologies.in"]) assert.ok(part.includes(must), `${t.name}: ${must}`);
    assert.ok(l.html.length < 60_000, `${t.name}: ${l.html.length}`);
    assert.ok(l.html.includes("The call link dials another number."), t.name);
    assert.equal(l.subject, "Your call link");
    assert.equal(new Set(l.slots.map((s) => s.key)).size, l.slots.length);
    assert.ok(l.slots.every((s) => /^[a-z0-9]{1,24}$/i.test(s.key)), t.name);
  }
});

test("the letters show the full round company logo, and the company name on one line", () => {
  for (const t of TEMPLATES) {
    const { html } = make(t.id), visible = html.replace(/<(style|title)[\s\S]*?<\/\1>|<[^>]*>/gi, "\n");
    assert.doesNotMatch(visible, /logic\s+intelligence\s+technologies/i, `${t.name}: the name can break`);
    assert.match(visible, /Logic&nbsp;Intelligence&nbsp;Technologies/i, t.name);
    if (t.id === "simple") continue;
    assert.match(html, /logos\/lit-company-round\.png/, t.name);
    assert.match(html, /class="brand"[^>]*white-space:nowrap[^>]*>Logic&nbsp;Intelligence&nbsp;Technologies</i, t.name);
  }
});

test("names and typed texts cannot bring code into a letter", () => {
  for (const t of TEMPLATES) {
    const { html } = make(t.id, lead(), { message: "<script>alert(1)</script>\n\n\"><img src=x onerror=1>", title: "<b>x</b>", button: "<i>y</i>" });
    assert.ok(!/<script|onerror=1>|<Hotel>|<b>x|<i>y/i.test(html), t.name);
  }
});

test("every picture of the templates exists, and the numbers are true", () => {
  for (const t of TEMPLATES) for (const m of make(t.id).html.matchAll(/https:\/\/www\.logicintelligencetechnologies\.in\/(email-assets\/[^"')\s]+)/g)) assert.ok(existsSync(`public/${m[1]}`), `${t.name}: ${m[1]}`);
  assert.equal(WEBSITE_REPAIRS.length, 13); // "13 repairs" in LIT Template Three
  assert.ok(!make("two", lead({ country: "IE", price_now: "$25" })).html.includes("₹"));
  assert.ok(!make("three", lead({ country: "IE", price_now: "$25" })).html.includes("₹"));
});

test("the Friday numbers count by week", () => {
  const ls = [lead({ id: "a", first_on: "2026-12-28", answer: "Send it", answer_on: "2026-12-30", paid_on: "2027-01-05", paid_paise: 99900 }), lead({ id: "b", first_on: "2026-12-29", answer: "Came back", answer_on: "2026-12-29" })];
  const w = weeks(ls, "2027-01-06", 2);
  assert.deepEqual([w[1].from, w[1].sent, w[1].replies, w[1].cameBack, w[1].sendIt], ["2026-12-28", 2, 1, 1, 1]);
  assert.deepEqual([w[0].from, w[0].clients, w[0].received], ["2027-01-04", 1, 99900]);
  assert.deepEqual([tally(ls).written, tally(ls).replies, tally(ls).received], [2, 1, 99900]);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("a message on WhatsApp is written down with its day, and the next step follows", () => {
  const day = "2026-12-27", first = lead({ email: null, whatsapp: "+91 90000 00001" });
  assert.equal(chatStep(first), 1);
  assert.deepEqual(chatPatch(first, day), { first_on: day, way: "WhatsApp" });
  const second = { ...first, ...chatPatch(first, day)! };
  assert.equal(chatStep(second), 2);
  assert.deepEqual(chatPatch(second, "2027-01-01"), { second_on: "2027-01-01" });
  assert.equal(nextStep(second, day).due, "2027-01-01");
  assert.deepEqual(chatPatch(lead({ first_on: day, answer: "Came back", answer_on: day }), day), { first_on: day, way: "WhatsApp", answer: null, answer_on: null });
  assert.equal(chatPatch(lead({ answer: "No" }), day), null, "never after a no");
  assert.deepEqual(chatPatch(lead({ first_on: day, answer: "Send it", price_now: "₹6,999" }), day), { quote_on: day, quote_paise: 699_900 });
});

test("the sheet finds rows with the same name, email or website", () => {
  const rows = [lead({ no: 1, name: "Example Interiors", email: "a@example.test", website: "one.test" }), lead({ no: 2, name: "EXAMPLE  interiors", email: "b@example.test", website: "two.test" }), lead({ no: 3, name: "Other", email: "b@example.test", website: "three.test" })];
  assert.deepEqual(doubles(rows).map((d) => [d.what, d.rows]), [["name", [1, 2]], ["email", [2, 3]]]);
  assert.deepEqual(doubles([{ ...rows[0], archived: true }, rows[1]]), []);
});

test("names and addresses cannot be pulled into the next row, and answers come in by themselves", () => {
  const read = (f: string) => readFileSync(f, "utf8");
  assert.match(read("src/app/admin/leads-sheet/Grid.tsx"), /every\(\(c\) => c\.daily\) \? \(\s*<span aria-hidden title="Pull down/);
  assert.match(read("src/app/admin/leads-sheet/LeadsSheet.tsx"), /\/api\/admin\/leads-sheet\/refresh/);
  const route = read("src/app/api/admin/leads-sheet/refresh/route.ts");
  assert.ok(route.indexOf('requireCapabilityApi(request, "outreach.manage")') > 0 && route.indexOf('requireCapabilityApi(request, "outreach.manage")') < route.indexOf("await processInboxAutoReplies()"), "only the founder may start it");
  const chat = read("src/lib/omnichannel/channels.ts");
  assert.ok(chat.indexOf("await leadAnswer(msg)") > chat.indexOf("await handleFounderCommand(msg)"), "the founder himself is never taken for a lead");
});

test("a mobile number in an answer is found, but never our own from the quoted letter", () => {
  const own = "+91 70000 00000";
  assert.equal(mobileIn("Yes, please send.\n\nRavi\nMobile: 98765 43210\n\nOn Mon, 28 Dec 2026, Vikash wrote:\n> +91 70000 00000", own), "+91 98765 43210");
  assert.equal(mobileIn("Call me on +91-9876543210", own), "+91 98765 43210");
  assert.equal(mobileIn("Yes\n--\nRavi, 098765 43210", own), "+91 98765 43210");
  assert.equal(mobileIn("Is 70000 00000 your number?", own), null);
  assert.equal(mobileIn("Order 20261227001 and pin 641021", own), null);
  assert.equal(mobileIn("Yes\n> call 98765 43210", own), null);
});

test("chats of interested people become rows, and the founder can ask for his leads", () => {
  const read = (f: string) => readFileSync(f, "utf8");
  const chat = read("src/lib/omnichannel/channels.ts"), inbox = read("src/lib/leads-sheet/inbox.ts");
  assert.ok(chat.indexOf("if (!signal.qualified) return;") < chat.indexOf("await addChatLead("), "chit-chat makes no row");
  assert.match(inbox, /ignoreDuplicates: true/, "one row for each chat");
  assert.match(inbox, /cameToUs\(lead\.id\) && !open\)[\s\S]{0,260}return null;/, "people who wrote first keep the assistant until they have a quotation");
  assert.match(read("src/lib/omnichannel/founder.ts"), /sheetDigest\(now\)/);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { newWebsiteOf, repairSteps, typicalTime } from "../../src/config/repair-details";
import { WEBSITE_REPAIRS } from "../../src/config/website-repair";
import { clientQuestion } from "../../src/lib/omnichannel/client-desk-pure";

/** Every kind of fault that stands in the leads sheet. */
const FAULTS = "broken building cert_expired cert_name cert_self demo_address desc_sample down email_as_page form_vendor http404 lorem mail_broken mail_dead mail_other mail_sample mail_text nav404 nodesc noindex nomobile old_wp only_http slow spam taken tel_country tel_length tel_other tel_sample tel_second text title tpl unstyled wa_broken wide".split(" ");

test("every fault has three to five clear steps, without big words and without a date", () => {
  for (const f of [...FAULTS, null, "something new"]) {
    const steps = repairSteps(f);
    assert.ok(steps.length >= 3 && steps.length <= 5, `${f}`);
    for (const s of steps) {
      assert.ok(s.length <= 170 && /[.]$/.test(s), s);
      assert.ok(!/\b(guarantee|best|free|always first|immediately|24 hours)\b/i.test(s), s);
    }
  }
});
test("the time is a range that starts with the planned hours", () => {
  assert.equal(typicalTime("1 hour"), "Typically 1 to 2 hours");
  assert.equal(typicalTime("2 hours"), "Typically 2 to 3 hours");
  assert.equal(typicalTime("3 hours"), "Typically 3 to 4 hours");
  assert.equal(typicalTime("5 hours"), "Typically 5 to 7 hours");
  assert.equal(typicalTime("7 hours"), "Typically 1 to 2 working days");
  assert.equal(typicalTime("13 hours"), "Typically 2 to 3 working days");
  for (const t of [null, "", "published price", "-"]) assert.equal(typicalTime(t), "We agree on the day with you before we start");
  for (const r of WEBSITE_REPAIRS) if (r.hours) assert.match(typicalTime(`${r.hours} ${r.hours === 1 ? "hour" : "hours"}`), /^Typically \d/);
});
test("only a new website becomes a project with an agreement", () => {
  assert.equal(newWebsiteOf("Business Website: 5 pages, made for phones, with contact form and map"), "business-website");
  assert.equal(newWebsiteOf("Digital Launch Pack: new address, new website, old entries corrected"), "digital-launch-pack");
  for (const w of ["The correct link on every page, tested before and after", "Cause found, website back online, hosting and certificate set up", null]) assert.equal(newWebsiteOf(w), null);
});
test("clients get answers about their own things, other questions go to the assistant", () => {
  const cases: Array<[string, ReturnType<typeof clientQuestion>]> = [
    ["How is my project?", "project"], ["status of my website", "project"], ["website ready aagiducha? work mudinjidha", "project"], ["When is my order ready", "project"],
    ["What do I have to pay?", "payment"], ["evlo pay pannanum", "payment"], ["send me the payment link", "payment"], ["my invoice", "payment"],
    ["I have a problem with the contact page", "problem"], ["website work aagala", "problem"], ["it is not working since yesterday", "problem"],
    ["status of my application", "application"], ["my job application update", "application"],
    ["What are your prices?", null], ["Do you build apps?", null], ["no problem, thank you", null], ["hi", null],
  ];
  for (const [t, want] of cases) assert.equal(clientQuestion(t), want, t);
});

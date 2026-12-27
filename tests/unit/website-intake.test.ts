/** What we ask before a website repair, how a customer lets us in, and that no password is ever asked for or stored. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { BUILT, CODE, CONSENT, HOST, INVITE_EMAIL, INVITE_GITHUB, REPAIR_TERMS, accessSteps, extraTime, looksSecret, needsDomain, removeSteps, workSteps, type Intake } from "../../src/config/website-intake";
import { WEBSITE_REPAIRS } from "../../src/config/website-repair";
import { RepairIntake, Setup, intakeLines, mergeIntake, siteAddress, storedIntake } from "../../src/lib/orders/intake";
import { founderOrder, accessStep, inSupport, reportOf, type ServiceOrder } from "../../src/lib/orders/rules";

const every: Intake[] = Object.keys(BUILT).flatMap((built) => Object.keys(HOST).flatMap((host) => Object.keys(CODE).map((code) => ({ built, host, code }) as Intake)));

test("every website has a way in, a way to work, and a way out", () => {
  for (const i of every) {
    for (const domain of [false, true]) {
      const inside = accessSteps(i, domain), work = workSteps(i, domain), out = removeSteps(i, domain), name = JSON.stringify(i);
      assert.ok(inside.length >= 1 && inside.every((g) => g.steps.length >= 2 && g.steps.length <= 5), name);
      assert.ok(work.length === inside.length && work.every((g) => g.steps.length >= 1), name);
      assert.ok(out.every((g) => g.steps.length >= 1), name);
      if (inside.some((g) => g.steps.join(" ").includes(INVITE_EMAIL)) && !inside.every((g) => g.title === "The address of your website")) assert.ok(out.length >= 1 || i.host === "unknown" || i.host === "other", name);
    }
  }
});
test("nobody is ever asked for a password, and the words are simple", () => {
  const all = [...every.flatMap((i) => [...accessSteps(i, true), ...removeSteps(i, true)].flatMap((g) => [g.title, ...g.steps, g.role ?? ""])), CONSENT, ...REPAIR_TERMS.flatMap((t) => [t.title, t.text])];
  for (const t of new Set(all)) {
    assert.doesNotMatch(t, /\bsend (us )?(your|the|a) password|give us (your|the) (password|login)/i, t);
    assert.doesNotMatch(t, /\bfree\b|cashfree|pvt|private limited|—|–/i, t);
    assert.ok(t.length <= 230, `too long: ${t}`);
  }
});
test("the steps fit the website: builder, code place, ZIP, unknown", () => {
  const titles = (i: Intake) => accessSteps(i).map((g) => g.title);
  assert.deepEqual(titles({ built: "shopify", host: "vercel", code: "github" }), ["Shopify"], "a builder has everything in one place");
  assert.deepEqual(titles({ built: "wordpress", host: "hostinger" }), ["WordPress", "Your hosting at Hostinger"]);
  assert.deepEqual(titles({ built: "code", host: "cloudflare", code: "github" }), ["Your code at GitHub", "Your hosting at Cloudflare"]);
  assert.deepEqual(titles({ built: "code", host: "unknown", code: "folder" }), ["Your files", "Your hosting"], "only a ZIP and nobody knows the hosting");
  assert.deepEqual(titles({}), ["Your hosting"]);
  assert.ok(accessSteps({ code: "github" })[0].steps.join(" ").includes(INVITE_GITHUB));
  assert.match(accessSteps({ built: "code", host: "vercel" })[0].steps.join(" "), /Hobby plan\? It has no members/);
  assert.match(workSteps({ code: "folder" })[0].steps.join(" "), /older|Save the untouched state/);
});
test("only faults at the certificate, the address or the mail ask for the domain", () => {
  assert.ok(needsDomain("security-warning") && needsDomain("website-down") && needsDomain("email-address") && needsDomain("cert_expired"));
  assert.ok(!needsDomain("contact-link") && !needsDomain("other") && !needsDomain(null));
  for (const slug of ["security-warning", "website-down", "email-address"]) assert.ok(WEBSITE_REPAIRS.some((r) => r.slug === slug), slug);
});
test("a ZIP file takes one hour more, an unknown hosting starts later, a builder needs neither", () => {
  assert.equal(extraTime({ built: "code", code: "folder", host: "netlify" }).reduce((n, x) => n + x.hours, 0), 1);
  assert.equal(extraTime({ built: "wix", code: "folder" }).length, 0);
  assert.match(extraTime({ built: "code", host: "unknown" })[0].text, /find out together/);
  assert.match(extraTime({ built: "wix" }, true)[0].text, /48 hours/);
});
test("a password or a key is recognised, a normal sentence is not", () => {
  for (const t of ["Password: Ravi@123", "the password is hunter2024", "pwd=abcd1234", "ftp://ravi:secret9@example.com/", "API key: 12345678", `gh${"p"}_0123456789abcdefABCDEF`, "token = abcdefgh"]) assert.ok(looksSecret(t), t);
  for (const t of ["I forgot my password, what now?", "The login page shows an error", "https://drive.google.com/file/d/1AbC?usp=sharing", "The PIN code field is missing", "Our key customers cannot call", "Please do not send passwords"]) assert.ok(!looksSecret(t), t);
});
test("the form takes an address in every way people write it, and nothing else", () => {
  assert.deepEqual(siteAddress("www.Example.com/Shop"), { url: "https://www.example.com/Shop", site: "example.com" });
  assert.equal(siteAddress("http://example.co.in/")?.url, "http://example.co.in");
  for (const t of ["", "ravi@example.com", "my shop", "localhost", "http://192.168.1.4/", "example", "https://intranet.local/x", "javascript:alert(1)", "ftp://example.com"]) assert.equal(siteAddress(t), null, t);
});
test("the answers are stored without empty fields, and with the price from our list as a suggestion", () => {
  const ok = RepairIntake.parse({ url: "example.com", problem: "security-warning", what: "Chrome says not secure", steps: "", built: "wordpress", host: "hostinger", needBy: "", files: [] });
  const s = storedIntake(ok);
  assert.deepEqual(Object.keys(s).sort(), ["built", "country", "host", "offer", "problem", "url", "what"]);
  assert.deepEqual(s.offer, { price: "₹1,999", work: "A new certificate that renews itself, every visitor led to the secure address", time: "3 hours" });
  assert.equal(storedIntake({ ...ok, country: "GB" }).offer?.price, "$25");
  assert.equal(storedIntake({ ...ok, problem: "other" }).offer, undefined, "an unknown fault has no price before we have looked");
  assert.deepEqual(intakeLines(s).map(([k]) => k), ["Website", "Kind of fault", "What is broken", "Built with", "Hosted at"]);
  for (const bad of [{ url: "example", what: "It is broken" }, { url: "example.com", what: "x" }, { url: "example.com", what: "It is broken", files: ["../../etc/passwd"] }, { url: "example.com", what: "Password: Ravi@123" }, { url: "example.com", what: "It is broken", host: "my cousin" }]) assert.ok(!RepairIntake.safeParse(bad).success, JSON.stringify(bad));
});
test("a later answer replaces an old one, and 'I do not know' never deletes one", () => {
  const old: Intake = { host: "vercel", built: "code", url: "https://example.com" };
  assert.deepEqual(mergeIntake(old, Setup.parse({ host: "unknown", built: "wordpress", approver: "Ravi" })), { host: "vercel", built: "wordpress", url: "https://example.com", approver: "Ravi" });
});
test("the founder's short commands for a repair", () => {
  assert.deepEqual(founderOrder("REPAIRED 1001: the certificate was renewed"), { act: "repaired", name: "1001", note: "the certificate was renewed" });
  assert.deepEqual(founderOrder("repaired Ravi Stores"), { act: "repaired", name: "Ravi Stores" });
  assert.deepEqual(founderOrder("ACCESS 1001"), { act: "access", name: "1001" });
  assert.deepEqual(founderOrder("cannot 1001: the source is lost"), { act: "cannot", name: "1001", note: "the source is lost" });
  assert.deepEqual(founderOrder("BIGGER 1001 2,999, 3 hours: the plugin is broken too"), { act: "bigger", name: "1001", rupees: 2999, hours: 3, note: "the plugin is broken too" });
  assert.deepEqual(founderOrder("bigger 1001 ₹4,499: two more pages"), { act: "bigger", name: "1001", rupees: 4499, hours: null, note: "two more pages" });
  for (const t of ["Access to the admin page is slow", "Cannot open the leads", "What is bigger?", "Repair status?"]) assert.equal(founderOrder(t), null, t);
});
test("two reminders for the access, then the founder calls, and never when we are in", () => {
  const o = { kind: "repair", status: "accepted", accepted_at: "2026-12-28T06:00:00Z", first_paid_at: null, access_at: null, reminders: 0 } as Parameters<typeof accessStep>[0], day = (n: number) => new Date(Date.parse(o.accepted_at!) + n * 86_400_000);
  assert.equal(accessStep(o, day(0.5)), null);
  assert.equal(accessStep(o, day(1)), "remind");
  assert.equal(accessStep({ ...o, reminders: 1 }, day(2)), null);
  assert.equal(accessStep({ ...o, reminders: 1 }, day(3)), "remind");
  assert.equal(accessStep({ ...o, reminders: 2 }, day(5)), "tell");
  assert.equal(accessStep({ ...o, reminders: 3 }, day(30)), null);
  assert.equal(accessStep({ ...o, access_at: "2026-12-28T07:00:00Z" }, day(9)), null);
});
test("the report uses the founder's words, else the quotation, and the support runs seven days", () => {
  const o = { kind: "repair", report: {}, facts: [["What is wrong", "The call button is wrong"]], work: "The correct link on every page", repaired_at: "2026-12-28T06:00:00Z" } as unknown as ServiceOrder;
  assert.deepEqual(reportOf(o), { wrong: "The call button is wrong", changed: "The correct link on every page", until: "4 January 2027" });
  assert.equal(reportOf({ ...o, report: { changed: "New number in the header" } }).changed, "New number in the header");
  assert.ok(inSupport(o, new Date("2027-01-04T05:00:00Z")) && !inSupport(o, new Date("2027-01-04T07:00:00Z")));
});

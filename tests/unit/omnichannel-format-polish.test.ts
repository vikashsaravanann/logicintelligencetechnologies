import { test } from "node:test";
import assert from "node:assert/strict";
import { formatForChannel } from "../../src/lib/omnichannel/format";

const CH = ["whatsapp", "instagram", "telegram"] as const;
const URL = "https://www.logicintelligencetechnologies.in/services/full-stack-development";

test("angle-bracket links lose their brackets on every channel", () => {
  for (const ch of CH) {
    const out = formatForChannel(`Details: <${URL}>`, ch);
    assert.ok(!out.includes(`<${URL}>`) && !out.includes(`&lt;${URL}&gt;`), `${ch}: ${out}`);
    assert.ok(out.includes(URL), ch);
  }
});

test("prices the model wrote without a currency get the rupee sign back", () => {
  const md = "• **Full-Stack Web Development**: 25,000 · up to 8 pages\n• Maintenance from 999/month\n• Starts at 1,25,000 for ERP\n• Consultation ₹49 and Rs. 500 stay as written";
  for (const ch of CH) {
    const out = formatForChannel(md, ch);
    assert.match(out, /₹25,000 · up to 8 pages/, ch);
    assert.match(out, /from ₹999\/month/, ch);
    assert.match(out, /at ₹1,25,000 for ERP/, ch);
    assert.match(out, /₹49 and Rs\. 500/, ch);
    assert.ok(!/₹₹/.test(out), ch);
  }
});

test("numbers that are not prices are left alone", () => {
  const out = formatForChannel("We have 1,053 connections and 88,000 followers; call 98940 10533.", "whatsapp");
  assert.equal(out, "We have 1,053 connections and 88,000 followers; call 98940 10533.");
});

test("italics, strikethrough, quotes, rules and sub-bullets use each app's own style", () => {
  const md = "Intro *gently* and _softly_\n~~old~~ new\n> Note this\n---\n- top\n  - inner";
  const wa = formatForChannel(md, "whatsapp");
  assert.match(wa, /Intro _gently_ and _softly_/);
  assert.match(wa, /~old~ new/);
  assert.match(wa, /^> Note this$/m);
  assert.ok(!/^---$/m.test(wa));
  assert.match(wa, /^• top\n {2}◦ inner$/m);

  const tg = formatForChannel(md, "telegram");
  assert.match(tg, /Intro <i>gently<\/i> and <i>softly<\/i>/);
  assert.match(tg, /<s>old<\/s> new/);
  assert.match(tg, /<blockquote>Note this<\/blockquote>/);

  const ig = formatForChannel(md, "instagram");
  assert.ok(!/[*_~]/.test(ig), ig);
  assert.match(ig, /𝘨𝘦𝘯𝘵𝘭𝘺/); // sans-serif italic
  assert.match(ig, /▎ Note this/);
});

test("WhatsApp bold inside a heading line is not doubled", () => {
  assert.equal(formatForChannel("## **Our services**", "whatsapp"), "*Our services*");
  assert.equal(formatForChannel("### Pricing", "instagram"), "𝗣𝗿𝗶𝗰𝗶𝗻𝗴");
});

test("founder alerts get a bold title in each app's own style", async () => {
  const { founderAlertForChannel } = await import("../../src/lib/notify/founder-alerts");
  const alert = { kind: "handoff", channel: "Instagram Direct", name: "priya_k", message: "HUMAN" } as const;
  assert.match(founderAlertForChannel(alert, "whatsapp"), /^\*🙋 A customer asked for a person on Instagram Direct: priya_k\*\n/);
  assert.match(founderAlertForChannel(alert, "instagram"), /^🙋 𝗔 𝗰𝘂𝘀𝘁𝗼𝗺𝗲𝗿/);
  assert.match(founderAlertForChannel(alert, "telegram"), /^<b>🙋 A customer/);
});

test("the blank line between a heading and its list is kept", () => {
  assert.equal(formatForChannel("## Plans\n\n- one\n- two", "whatsapp"), "*Plans*\n\n• one\n• two");
});

test("<br> line breaks inside table cells become sub-bullets, never literal tags", () => {
  const md = "| Package | Price | Includes | Link |\n|---|---|---|---|\n| **Digital Launch Pack** | ₹29,999 | • 5-page website <br>• Mobile-responsive design<br/>• Basic SEO | https://x.in/p |";
  for (const ch of CH) {
    const out = formatForChannel(md, ch);
    assert.ok(!/<br|&lt;br/i.test(out), `${ch}: ${out}`);
    assert.match(out, /₹29,999/);
    assert.match(out, /\n {2}◦ 5-page website\n {2}◦ Mobile-responsive design\n {2}◦ Basic SEO/, ch);
    assert.match(out, /https:\/\/x\.in\/p/, ch);
  }
  assert.equal(formatForChannel("Line one<br>Line two", "whatsapp"), "Line one\nLine two");
});

// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeModule;

import assert from "node:assert/strict";
import test from "node:test";

import { looksLikeFounderAction, matchPeople, parseFounderPlan, waNumber } from "../../src/lib/omnichannel/founder-actions-pure";

const ch = require("../../src/lib/omnichannel/channels") as typeof import("../../src/lib/omnichannel/channels");
const media = require("../../src/lib/omnichannel/media") as typeof import("../../src/lib/omnichannel/media");

test("a WhatsApp screenshot becomes a media message, not the text [image message]", () => {
  const body = {
    entry: [{ changes: [{ value: {
      contacts: [{ wa_id: "919800000000", profile: { name: "Ravi" } }],
      messages: [{ id: "wamid.1", from: "919800000000", type: "image", image: { id: "1234567890", mime_type: "image/jpeg", caption: "what is this error?" } }],
    } }] }],
  };
  const [m] = ch.parseWhatsApp(body);
  assert.equal(m.text, "what is this error?");
  assert.deepEqual(m.media, { kind: "image", id: "1234567890", mime: "image/jpeg", filename: undefined });
});

test("a WhatsApp PDF keeps its file name", () => {
  const body = { entry: [{ changes: [{ value: { messages: [{ id: "wamid.2", from: "919800000000", type: "document", document: { id: "999999999", mime_type: "application/pdf", filename: "Agreement.pdf" } }] } }] }] };
  const [m] = ch.parseWhatsApp(body);
  assert.equal(m.text, "[document]");
  assert.equal(m.media?.filename, "Agreement.pdf");
});

test("an Instagram photo carries its CDN link", () => {
  const body = { object: "instagram", entry: [{ id: "17800", messaging: [{ sender: { id: "555" }, message: { mid: "m1", attachments: [{ type: "image", payload: { url: "https://scontent.cdninstagram.com/x.jpg" } }] } }] }] };
  const [m] = ch.parseInstagram(body);
  assert.equal(m.media?.kind, "image");
  assert.equal(m.media?.url, "https://scontent.cdninstagram.com/x.jpg");
});

test("only Meta CDN links are downloaded", () => {
  assert.equal(media.isMetaCdn("https://scontent.cdninstagram.com/a.jpg"), true);
  assert.equal(media.isMetaCdn("https://lookaside.fbsbx.com/ig_messaging_cdn/?asset_id=1"), true);
  assert.equal(media.isMetaCdn("https://evil.example.com/cdninstagram.com.jpg"), false);
  assert.equal(media.isMetaCdn("http://scontent.cdninstagram.com/a.jpg"), false);
});

test("founder commands are recognised, questions are not", () => {
  assert.equal(looksLikeFounderAction("Send an email to Dharani saying confirmation comes in 24-48 hours"), true);
  assert.equal(looksLikeFounderAction("is the website down?"), true);
  assert.equal(looksLikeFounderAction("Dharani-ku mail anuppu"), true);
  assert.equal(looksLikeFounderAction("hi"), false);
});

test("the plan is validated and anything malformed becomes 'none'", () => {
  const ok = parseFounderPlan('```json\n{"action":"send_email","to_name":"Dharani","to_email":null,"subject":"Your application","body":"Hi Dharani, thank you for applying."}\n```');
  assert.equal(ok.action, "send_email");
  assert.equal(parseFounderPlan('{"action":"send_email","to_email":"not-an-email","subject":"x","body":"short"}').action, "none");
  assert.equal(parseFounderPlan("I can't do that").action, "none");
  assert.equal(parseFounderPlan('{"action":"delete_everything"}').action, "none");
});

test("people are matched by name and de-duplicated", () => {
  const rows = [
    { id: "1", name: "Dharani S", email: "d@x.in", phone: null, source: "careers", created_at: "2026-12-20T10:00:00Z" },
    { id: "2", name: "Dharani S", email: "d@x.in", phone: null, source: "careers", created_at: "2026-12-21T10:00:00Z" },
    { id: "3", name: "Dharanidharan K", email: "k@x.in", phone: null, source: "contact", created_at: "2026-12-19T10:00:00Z" },
  ];
  assert.deepEqual(matchPeople(rows, "dharani s").map((r) => r.id), ["2"]);
  assert.equal(matchPeople(rows, "Dharani").length, 2);
  assert.equal(matchPeople(rows, "Priya").length, 0);
  assert.equal(waNumber("+91 98765 43210"), "919876543210");
  assert.equal(waNumber("98765 43210"), "919876543210");
  assert.equal(waNumber("123"), null);
});

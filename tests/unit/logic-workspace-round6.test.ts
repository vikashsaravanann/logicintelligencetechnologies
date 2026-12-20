import { test } from "node:test";
import assert from "node:assert/strict";
import { render } from "@react-email/components";
import { ATTACH, checkAttachment } from "../../src/config/logic-attachments";
import { LOGIC_MODELS, canUseModel, hasProFeatures, logicModel, assistantLimit } from "../../src/config/logic-models";
import { EMAIL_TEMPLATE_REGISTRY } from "../../src/lib/email/template-registry";

test("attachments: videos and oversized files are refused, allowed files pass", () => {
  assert.ok(checkAttachment("clip.mp4", 1_000_000, "video/mp4"));
  assert.ok(checkAttachment("clip.mov", 1_000_000, "video/quicktime"));
  assert.ok(checkAttachment("huge.pdf", ATTACH.maxBytes + 1, "application/pdf"));
  assert.ok(checkAttachment("script.exe", 1000, "application/octet-stream"));
  assert.equal(checkAttachment("brief.pdf", 2 * 1024 * 1024, "application/pdf"), null);
  assert.equal(checkAttachment("notes.docx", 50_000, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"), null);
  assert.equal(checkAttachment("page.html", 5_000, "text/html"), null);
  assert.equal(checkAttachment("photo.webp", 300_000, "image/webp"), null);
  assert.equal(ATTACH.maxFiles, 3);
});

test("models: Swift to Forge on every account, Apex on Pro and above", () => {
  assert.deepEqual(LOGIC_MODELS.map((m) => m.label), ["Logic Swift 1.0", "Logic Core 1.0", "Logic Prism 1.0", "Logic Forge 1.0", "Logic Apex 1.0"]);
  assert.equal(canUseModel("included", "swift"), true);
  assert.equal(canUseModel("included", "core"), true);
  assert.equal(canUseModel("included", "apex"), false, "Apex needs Pro or higher");
  assert.equal(canUseModel("plus", "apex"), false);
  assert.equal(canUseModel("pro", "apex"), true);
  assert.equal(canUseModel("max", "apex"), true);
  assert.equal(canUseModel("team", "apex"), true);
  assert.equal(canUseModel("enterprise", "apex"), true);
  assert.equal(canUseModel("included", "forge"), true);
  assert.equal(canUseModel("included", "symphony"), false, "old Apex id is gated too");
  assert.equal(canUseModel("plus", "core"), true);
  assert.equal(logicModel("nope" as never).id, "swift");
});

test("plan locks: Personal Intelligence, Task, Voice and Browser need Pro or Max", () => {
  assert.equal(hasProFeatures("included"), false);
  assert.equal(hasProFeatures("plus"), false);
  assert.equal(hasProFeatures("pro"), true);
  assert.equal(hasProFeatures("max"), true);
  assert.ok(assistantLimit("included") < assistantLimit("plus"));
  assert.ok(assistantLimit("plus") < assistantLimit("max"));
});

test("models only use engines the Groq account allows", () => {
  const allowed = new Set(["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b", "qwen/qwen3.6-27b"]);
  for (const m of LOGIC_MODELS) for (const e of m.engines) assert.ok(allowed.has(e), `${m.id} uses ${e}`);
});

const OLD_DARK_BLUES = /#(16134A|3A2BDF|1E40AF|0B2545|3B82F6|1E1B72|2E2B5C|5A4DF0)\b/i;

test("every email: Dual-Template A/B palette, typography, website footer product strip and zero forbidden branding", async () => {
  const keys = Object.keys(EMAIL_TEMPLATE_REGISTRY);
  assert.ok(keys.length >= 40, `expected the full registry, got ${keys.length}`);
  for (const key of keys) {
    const html = await render(EMAIL_TEMPLATE_REGISTRY[key].getElement());
    assert.ok(!OLD_DARK_BLUES.test(html), `${key} still uses an old dark-blue colour`);
    assert.ok(/Playfair Display|Oswald|Great Vibes|Inter/.test(html), `${key} is missing Dual-Template typography`);
    assert.ok(!/#E26045/i.test(html), `${key} still contains removed orange #E26045 outline/fill`);
    assert.ok(/#0A0A0C|#FFFFFF|#F5D5D9|#3B251B/i.test(html), `${key} is missing Template A white/black or Template B blush/espresso palette`);
    assert.ok(html.includes("LOGIC INTELLIGENCE TECHNOLOGIES"), `${key} is missing the capitals company name`);
    assert.ok(html.includes("From the Logic Intelligence Technologies family"), `${key} is missing the product strip`);
    for (const p of ["Logic Voice", "Groundline", "Campus Drivers", "Health Care"]) assert.ok(html.includes(p), `${key} is missing ${p}`);
    assert.ok(/All rights reserved/.test(html), `${key} is missing the footer`);
    assert.ok(!/Private Limited|Pvt\.? Ltd|VoiceShield/i.test(html), `${key} contains forbidden brand text`);
  }
});

import { scrub } from "../../src/lib/logic/scrub";
import { apiKeyLimit, generateApiKey, hashApiKey, looksLikeApiKey } from "../../src/lib/logic/api-keys";

test("Logic API keys: format, hashing and plan limits", () => {
  const k = generateApiKey();
  assert.match(k.key, /^lsi_live_[a-f0-9]{64}$/);
  assert.ok(looksLikeApiKey(k.key), k.key);
  assert.equal(k.hash, hashApiKey(k.key));
  assert.notEqual(k.hash, k.key);
  assert.equal(k.last4, k.key.slice(-4));
  assert.equal(looksLikeApiKey("lit_sk_short"), false);
  assert.equal(looksLikeApiKey(`lsi_live_${"a".repeat(64)}`), true);
  assert.equal(looksLikeApiKey(`lsi_test_${"a".repeat(64)}`), false);
  assert.equal(looksLikeApiKey(`lit_sk_${"a".repeat(40)}`), false, "legacy lit_sk_ keys are no longer accepted");
  assert.equal(apiKeyLimit("included"), 2);
  assert.equal(apiKeyLimit("plus"), 2);
  assert.equal(apiKeyLimit("pro"), 10);
  assert.ok(apiKeyLimit("max") >= 25);
});

test("training export masks personal details", () => {
  const out = scrub(`Mail me at someone@example.com or call +91 98765 43210, legacy key lit_sk_abcdefghijklmnopqrstuvwxyz0123456789ABCD, new key lsi_live_${"a".repeat(64)}, PAN ABCDE1234F`);
  assert.ok(!out.includes("someone@example.com"));
  assert.ok(!out.includes("98765"));
  assert.ok(!out.includes("lit_sk_abc"));
  assert.ok(!out.includes("lsi_live_"));
  assert.ok(!out.includes("ABCDE1234F"));
});

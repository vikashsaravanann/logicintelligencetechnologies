import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { render, toPlainText } from "@react-email/components";
import { EMAIL_TEMPLATE_REGISTRY, renderTemplatePreview } from "../../src/lib/email/template-registry";
import { applyLook, TOKEN } from "../../emails/components/email-looks";
import { oneLineName } from "../../src/lib/brand-name";

const root = process.cwd();

test("every root email is represented in the redesigned preview registry", () => {
  const registrySource = readFileSync(path.join(root, "src/lib/email/template-registry.tsx"), "utf8") + readFileSync(path.join(root, "emails/operational-notice-previews.tsx"), "utf8");
  const templates = readdirSync(path.join(root, "emails")).filter(name => name.endsWith("-email.tsx"));
  assert.ok(templates.length >= 39, `Expected at least 39 email templates, found ${templates.length}`);
  for (const template of templates) {
    assert.ok(registrySource.includes(template.replace(/\.tsx$/, "")), `${template}: missing preview import`);
    const source = readFileSync(path.join(root, "emails", template), "utf8");
    assert.match(source, /<EmailLayout[\s\S]*?design=(?:"[a-z]+"|\{design\})/, `${template}: missing shared design`);
  }
});

/** What every finished email must hold: real colours, no text that hangs on a picture, no outline, nothing too small. */
function assertFinished(html: string, key: string) {
  assert.match(html, /data-look="(two|three|four)"/, `${key}: no design`);
  for (const [name, value] of Object.entries(TOKEN)) if (name !== "buttonRadius") assert.ok(!html.replace(/<style[\s\S]*?<\/style>/g, "").includes(value), `${key}: the placeholder ${name} was not replaced`);
  for (const [, style] of html.matchAll(/style="([^"]*)"/g)) {
    if (/background-image/.test(style)) assert.match(style, /background-color:#/, `${key}: a picture without a colour behind it`);
    assert.doesNotMatch(style, /(?:^|;)border:\s*[1-9]/, `${key}: a box has an outline`);
    const size = style.match(/font-size:\s*([\d.]+)px/)?.[1];
    if (size && Number(size) > 1) assert.ok(Number(size) >= 12, `${key}: text of ${size}px is too small`);
  }
}

test("every registered email has the design of LIT Template Two, Three or Four", async () => {
  // 75 since all news about a project use one design, the operational notice (28 December 2026).
  assert.ok(Object.keys(EMAIL_TEMPLATE_REGISTRY).length >= 75);
  const looks = new Set<string>();
  for (const key of Object.keys(EMAIL_TEMPLATE_REGISTRY)) {
    const { html } = await renderTemplatePreview(key);
    assertFinished(html, key);
    looks.add(/data-look="(\w+)"/.exec(html)![1]);
    assert.match(html, /class="lit-wordmark[^"]*"[^>]*white-space:nowrap[^>]*>(Logic&nbsp;Intelligence&nbsp;Technologies|Logic Super Intelligence)</i, `${key}: missing name`);
    assert.match(html, /\/email-assets\/logos\/(lit-company-round|logic-si-logo)\.png/, `${key}: missing header logo`);
    assert.match(html, /UDYAM-TN-03-0345274/, `${key}: missing registration`);
    for (const page of ["contact", "book-consultation", "pricing", "privacy", "terms", "refund-policy", "security"]) assert.ok(html.includes(`href="https://www.logicintelligencetechnologies.in/${page}"`), `${key}: missing footer link ${page}`);
    assert.doesNotMatch(html, /<svg\b/i, `${key}: raw SVG tags must not be emitted in email HTML`);
    assert.doesNotMatch(html, /Headspace|lorem ipsum|undefined|\[object Object\]|vladaremizova|zinzindesign|zinamia|VoiceShield|Private Limited|GST invoice|engineering leadership/i, key);
    assert.ok(Buffer.byteLength(html) < 90_000, `${key}: email clipping risk (${Buffer.byteLength(html)} bytes)`);
    assert.ok(toPlainText(html).length > 120, `${key}: missing plain-text content`);
    for (const match of html.matchAll(/(?:src|background)="https:\/\/www\.logicintelligencetechnologies\.in([^"?]+)(?:\?[^"<]*)?"/g)) {
      assert.ok(existsSync(path.join(root, "public", match[1])), `${key}: missing local image ${match[1]}`);
    }
  }
  assert.deepEqual([...looks].sort(), ["four", "three", "two"]);
  assert.equal(applyLook("<p>no design</p>"), "<p>no design</p>");
});

test("the four sign-in emails have the same design and keep the placeholders of the provider", () => {
  for (const name of ["confirmation", "recovery", "invite", "magic_link"]) {
    const html = readFileSync(path.join(root, `supabase/templates/${name}.html`), "utf8");
    assertFinished(html, name);
    assert.match(html, /Logic Super Intelligence/, name);
    assert.match(html, /\/email-assets\/logos\/logic-si-logo\.png/, name);
    assert.equal(html, oneLineName(html), `${name}: the company name can break; run npm run emails:auth`);
    assert.match(html, /UDYAM-TN-03-0345274/, name);
    assert.match(html, /href="\{\{ \.ConfirmationURL \}\}"/, name);
    assert.doesNotMatch(html, /<svg\b|sentinel|example\.com|Headspace|javascript:|vladaremizova|zinzindesign|zinamia|Private Limited/i, name);
    assert.ok((html.match(/\{\{\s*\.ConfirmationURL\s*\}\}/g) ?? []).length >= 2, name);
    assert.ok(Buffer.byteLength(html) < 90_000, name);
  }
});

test("queued operational notices retain plain text and escape dynamic HTML", async () => {
  const { renderOperationalNoticeEmail } = await import("../../src/lib/email/render-operational-notice");
  const text = 'First line\n<script>alert("test")</script>\nReference: DEMO-1';
  const result = await renderOperationalNoticeEmail({ title: 'Review <img src=x>', text, design: "maintenance" });
  assert.equal(result.text, text);
  assert.doesNotMatch(result.html, /<script>|<img src=x>/);
  assert.match(result.html, /&lt;script&gt;/);
  assert.match(result.html, /Reference: DEMO-1/);
  const { default: OperationalNoticeEmail } = await import("../../emails/operational-notice-email");
  const React = await import("react");
  for (const actionUrl of ["javascript:alert(1)", "https://unrelated.example/sign-in", "//unrelated.example", "https://www.logicintelligencetechnologies.in/\\evil"]) {
    const html = await render(React.createElement(OperationalNoticeEmail, { title: "Notice", text: "Details", actionUrl, actionLabel: "Unsafe action" }));
    assert.doesNotMatch(html, /Unsafe action/);
  }
});


test("shared email modules remain importable by React server pages", () => {
  const result = spawnSync(process.execPath, [
    "--conditions=react-server", "--import", "tsx", "--input-type=module", "-e",
    "await import('./emails/components/email-layout.tsx');",
  ], { cwd: root, encoding: "utf8", timeout: 30_000 });
  assert.equal(result.status, 0, result.stderr || String(result.error ?? "Server import failed"));
});

test("the company name stays on one line in every email that leaves the house", async () => {
  // Only the visible text changes: links, picture texts and styles keep their normal spaces.
  assert.equal(oneLineName('<a href="/?q=Logic Intelligence Technologies" title="Logic Intelligence Technologies">Logic Intelligence Technologies, LOGIC INTELLIGENCE TECHNOLOGIES</a>'), '<a href="/?q=Logic Intelligence Technologies" title="Logic Intelligence Technologies">Logic&nbsp;Intelligence&nbsp;Technologies, LOGIC&nbsp;INTELLIGENCE&nbsp;TECHNOLOGIES</a>');
  const title = "<title>Logic Intelligence Technologies</title><style>/* Logic Intelligence Technologies */</style>";
  assert.equal(oneLineName(title), title);
  assert.equal(oneLineName(oneLineName("Logic Intelligence Technologies")), "Logic&nbsp;Intelligence&nbsp;Technologies");
  // Every way out uses it: the send function (also for the letters to leads), the notices, and the preview in Admin.
  for (const file of ["send-email.ts", "render-operational-notice.tsx", "template-registry.tsx"]) {
    const source = readFileSync(path.join(root, "src/lib/email", file), "utf8");
    assert.equal((source.match(/await render\(/g) ?? []).length - (source.match(/plainText: true/g) ?? []).length, (source.match(/finishEmail\([^\n]*await render\(/g) ?? []).length, file);
  }
});

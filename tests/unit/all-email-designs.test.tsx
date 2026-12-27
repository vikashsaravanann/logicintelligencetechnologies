import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { render, toPlainText } from "@react-email/components";
import { EMAIL_TEMPLATE_REGISTRY } from "../../src/lib/email/template-registry";
import { oneLineName } from "../../src/lib/brand-name";

const root = process.cwd();

test("every root email is represented in the redesigned preview registry", () => {
  const registrySource = readFileSync(path.join(root, "src/lib/email/template-registry.tsx"), "utf8") + readFileSync(path.join(root, "emails/operational-notice-previews.tsx"), "utf8");
  const templates = readdirSync(path.join(root, "emails")).filter(name => name.endsWith("-email.tsx"));
  assert.ok(templates.length >= 43, `Expected at least 43 email templates, found ${templates.length}`);
  for (const template of templates) {
    assert.ok(registrySource.includes(template.replace(/\.tsx$/, "")), `${template}: missing preview import`);
    const source = readFileSync(path.join(root, "emails", template), "utf8");
    assert.match(source, /<EmailLayout[\s\S]*?design=(?:"[a-z]+"|\{design\})/, `${template}: missing shared design`);
  }
});

/** Relative brightness of a colour, as in the WCAG rules for contrast. */
function brightness(hex: string): number {
  const full = hex.length === 4 ? hex.replace(/^#(.)(.)(.)$/, "#$1$1$2$2$3$3") : hex;
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(full.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function assertReadable(html: string, key: string) {
  assert.doesNotMatch(html, /background-image|linear-gradient|background:\s*url|background="/i, `${key}: text must never stand on a picture`);
  for (const [, style] of html.matchAll(/style="([^"]*)"/g)) {
    const color = style.match(/(?:^|;)\s*color:\s*(#[0-9a-f]{3,6})/i)?.[1];
    // Light text is allowed in one place only: the dark button of the website's footer.
    if (color && brightness(color) > 0.35) assert.match(style, /color:#FFFFFF[^"]*white-space:nowrap/i, `${key}: light text (${color})`);
    const size = style.match(/font-size:\s*([\d.]+)px/)?.[1];
    if (size && Number(size) > 1) assert.ok(Number(size) >= 12, `${key}: text of ${size}px is too small`);
  }
}

test("every registered email has the one design: readable text, the company's header and the website's footer", async () => {
  // 79 since the old outreach mail and the weekly mass mail were removed (27 December 2026).
  assert.ok(Object.keys(EMAIL_TEMPLATE_REGISTRY).length >= 79);
  for (const [key, definition] of Object.entries(EMAIL_TEMPLATE_REGISTRY)) {
    const html = await render(definition.getElement());
    assertReadable(html, key);
    assert.match(html, /LOGIC (INTELLIGENCE TECHNOLOGIES|SUPER INTELLIGENCE)/, key);
    assert.match(html, /\/email-assets\/logos\/(lit-company-round|logic-si-logo)\.png/, `${key}: missing header logo`);
    assert.match(html, /\/email-assets\/logos\/lit-company-round\.png/, `${key}: missing footer logo`);
    assert.match(html, /UDYAM-TN-03-0345274/, `${key}: missing registration`);
    for (const page of ["contact", "book-consultation", "pricing", "privacy", "terms", "refund-policy", "security"]) assert.ok(html.includes(`href="https://www.logicintelligencetechnologies.in/${page}"`), `${key}: missing footer link ${page}`);
    assert.doesNotMatch(html, /<svg\b/i, `${key}: raw SVG tags must not be emitted in email HTML`);
    assert.doesNotMatch(html, /Headspace|lorem ipsum|undefined|\[object Object\]|vladaremizova|zinzindesign|zinamia|VoiceShield|Private Limited|GST invoice|engineering leadership/i, key);
    assert.ok(Buffer.byteLength(html) < 90_000, `${key}: email clipping risk (${Buffer.byteLength(html)} bytes)`);
    assert.ok(toPlainText(html).length > 120, `${key}: missing plain-text content`);
    for (const match of html.matchAll(/src="https:\/\/www\.logicintelligencetechnologies\.in([^"?]+)(?:\?[^"<]*)?"/g)) {
      assert.ok(existsSync(path.join(root, "public", match[1])), `${key}: missing local image ${match[1]}`);
    }
  }
});

test("the four sign-in emails have the same design and keep the placeholders of the provider", () => {
  for (const name of ["confirmation", "recovery", "invite", "magic_link"]) {
    const html = readFileSync(path.join(root, `supabase/templates/${name}.html`), "utf8");
    assertReadable(html, name);
    assert.match(html, /LOGIC SUPER INTELLIGENCE/, name);
    assert.match(html, /\/email-assets\/logos\/logic-si-logo\.png/, name);
    assert.match(html, /\/email-assets\/logos\/lit-company-round\.png/, name);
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
    assert.equal((source.match(/await render\(/g) ?? []).length - (source.match(/plainText: true/g) ?? []).length, (source.match(/oneLineName\([^\n]*await render\(/g) ?? []).length, file);
  }
});

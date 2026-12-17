import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { render, toPlainText } from "@react-email/components";
import { EMAIL_TEMPLATE_REGISTRY } from "../../src/lib/email/template-registry";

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

test("every registered email renders Dual-Template A/B design with replicated website footer and existing business content", async () => {
  let templateACount = 0;
  let templateBCount = 0;
  for (const [key, definition] of Object.entries(EMAIL_TEMPLATE_REGISTRY)) {
    const html = await render(definition.getElement());
    if (html.includes("lit-a-canvas")) templateACount += 1;
    if (html.includes("lit-b-canvas")) templateBCount += 1;
    assert.match(html, /LOGIC INTELLIGENCE TECHNOLOGIES/, key);
    assert.match(html, /white-space:nowrap/, key);
    if (!key.startsWith("reference-")) {
      assert.match(html, /\/email-assets\/logos\/(lit-logo|logic-si-logo)\.png/, `${key}: missing dynamic LIT/Logic SI header logo`);
      assert.match(html, /\/email-assets\/logos\/lit-circle-footer\.png/, `${key}: missing website footer circular LIT mark`);
      assert.match(html, /UDYAM-TN-03-0345274/, `${key}: missing unified MSME UDYAM governance footer`);
      assert.match(html, /https:\/\/www\.logicintelligencetechnologies\.in\/privacy/, `${key}: missing replicated website footer privacy link`);
      assert.match(html, /https:\/\/www\.logicintelligencetechnologies\.in\/book-consultation/, `${key}: missing replicated website footer consultation CTA`);
    }
    assert.doesNotMatch(html, /<svg\b/i, `${key}: raw SVG tags must not be emitted in email HTML`);
    assert.doesNotMatch(html, /Headspace|lorem ipsum|undefined|\[object Object\]|vladaremizova|zinzindesign|zinamia|VoiceShield|Private Limited/i, key);
    assert.ok(Buffer.byteLength(html) < 90_000, `${key}: email clipping risk (${Buffer.byteLength(html)} bytes)`);
    assert.ok(toPlainText(html).length > 120, `${key}: missing plain-text content`);
    for (const match of html.matchAll(/src="https:\/\/www\.logicintelligencetechnologies\.in([^"?]+)(?:\?[^"<]*)?"/g)) {
      assert.ok(existsSync(path.join(root, "public", match[1])), `${key}: missing local image ${match[1]}`);
    }
  }
  assert.ok(templateACount >= 20, `Expected >= 20 Template A emails, got ${templateACount}`);
  assert.ok(templateBCount >= 20, `Expected >= 20 Template B emails, got ${templateBCount}`);
});

test("all four native authentication templates use Dual-Template design and preserve provider placeholders", () => {
  for (const name of ["confirmation", "recovery", "invite", "magic_link"]) {
    const html = readFileSync(path.join(root, `supabase/templates/${name}.html`), "utf8");
    assert.match(html, /LOGIC INTELLIGENCE TECHNOLOGIES/, name);
    assert.match(html, /\/email-assets\/logos\/logic-si-logo\.png/, name);
    assert.match(html, /\/email-assets\/logos\/lit-circle-footer\.png/, name);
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
    "await import('./emails/components/email-layout.tsx'); await import('./emails/reference-design/components.tsx');",
  ], { cwd: root, encoding: "utf8", timeout: 30_000 });
  assert.equal(result.status, 0, result.stderr || String(result.error ?? "Server import failed"));
});

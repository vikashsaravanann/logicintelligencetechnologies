import * as React from "react";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "@react-email/components";
import { EmailLayout } from "../emails/components/email-layout";
import { EmailBody, EmailCard, EmailContent, EmailMuted, EmailNotice } from "../emails/components/email-content";
import { EmailButton } from "../emails/components/email-button";
import { EMAIL } from "../emails/components/email-styles";
import { COMPANY } from "../src/config/company";
import { finishEmail } from "../src/lib/email/finish-email";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATE_DIRECTORY = path.join(ROOT, "supabase", "templates");
const CONFIRMATION_URL = "{{ .ConfirmationURL }}";
const TOKEN_PLACEHOLDER = "{{ .Token }}";
// Sentinel HTTPS URL replaced cleanly after @react-email render. Never persisted.
const SENTINEL_URL = "https://auth-template.invalid/supabase-confirmation-url";

type AuthTemplate = {
  filename: "confirmation.html" | "recovery.html" | "invite.html" | "magic_link.html";
  title: string;
  preview: string;
  eyebrow: string;
  introduction: string;
  instruction: string;
  includeToken?: boolean;
  buttonLabel: string;
  notice: string;
};

const TEMPLATES: readonly AuthTemplate[] = [
  {
    filename: "confirmation.html",
    title: "Please confirm your email address",
    preview: "Confirm your email address to open your Logic Super Intelligence account.",
    eyebrow: "Welcome",
    introduction: "Welcome to Logic Super Intelligence. Please confirm your email address to open your account.",
    instruction: "The link and the code work once. Please do not share them.",
    includeToken: true,
    buttonLabel: "Confirm Email Address",
    notice: "If you did not create an account, you can ignore this email.",
  },
  {
    filename: "recovery.html",
    title: "Choose a new password",
    preview: "Choose a new password for your Logic Super Intelligence account.",
    eyebrow: "Security",
    introduction: "Someone asked for a new password for your account. If this was you, choose it with the button below.",
    instruction: "The link works once. Please do not share it.",
    buttonLabel: "Choose New Password",
    notice: "If you did not ask for this, you can ignore this email. Your password stays the same.",
  },
  {
    filename: "invite.html",
    title: "Your invitation to Logic Super Intelligence",
    preview: "You are invited to Logic Super Intelligence.",
    eyebrow: "Invitation",
    introduction: `${COMPANY.legalName} invites you to Logic Super Intelligence. Accept the invitation to set up your account.`,
    instruction: "The link works once and is only for you. Please do not forward this email.",
    buttonLabel: "Accept Invitation",
    notice: "If you did not expect this invitation, you can ignore this email.",
  },
  {
    filename: "magic_link.html",
    title: "Your sign-in link",
    preview: "Sign in to your Logic Super Intelligence account without a password.",
    eyebrow: "Sign-In",
    introduction: "Use the button below to sign in to your account without a password.",
    instruction: "The link works once and opens your account. Please do not share it.",
    buttonLabel: "Sign In",
    notice: "If you did not ask for this link, you can ignore this email.",
  },
];

function AuthEmail({ template }: { template: AuthTemplate }) {
  return (
    <EmailLayout brandLogo="logic-si" design="security" preview={template.preview} eyebrow={template.eyebrow} title={template.title}>
      <EmailContent>
        <EmailBody>{template.introduction}</EmailBody>
        <EmailButton href={SENTINEL_URL} showFallbackUrl>{template.buttonLabel}</EmailButton>
        {template.includeToken ? (
          <EmailCard title="Or enter this code">
            <div style={{ fontFamily: EMAIL.mono, fontSize: "28px", lineHeight: "36px", fontWeight: 700, letterSpacing: "6px", textAlign: "center" }}>{TOKEN_PLACEHOLDER}</div>
          </EmailCard>
        ) : null}
        <EmailNotice title="For your security">{template.instruction}</EmailNotice>
        <EmailMuted center>{template.notice}</EmailMuted>
      </EmailContent>
    </EmailLayout>
  );
}

function placeholderCounts(html: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const placeholder of html.match(/{{[\s\S]*?}}/g) ?? []) {
    counts.set(placeholder, (counts.get(placeholder) ?? 0) + 1);
  }
  return counts;
}

function verifyHtml(html: string, template: AuthTemplate, original: string): void {
  const before = placeholderCounts(original);
  const after = placeholderCounts(html);
  for (const placeholder of before.keys()) {
    assert.ok(after.has(placeholder), `${template.filename}: missing original placeholder ${placeholder}`);
  }
  assert.equal(after.get(CONFIRMATION_URL), 3, `${template.filename}: expected 3 uses of ${CONFIRMATION_URL}`);
  if (template.includeToken) {
    assert.equal(after.get(TOKEN_PLACEHOLDER), 1, `${template.filename}: expected ${TOKEN_PLACEHOLDER}`);
  }
  assert.equal(html.split(`href="${CONFIRMATION_URL}"`).length - 1, 2, `${template.filename}: expected the button and the written link`);
  assert.ok(!html.includes("auth-template.invalid"), `${template.filename}: sentinel URL leaked`);
  assert.match(html, /<!DOCTYPE html/i);
  assert.match(html, /<html[^>]*lang="en"/);
  assert.match(html, /Logic Super Intelligence/);
  assert.match(html, /UDYAM-TN-03-0345274/);
  assert.ok(!html.includes("Manage preferences or unsubscribe"), "Auth emails must not include a marketing unsubscribe footer");
  assert.doesNotMatch(html, /<svg\b|<script\b|data:|cid:|vladaremizova|zinzindesign|zinamia|Private Limited/i);
  assert.ok(Buffer.byteLength(html) < 90_000, `${template.filename}: exceeds 90KB (${Buffer.byteLength(html)} bytes)`);

  for (const match of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    const value = match[1];
    if (value === CONFIRMATION_URL || /^(mailto|tel):/.test(value)) continue;
    assert.equal(new URL(value).protocol, "https:", `${template.filename}: non-HTTPS URL ${value}`);
    if (match[0].startsWith('src="https://www.logicintelligencetechnologies.in/')) {
      const rel = value.replace("https://www.logicintelligencetechnologies.in", "").split("?")[0];
      assert.ok(existsSync(path.join(ROOT, "public", rel)), `${template.filename}: missing local public asset ${rel}`);
    }
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.length === 1 && (args[0] === "--help" || args[0] === "-h")) {
    console.log("Usage: npx tsx scripts/render-auth-email-templates.tsx [--check]");
    return;
  }
  assert.ok(args.length === 0 || (args.length === 1 && args[0] === "--check"), "Only --check is supported");
  const checkOnly = args[0] === "--check";

  const rendered = await Promise.all(
    TEMPLATES.map(async (template) => {
      const outputPath = path.join(TEMPLATE_DIRECTORY, template.filename);
      const original = await readFile(outputPath, "utf8");
      const renderedHtml = await render(<AuthEmail template={template} />);
      assert.equal(renderedHtml.split(SENTINEL_URL).length - 1, 3, `${template.filename}: sentinel count mismatch`);
      const html = `${finishEmail(renderedHtml.split(SENTINEL_URL).join(CONFIRMATION_URL).trim())}\n`;
      verifyHtml(html, template, original);
      if (checkOnly) assert.equal(original, html, `${template.filename}: stale generated HTML; run npm run emails:auth`);
      return { template, original, html, outputPath };
    })
  );

  for (const { template, original, html, outputPath } of rendered) {
    if (!checkOnly) await writeFile(outputPath, html, "utf8");
    const before = placeholderCounts(original).get(CONFIRMATION_URL);
    const after = placeholderCounts(html).get(CONFIRMATION_URL);
    console.log(
      `${checkOnly ? "Checked" : "Wrote"} supabase/templates/${template.filename}: ${CONFIRMATION_URL} ${before} -> ${after}; ${Buffer.byteLength(html)} bytes`
    );
  }
  console.log("Verified 4 Supabase auth templates cleanly.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

import * as React from "react";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { render, Section, Text } from "@react-email/components";
import { EmailLayout } from "../emails/components/email-layout";
import { EmailContent, EmailTitle, EmailBody, EmailNotice } from "../emails/components/email-content";
import type { EmailBrandLogo, EmailTemplateKind } from "../src/lib/email/components/WebsiteEmailFooter";
import { COMPANY } from "../src/config/company";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATE_DIRECTORY = path.join(ROOT, "supabase", "templates");
const CONFIRMATION_URL = "{{ .ConfirmationURL }}";
const TOKEN_PLACEHOLDER = "{{ .Token }}";
// Sentinel HTTPS URL replaced cleanly after @react-email render. Never persisted.
const SENTINEL_URL = "https://auth-template.invalid/supabase-confirmation-url";

type AuthTemplate = {
  filename: "confirmation.html" | "recovery.html" | "invite.html" | "magic_link.html";
  template: EmailTemplateKind;
  brandLogo: EmailBrandLogo;
  title: string;
  scriptLine?: string;
  preview: string;
  eyebrow: string;
  introduction: string;
  instruction: string;
  includeToken?: boolean;
  buttonLabel: string;
  fallbackLabel: string;
  notice: string;
};

const TEMPLATES: readonly AuthTemplate[] = [
  {
    filename: "confirmation.html",
    template: "B",
    brandLogo: "logic-si",
    title: "VERIFY YOUR EMAIL",
    scriptLine: "welcome to Logic SI",
    preview: "Confirm your email address to activate your Logic Super Intelligence account.",
    eyebrow: "Logic Super Intelligence · Account Verification",
    introduction: `Welcome to ${COMPANY.legalName}. Confirm your email address to activate your Logic Super Intelligence workspace access.`,
    instruction: "This single-use verification link or 6-digit confirmation code protects your account.",
    includeToken: true,
    buttonLabel: "VERIFY MY EMAIL",
    fallbackLabel: "If the button above does not work, copy and paste this verification link into your browser:",
    notice: "If you did not create an account, you can safely ignore this email.",
  },
  {
    filename: "recovery.html",
    template: "B",
    brandLogo: "logic-si",
    title: "RESET PASSWORD",
    scriptLine: "account recovery",
    preview: "Follow this link to choose a new password for your Logic Super Intelligence account.",
    eyebrow: "Logic Super Intelligence · Security Recovery",
    introduction: `We received a request to reset the password for your ${COMPANY.legalName} workspace account.`,
    instruction: "Use the secure link below to set a new password. Keep this link private and never share it.",
    buttonLabel: "RESET MY PASSWORD",
    fallbackLabel: "If the button above does not work, copy and paste this recovery link into your browser:",
    notice: "If you did not request a password reset, you can safely ignore this email.",
  },
  {
    filename: "invite.html",
    template: "A",
    brandLogo: "logic-si",
    title: "You’re invited to join Logic SI.",
    preview: "Your personal invitation to the Logic Super Intelligence workspace.",
    eyebrow: "Logic Super Intelligence · Workspace Invitation",
    introduction: `You have been invited to join the Logic Super Intelligence workspace by ${COMPANY.legalName}.`,
    instruction: "Accept your invitation below to complete your account setup and open your workspace.",
    buttonLabel: "ACCEPT MY INVITATION",
    fallbackLabel: "If the button above does not work, copy and paste this invitation link into your browser:",
    notice: "If you were not expecting this invitation, check with your team before continuing.",
  },
  {
    filename: "magic_link.html",
    template: "B",
    brandLogo: "logic-si",
    title: "SIGN IN LINK",
    scriptLine: "passwordless access",
    preview: "Sign in to your Logic Super Intelligence account without a password.",
    eyebrow: "Logic Super Intelligence · One-Click Sign-In",
    introduction: `Use this secure link to sign in to your ${COMPANY.legalName} account without entering a password.`,
    instruction: "Keep this link private — it grants one-time access to your session.",
    buttonLabel: "SIGN IN TO LOGIC SI",
    fallbackLabel: "If the button above does not work, copy and paste this sign-in link into your browser:",
    notice: "If you did not request this sign-in link, you can safely ignore this email.",
  },
];

function AuthCtaBlock({ template }: { template: AuthTemplate }) {
  const isB = template.template === "B";
  const btnBg = isB ? "#3B251B" : "#0A0A0C";
  const ink = isB ? "#3B251B" : "#1A1A1A";
  const muted = isB ? "#6B4E42" : "#555555";
  const vml = `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${SENTINEL_URL}" style="height:44px;v-text-anchor:middle;width:240px;" arcsize="50%" strokecolor="${btnBg}" fillcolor="${btnBg}"><w:anchorlock/><center style="color:#ffffff;font-family:Arial,sans-serif;font-size:12px;font-weight:bold;letter-spacing:1px;">${template.buttonLabel}</center></v:roundrect><![endif]-->`;

  return (
    <Section style={{ margin: "18px 0 18px 0", textAlign: "center" }}>
      <div dangerouslySetInnerHTML={{ __html: vml }} />
      {/*[if !mso]><!-->*/}
      <a
        href={SENTINEL_URL}
        style={{
          display: "inline-block",
          backgroundColor: btnBg,
          color: "#FFFFFF",
          fontSize: "11px",
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          padding: "13px 28px",
          borderRadius: "999px",
          textDecoration: "none",
          maxWidth: "100%",
        }}
      >
        {template.buttonLabel}
      </a>
      {/*<![endif]*/}
      <Text style={{ margin: "14px auto 4px auto", maxWidth: "420px", fontSize: "11.5px", lineHeight: "17px", color: muted, textAlign: "center" }}>
        {template.fallbackLabel}
      </Text>
      <Text style={{ margin: "0 auto", maxWidth: "420px", fontSize: "11.5px", lineHeight: "17px", textAlign: "center" }}>
        <a href={SENTINEL_URL} style={{ color: ink, wordBreak: "break-all", textDecoration: "underline" }}>
          {SENTINEL_URL}
        </a>
      </Text>
    </Section>
  );
}

function AuthEmail({ template }: { template: AuthTemplate }) {
  return (
    <EmailLayout
      template={template.template}
      brandLogo={template.brandLogo}
      design="security"
      preview={template.preview}
      eyebrow={template.eyebrow}
      heroTitle={template.title}
      heroCaption={template.template === "A" ? template.introduction : undefined}
      heroHeadline={template.title}
      heroScriptLine={template.scriptLine}
      heroCtaLabel="OPEN LOGIC SI"
      heroCtaHref={`${COMPANY.websiteUrl}/logic`}
      sectionScriptHeading={template.template === "B" ? "Account Security" : undefined}
      showThreeTileStrip={false}
      espressoRows={
        template.template === "B"
          ? [
              { num: "(01)", text: "SINGLE-USE ENCRYPTED AUTH LINK", href: `${COMPANY.websiteUrl}/security` },
              { num: "(02)", text: "LOGIC SUPER INTELLIGENCE WORKSPACE", href: `${COMPANY.websiteUrl}/logic` },
              { num: "(03)", text: "NEED HELP? CONTACT SECURITY SUPPORT", href: `${COMPANY.websiteUrl}/support` },
            ]
          : undefined
      }
    >
      <EmailContent>
        {template.template === "B" ? <EmailTitle>{template.title}</EmailTitle> : null}
        <EmailBody>{template.introduction}</EmailBody>
        <EmailNotice title="Security Notice">{template.instruction}</EmailNotice>

        {template.includeToken ? (
          <Section
            style={{
              margin: "16px 0",
              padding: "16px",
              backgroundColor: "#F2CBD1",
              borderRadius: "10px",
              border: "1px solid #D8C7C9",
              textAlign: "center",
            }}
          >
            <Text style={{ margin: "0 0 6px 0", fontSize: "11px", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "#3B251B" }}>
              Or enter this verification code
            </Text>
            <Text
              style={{
                margin: 0,
                fontFamily: "'Courier New', ui-monospace, monospace",
                fontSize: "28px",
                lineHeight: "36px",
                fontWeight: 700,
                letterSpacing: "6px",
                color: "#3B251B",
              }}
            >
              {TOKEN_PLACEHOLDER}
            </Text>
          </Section>
        ) : null}

        <AuthCtaBlock template={template} />

        <Text style={{ margin: "12px 0 0 0", fontSize: "12px", lineHeight: "18px", color: "#6B4E42", textAlign: "center" }}>
          {template.notice}
        </Text>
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
  for (const [placeholder, count] of before) {
    assert.ok((after.get(placeholder) ?? 0) >= count, `${template.filename}: missing original placeholder ${placeholder}`);
  }
  assert.equal(after.get(CONFIRMATION_URL), 4, `${template.filename}: expected 4 uses of ${CONFIRMATION_URL}`);
  if (template.includeToken) {
    assert.equal(after.get(TOKEN_PLACEHOLDER), 1, `${template.filename}: expected ${TOKEN_PLACEHOLDER}`);
  }
  assert.equal(html.split(`href="${CONFIRMATION_URL}"`).length - 1, 3, `${template.filename}: expected VML + CTA + fallback href`);
  assert.ok(!html.includes("auth-template.invalid"), `${template.filename}: sentinel URL leaked`);
  assert.match(html, /<!DOCTYPE html/i);
  assert.match(html, /<html[^>]*lang="en"/);
  assert.match(html, /LOGIC INTELLIGENCE TECHNOLOGIES/);
  assert.match(html, /UDYAM-TN-03-0345274/);
  assert.match(html, /<v:roundrect\b/);
  assert.ok(!html.includes("Manage preferences or unsubscribe"), "Auth emails must not include a marketing unsubscribe footer");
  assert.doesNotMatch(html, /<svg\b|<script\b|data:|cid:|vladaremizova|zinzindesign|zinamia|Private Limited/i);
  assert.ok(Buffer.byteLength(html) < 90_000, `${template.filename}: exceeds 90KB (${Buffer.byteLength(html)} bytes)`);

  for (const match of html.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    const value = match[1];
    if (value === CONFIRMATION_URL || value.startsWith("mailto:")) continue;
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
      assert.equal(renderedHtml.split(SENTINEL_URL).length - 1, 4, `${template.filename}: sentinel count mismatch`);
      const html = `${renderedHtml.split(SENTINEL_URL).join(CONFIRMATION_URL).trim()}\n`;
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
      `${checkOnly ? "Checked" : "Wrote"} supabase/templates/${template.filename} [Template ${template.template} · ${template.brandLogo}]: ${CONFIRMATION_URL} ${before} -> ${after}; ${Buffer.byteLength(html)} bytes`
    );
  }
  console.log("Verified 4 Supabase auth templates cleanly.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

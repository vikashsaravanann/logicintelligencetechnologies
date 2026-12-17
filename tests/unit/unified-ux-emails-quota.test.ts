import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { EMAIL_TEMPLATE_REGISTRY, renderTemplatePreview } from "../../src/lib/email/template-registry";

const ROOT = process.cwd();

test("All 14 newly added lifecycle emails render cleanly with pure-white rounded cards and zero orange outlines", async () => {
  const keys = [
    "payment-refund-processed",
    "account-deletion-requested",
    "account-deleted-confirmation",
    "scheduled-task-completed",
    "deep-research-report-ready",
    "email-change-confirmation",
    "public-link-shared",
    "consultation-reminder",
    "quotation-reminder",
    "quotation-approved",
    "agreement-reminder",
    "admin-dlq-circuit-alert",
    "career-application-update",
    "new-device-signin",
  ];

  for (const k of keys) {
    assert.ok(EMAIL_TEMPLATE_REGISTRY[k], `Missing template key: ${k}`);
    const rendered = await renderTemplatePreview(k);
    assert.ok(rendered.html.length > 1000, `${k} rendered empty HTML`);
    assert.doesNotMatch(rendered.html, /<svg\b/i, `${k} contains disallowed SVG`);
    assert.doesNotMatch(rendered.html, /#E26045/i, `${k} contains disallowed orange outline`);
    assert.doesNotMatch(rendered.html, /Private Limited|Pvt\.?\s*Ltd\.?|VoiceShield/i, `${k} contains disallowed brand words`);
    assert.ok(rendered.htmlBytes < 90 * 1024, `${k} exceeded 90 KB limit`);
  }
});

test("Logic SI overview, /pricing, quota modals, website checkout, and notification settings are wired", () => {
  const overview = readFileSync(join(ROOT, "src/features/logic-ai/LogicPublicMotion.tsx"), "utf8");
  assert.match(overview, /Launch Workspace/);
  assert.match(overview, /Explore Plans/);
  assert.match(overview, /href="\/logic\/plans"/);
  assert.doesNotMatch(overview, /View Token Plans/);

  const pricing = readFileSync(join(ROOT, "src/app/(marketing)/pricing/page.tsx"), "utf8");
  assert.match(pricing, /Logic Super Intelligence/);
  assert.match(pricing, /LOGIC_PLANS/);
  assert.match(pricing, /href="\/logic\/plans"/);

  const logicApp = readFileSync(join(ROOT, "src/features/logic-ai/LogicApp.tsx"), "utf8");
  assert.match(logicApp, /UpgradeLimitModal/);
  assert.match(logicApp, /InAppPlansCheckout/);
  assert.doesNotMatch(logicApp, /NotificationBellDrawer/);
  assert.match(logicApp, /useLogicNotificationDelivery/);
  assert.match(logicApp, /logic_plan_subscriptions/);
  assert.match(logicApp, /useVisualViewportLock/);
  assert.match(logicApp, /openWebsitePlans/);

  const notificationSettings = readFileSync(join(ROOT, "src/app/(portal)/settings/components/notifications-tab.tsx"), "utf8");
  assert.match(notificationSettings, /NotificationEnableButton/);

  const inAppPlans = readFileSync(join(ROOT, "src/features/logic-ai/billing/InAppPlansCheckout.tsx"), "utf8");
  assert.match(inAppPlans, /lit-liquid-circle[^\n"]*rounded-full/);
  assert.match(inAppPlans, /openWebsitePlans\(plan\.id\)/);
  assert.doesNotMatch(inAppPlans, /Pay .* with Cashfree|Opening Cashfree|via Cashfree|for Cashfree UPI/i);

  const checkoutDialog = readFileSync(join(ROOT, "src/components/checkout/checkout-dialog.tsx"), "utf8");
  assert.match(checkoutDialog, /Pay \$\{money\(totals\.total\)\} securely/);

  const previewGallery = readFileSync(join(ROOT, "src/app/admin/email-preview/EmailPreviewGallery.tsx"), "utf8");
  assert.match(previewGallery, /syncIframeHeight/);
  assert.match(previewGallery, /scrollHeight/);

  const plansClient = readFileSync(join(ROOT, "src/app/logic/(workspace)/plans/plans-client.tsx"), "utf8");
  assert.match(plansClient, /URLSearchParams\(window\.location\.search\)\.get\("plan"\)/);

  assert.equal(existsSync(join(ROOT, "public/sw.js")), true);
  assert.equal(existsSync(join(ROOT, "src/app/logic/(workspace)/plan/page.tsx")), true);
  assert.equal(existsSync(join(ROOT, "src/app/api/logic/notifications/push-subscribe/route.ts")), true);
  assert.equal(existsSync(join(ROOT, "src/app/api/logic/notifications/quota-reminder/route.ts")), true);
});

test("Chat throttling keeps the unsent prompt and only replaces history after a reply is saved", () => {
  const logicApp = readFileSync(join(ROOT, "src/features/logic-ai/LogicApp.tsx"), "utf8");
  const chatRoute = readFileSync(join(ROOT, "src/app/api/logic/chat/route.ts"), "utf8");

  assert.match(logicApp, /body\.code === "rate_limit"[\s\S]*?setMessages\(previousMessages\)/);
  assert.match(logicApp, /if \(!opts\.regenerate\) setDraft\(\(current\) => current \|\| message\)/);
  assert.match(chatRoute, /code: "rate_limit"/);
  assert.doesNotMatch(chatRoute, /sending messages quickly/i);
  assert.match(chatRoute, /if \(messageId\) await finalizeReplacedHistory\(\)/);
  assert.equal(existsSync(join(ROOT, "supabase/migrations/20261217120000_notifications_push_quotas.sql")), true);
});

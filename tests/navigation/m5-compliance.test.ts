import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { isActiveNav } from "../../src/config/admin-nav.ts";

test("NAV04: isActiveNav supports URL hash fragments and suppresses base route when hash item is active", () => {
  const allHrefs = ["/client/dashboard", "/client/dashboard#milestones"];

  // Case 1: Exact route without hash
  assert.equal(
    isActiveNav("/client/dashboard", "/client/dashboard", allHrefs, ""),
    true,
    "base route should match when no hash is present"
  );
  assert.equal(
    isActiveNav("/client/dashboard", "/client/dashboard#milestones", allHrefs, ""),
    false,
    "hash route should not match when no hash is present"
  );

  // Case 2: Exact route with matching hash #milestones
  assert.equal(
    isActiveNav("/client/dashboard", "/client/dashboard#milestones", allHrefs, "#milestones"),
    true,
    "hash route should match when currentHash is #milestones"
  );
  assert.equal(
    isActiveNav("/client/dashboard", "/client/dashboard", allHrefs, "#milestones"),
    false,
    "base route should be suppressed when a sibling hash route is active"
  );

  // Case 3: Hash alias #journey matching #milestones
  assert.equal(
    isActiveNav("/client/dashboard", "/client/dashboard#milestones", allHrefs, "#journey"),
    true,
    "hash route should match alias #journey"
  );
  assert.equal(
    isActiveNav("/client/dashboard", "/client/dashboard", allHrefs, "#journey"),
    false,
    "base route should be suppressed when alias hash route is active"
  );

  // Case 4: Other route
  assert.equal(
    isActiveNav("/client/dashboard", "/client/support", allHrefs, "#milestones"),
    false,
    "unrelated route should not match"
  );
});

test("NAV01: Portal Shell and Headers enforce full-screen Settings tokens and clean branding", () => {
  const adminShellPath = path.join(process.cwd(), "src/app/admin/components/AdminShell.tsx");
  const staffShellPath = path.join(process.cwd(), "src/app/staff/components/StaffShell.tsx");
  const clientLayoutPath = path.join(process.cwd(), "src/app/client/layout.tsx");
  const fullScreenShellPath = path.join(process.cwd(), "src/components/portal-shell/PortalFullScreenShell.tsx");

  const fullScreenShellContent = fs.readFileSync(fullScreenShellPath, "utf-8");
  assert.match(fullScreenShellContent, /--lit-white,#FFFFFF/, "PortalFullScreenShell must use clean white surface token in light mode");
  assert.match(fullScreenShellContent, /h-\[100dvh\]/, "PortalFullScreenShell must be full-screen");

  const adminShellContent = fs.readFileSync(adminShellPath, "utf-8");
  assert.match(adminShellContent, /PortalFullScreenShell/, "AdminShell must use PortalFullScreenShell");
  assert.match(adminShellContent, /Logic Intelligence Technologies/, "AdminShell must display company subtitle");

  const staffShellContent = fs.readFileSync(staffShellPath, "utf-8");
  assert.match(staffShellContent, /PortalFullScreenShell/, "StaffShell must use PortalFullScreenShell");

  const clientLayoutContent = fs.readFileSync(clientLayoutPath, "utf-8");
  assert.match(clientLayoutContent, /ClientPortalShell/, "client layout must render ClientPortalShell");
});

test("NAV03: /client redirect cleanliness", () => {
  // Verify next.config.ts has /client -> /client/dashboard redirect
  const nextConfigContent = fs.readFileSync(
    path.join(process.cwd(), "next.config.ts"),
    "utf-8"
  );
  assert.match(
    nextConfigContent,
    /source:\s*["']\/client["'],\s*destination:\s*["']\/client\/dashboard["']/,
    "next.config.ts must redirect /client to /client/dashboard"
  );
});

test("NAV02: All Form Submissions merges website, chatbot and every other form into one inbox", () => {
  const intakeContent = fs.readFileSync(path.join(process.cwd(), "src/app/admin/intake/page.tsx"), "utf-8");
  assert.match(intakeContent, /All Form Submissions/);
  for (const table of ["contact_leads", "ai_captured_leads", "bookings", "checklist_leads", "support_tickets", "newsletter_subscribers", "intake_events"]) {
    assert.ok(intakeContent.includes(`"${table}"`), `intake must read ${table}`);
  }
  for (const tab of ["Enquiries", "Consultations", "Checklists", "Careers", "Support", "Newsletter"]) {
    assert.ok(intakeContent.includes(`label: "${tab}"`), `intake must have ${tab} tab`);
  }
  assert.ok(!fs.existsSync(path.join(process.cwd(), "src/app/admin/ai-leads")), "AI Assistant Enquiries page is deleted");
  assert.ok(!fs.existsSync(path.join(process.cwd(), "src/app/admin/leads/page.tsx")), "Website Enquiries list is deleted");
});


test("UI01: Responsive comparison tables implement block md:hidden stacked cards and hidden md:block desktop wrappers", () => {
  const pricingContent = fs.readFileSync(
    path.join(process.cwd(), "src/app/(marketing)/pricing/page.tsx"),
    "utf-8"
  );
  assert.match(pricingContent, /block md:hidden/, "pricing page must have mobile stacked cards");
  assert.match(pricingContent, /hidden md:block.*overflow-x-auto/, "pricing page matrix must be hidden on mobile");

  const supportContent = fs.readFileSync(
    path.join(process.cwd(), "src/app/engagement/[engagementRef]/support/SupportStageClient.tsx"),
    "utf-8"
  );
  assert.match(supportContent, /block md:hidden/, "support stage must have mobile stacked cards");
  assert.match(supportContent, /hidden md:block.*overflow-x-auto/, "support stage tables must have overflow wrappers on desktop");
});

test("UI02: Truthful database-backed states for SLA, warranty, and zero tickets", () => {
  const supportClientContent = fs.readFileSync(
    path.join(process.cwd(), "src/app/engagement/[engagementRef]/support/SupportStageClient.tsx"),
    "utf-8"
  );
  assert.doesNotMatch(
    supportClientContent,
    /TKT-LIT-2026-001/,
    "SupportStageClient must not contain fabricated fallback ticket TKT-LIT-2026-001"
  );

  const queueTableContent = fs.readFileSync(
    path.join(process.cwd(), "src/app/admin/support/support-queue-table.tsx"),
    "utf-8"
  );
  assert.match(
    queueTableContent,
    /const resolvedRate = totalCount > 0 \? Math\.round\(\(resolvedCount \/ totalCount\) \* 100\) : 0;/,
    "resolvedRate must calculate 0 when totalCount is 0"
  );
  assert.match(
    queueTableContent,
    /totalCount > 0 \? `\$\{resolvedRate\}%` : "—"/,
    "support queue table must render em dash when totalCount is 0"
  );

  const engagementAdminContent = fs.readFileSync(
    path.join(process.cwd(), "src/app/admin/engagements/[id]/EngagementDetailAdminClient.tsx"),
    "utf-8"
  );
  assert.doesNotMatch(
    engagementAdminContent,
    /'Enterprise 24x7 Dedicated SLA'/,
    "EngagementDetailAdminClient must not claim fake Enterprise 24x7 Dedicated SLA fallback"
  );
  assert.doesNotMatch(
    engagementAdminContent,
    /'90-Day Post-Launch Warranty Active'/,
    "EngagementDetailAdminClient must not claim fake 90-Day Post-Launch Warranty fallback"
  );
  assert.match(
    engagementAdminContent,
    /snap\.slaTier \|\| 'Unassigned \/ Pending'/,
    "EngagementDetailAdminClient must display Unassigned / Pending fallback for SLA"
  );
  assert.match(
    engagementAdminContent,
    /snap\.warrantyPeriod \|\| 'Pending Acceptance'/,
    "EngagementDetailAdminClient must display Pending Acceptance fallback for warranty"
  );

  const clientSupportContent = fs.readFileSync(
    path.join(process.cwd(), "src/app/client/support/page.tsx"),
    "utf-8"
  );
  assert.match(
    clientSupportContent,
    /Standard Warranty \/ Routine Queue/,
    "client support page must support Standard Warranty / Routine Queue"
  );
});

test("UX: Root-safe loading screen and accessible feedback animations", () => {
  const brandLoadingContent = fs.readFileSync(
    path.join(process.cwd(), "src/components/motion/brand-loading-screen.tsx"),
    "utf-8"
  );
  assert.match(
    brandLoadingContent,
    /createPortal\(content, document\.body\)/,
    "BrandLoadingScreen must mount to document.body via createPortal on client"
  );

  const initialLoaderContent = fs.readFileSync(
    path.join(process.cwd(), "src/components/motion/initial-loader.tsx"),
    "utf-8"
  );
  assert.doesNotMatch(
    initialLoaderContent,
    /550/,
    "initial-loader must not contain artificial 550ms setTimeout delay"
  );

  const supportClientContent = fs.readFileSync(
    path.join(process.cwd(), "src/app/engagement/[engagementRef]/support/SupportStageClient.tsx"),
    "utf-8"
  );
  assert.match(
    supportClientContent,
    /role="status"\s+aria-live="polite"/,
    "ticket submission confirmation banner must have role=status and aria-live=polite"
  );
});

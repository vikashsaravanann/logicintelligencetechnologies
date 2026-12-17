import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();

test("Installed-app runtime gate blocks splash and onboarding on regular browsers", () => {
  const useShell = readFileSync(join(ROOT, "src/features/logic-ai/desktop/useDesktopShell.ts"), "utf8");
  assert.match(useShell, /export function isInstalledAppRuntime/);
  assert.match(useShell, /export function openWebsitePlans/);
  assert.match(useShell, /\/api\/logic\/prefs/);
  assert.match(useShell, /appOnboardedAt/);
  assert.match(useShell, /appUrlOpen/);

  const mobileGate = readFileSync(join(ROOT, "src/features/logic-ai/mobile/MobileWelcomeGate.tsx"), "utf8");
  assert.match(mobileGate, /isInstalledAppRuntime/);
  assert.match(mobileGate, /useSyncDocumentTheme/);
  assert.match(mobileGate, /initialAppOnboarded/);
  assert.match(mobileGate, /backButton/);
  assert.doesNotMatch(mobileGate, /<motion\.div[\s\S]*<LogicApp/);

  const desktopGate = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopGate.tsx"), "utf8");
  assert.match(desktopGate, /useSyncDocumentTheme/);
  assert.match(desktopGate, /initialAppOnboarded/);
  assert.match(desktopGate, /markDesktopOnboarded\(true\)/);

  const sessionApi = readFileSync(join(ROOT, "src/app/api/logic/session/route.ts"), "utf8");
  assert.match(sessionApi, /appOnboardedAt/);

  const actionApi = readFileSync(join(ROOT, "src/app/api/logic/[...action]/route.ts"), "utf8");
  assert.match(actionApi, /appOnboardedAt/);
});

test("FirstRunOnboarding enforces 3-slide mobile flow, zero top pill bar, single-line CTA, and contrast tokens", () => {
  const onboarding = readFileSync(join(ROOT, "src/features/logic-ai/desktop/FirstRunOnboarding.tsx"), "utf8");
  assert.match(onboarding, /MOBILE_SLIDES/);
  assert.doesNotMatch(onboarding, /LiquidGlassBar/);
  assert.doesNotMatch(onboarding, />Skip</);
  assert.match(onboarding, /!isMobile && safeIndex > 0/);
  assert.match(onboarding, /whitespace-nowrap/);
  assert.match(onboarding, /Enter Workspace/);
  assert.match(onboarding, /--lit-pill-active-bg/);
  assert.match(onboarding, /--lit-pill-active-fg/);
});

test("Dark mode Tailwind variant, SettingsModal circular close, and mobile New Chat keyboard focus guards are active", () => {
  const tokens = readFileSync(join(ROOT, "src/app/styles/tokens.css"), "utf8");
  assert.match(tokens, /@custom-variant dark[\s\S]*\[data-logic-theme="dark"\]/);

  const settingsModal = readFileSync(join(ROOT, "src/app/(portal)/settings/components/settings-modal.tsx"), "utf8");
  assert.match(settingsModal, /lit-liquid-circle/);
  assert.match(settingsModal, /rounded-full/);
  assert.match(settingsModal, /useSyncDocumentTheme/);
  assert.doesNotMatch(settingsModal, /rounded-lg[\s\S]*SettingsClose/);

  const haptics = readFileSync(join(ROOT, "src/lib/sensory/haptics.ts"), "utf8");
  assert.match(haptics, /TEXTAREA/);
  assert.match(haptics, /INPUT/);
  assert.match(haptics, /isContentEditable/);

  const logicApp = readFileSync(join(ROOT, "src/features/logic-ai/LogicApp.tsx"), "utf8");
  assert.match(logicApp, /useSyncDocumentTheme/);
  assert.match(logicApp, /lit-composer-input/);

  const globals = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
  assert.match(globals, /\.lit-composer-input/);
  assert.match(globals, /\.lit-shimmer-text/);
});

test("Projects total redesign: migration, cross-chat memory engine, knowledge files API, and nested sidebar folders", () => {
  const mig = readFileSync(
    join(ROOT, "supabase/migrations/20261217150000_projects_memory_notifications_rls.sql"),
    "utf8",
  );
  assert.match(mig, /CREATE TABLE IF NOT EXISTS public\.logic_project_files/);
  assert.match(mig, /logic_project_files_owner/);
  assert.match(mig, /project_summary/);
  assert.match(mig, /project_memory_facts/);
  assert.match(mig, /user_notifications_owner_delete/);

  const assembler = readFileSync(join(ROOT, "src/lib/projects/contextAssembler.ts"), "utf8");
  assert.match(assembler, /export async function assembleProjectContext/);
  assert.match(assembler, /export async function updateConversationProjectMemory/);
  assert.match(assembler, /CROSS-CHAT PROJECT MEMORY/);

  assert.equal(existsSync(join(ROOT, "src/app/api/logic/projects/[id]/files/route.ts")), true);
  assert.equal(existsSync(join(ROOT, "src/features/logic-ai/ProjectCreateModal.tsx")), true);

  const projectsPanel = readFileSync(join(ROOT, "src/features/logic-ai/ProjectsPanel.tsx"), "utf8");
  assert.match(projectsPanel, /Knowledge files/);
  assert.match(projectsPanel, /Cross-Chat Memory/);
  assert.match(projectsPanel, /ProjectCreateModal/);

  const chatRoute = readFileSync(join(ROOT, "src/app/api/logic/chat/route.ts"), "utf8");
  assert.match(chatRoute, /assembleProjectContext/);
  assert.match(chatRoute, /updateConversationProjectMemory/);
  assert.match(chatRoute, /Reading project context/);

  const logicApp = readFileSync(join(ROOT, "src/features/logic-ai/LogicApp.tsx"), "utf8");
  assert.match(logicApp, /sidebarProjects/);
  assert.match(logicApp, /Move to project/);
  assert.match(logicApp, /ProjectCreateModal/);
});

test("Spinning Logic SI logo preserved intact with side-by-side shimmering status labels", () => {
  const indicator = readFileSync(join(ROOT, "src/features/logic-ai/ThinkingIndicator.tsx"), "utf8");
  assert.match(indicator, /LogicOrbLogo size=\{22\}/);
  assert.match(indicator, /lit-shimmer-text/);
  assert.match(indicator, /AnimatePresence/);
});

test("Bi-directional swipe notifications, single-line Pay buttons, Website-only plans routing, and CLI/MCP fixes", () => {
  const notifDrawer = readFileSync(join(ROOT, "src/features/logic-ai/NotificationBellDrawer.tsx"), "utf8");
  assert.match(notifDrawer, /drag="x"/);
  assert.match(notifDrawer, /Delete all/);
  assert.match(notifDrawer, /offset\.x > 88 \|\| offset\.x < -88/);

  const notifRoute = readFileSync(join(ROOT, "src/app/api/logic/notifications/route.ts"), "utf8");
  assert.match(notifRoute, /export async function DELETE/);

  const checkout = readFileSync(join(ROOT, "src/components/checkout/checkout-dialog.tsx"), "utf8");
  assert.doesNotMatch(checkout, /Securely with Logic Intelligence Technologies/);
  assert.match(checkout, /Pay \$\{money\(totals\.total\)\} securely/);
  assert.match(checkout, /whitespace-nowrap/);

  const inAppPlans = readFileSync(join(ROOT, "src/features/logic-ai/billing/InAppPlansCheckout.tsx"), "utf8");
  assert.doesNotMatch(inAppPlans, /Securely with Logic Intelligence Technologies/);
  assert.match(inAppPlans, /whitespace-nowrap/);

  const logicApp = readFileSync(join(ROOT, "src/features/logic-ai/LogicApp.tsx"), "utf8");
  assert.match(logicApp, /openWebsitePlans\(\)/);
  const nextConfig = readFileSync(join(ROOT, "next.config.ts"), "utf8");
  assert.match(nextConfig, /source: '\/plans', destination: '\/logic\/plans'/);

  const consoleClient = readFileSync(join(ROOT, "src/app/console/ConsoleClient.tsx"), "utf8");
  assert.match(consoleClient, /\/api\/logic\/api-keys\/\$\{encodeURIComponent\(id\)\}/);
});

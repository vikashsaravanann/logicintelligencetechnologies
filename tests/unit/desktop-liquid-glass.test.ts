import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  hashDesktopTicket,
  isValidDesktopLoopbackPort,
  isValidDesktopState,
  isValidDesktopTicket,
} from "../../src/lib/auth/desktop-ticket-utils";

const ROOT = process.cwd();

test("Tauri desktop shell configures macOS Overlay vibrancy, Windows Mica, deep-link, and neutral light bg", () => {
  const conf = JSON.parse(readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/tauri.conf.json"), "utf8")) as {
    app: {
      macOSPrivateApi: boolean;
      windows: Array<{ titleBarStyle: string; transparent: boolean; backgroundColor: string; url: string }>;
    };
    plugins: { "deep-link": { desktop: { schemes: string[] } } };
    bundle: { macOS: { signingIdentity: null }; windows: { certificateThumbprint: null } };
  };

  assert.equal(conf.app.macOSPrivateApi, true);
  assert.equal(conf.app.windows[0].titleBarStyle, "Overlay");
  assert.equal(conf.app.windows[0].transparent, true);
  assert.equal(conf.app.windows[0].backgroundColor, "#FFFFFF");
  assert.match(conf.app.windows[0].url, /\/logic\?desktop=1$/);
  assert.deepEqual(conf.plugins["deep-link"].desktop.schemes, ["logic-si"]);
  assert.equal(conf.bundle.macOS.signingIdentity, null);
  assert.equal(conf.bundle.windows.certificateThumbprint, null);

  const cargo = readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/Cargo.toml"), "utf8");
  assert.match(cargo, /window-vibrancy/);
  assert.match(cargo, /tauri-plugin-deep-link/);
  assert.match(cargo, /tauri-plugin-global-shortcut/);
  assert.match(cargo, /tauri-plugin-single-instance/);

  const mainRs = readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/src/main.rs"), "utf8");
  assert.match(mainRs, /NSVisualEffectMaterial::UnderWindowBackground/);
  assert.match(mainRs, /apply_mica/);
  assert.match(mainRs, /CommandOrControl\+Shift\+L/);
  assert.match(mainRs, /logic-si:\/\//);
});

test("Desktop & web login offer Google, GitHub, and Email OTP cleanly without any Apple Login button", () => {
  const desktopLogin = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopLogin.tsx"), "utf8");
  assert.match(desktopLogin, /Continue with Google/);
  assert.match(desktopLogin, /Continue with GitHub/);
  assert.match(desktopLogin, /Continue with Email/);
  assert.doesNotMatch(desktopLogin, /Continue with Apple|Sign in with Apple/i);

  const webLogin = readFileSync(join(ROOT, "src/app/(auth)/login/page.tsx"), "utf8");
  assert.match(webLogin, /Continue with Google/);
  assert.match(webLogin, /Continue with GitHub/);
  assert.doesNotMatch(webLogin, /Continue with Apple|Sign in with Apple/i);
});

test("First-run onboarding persists logic_desktop_onboarded_v2, offers Skip, and previews System/Light/Dark live", () => {
  const useShell = readFileSync(join(ROOT, "src/features/logic-ai/desktop/useDesktopShell.ts"), "utf8");
  assert.match(useShell, /logic_desktop_onboarded_v2/);

  const gate = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopGate.tsx"), "utf8");
  assert.match(gate, /initiallyAuthenticated\s*\?\s*onboarded\s*\?\s*"workspace"\s*:\s*"onboarding"\s*:\s*"onboarding"/);

  const onboarding = readFileSync(join(ROOT, "src/features/logic-ai/desktop/FirstRunOnboarding.tsx"), "utf8");
  assert.match(onboarding, /Meet Logic Super Intelligence/);
  assert.match(onboarding, /Skip/);
  assert.match(onboarding, /System/);
  assert.match(onboarding, /Light/);
  assert.match(onboarding, /Dark/);
});

test("Liquid Glass stylesheet includes exact Dark Mode tokens and battery/reduced-motion pause rules", () => {
  const css = readFileSync(join(ROOT, "src/app/styles/desktop-liquid-glass.css"), "utf8");
  assert.match(css, /\[data-logic-theme="dark"\]/);
  assert.match(css, /\[data-desktop-ambient="paused"\]/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /\.lit-glass-bar/);
  assert.match(css, /\.lit-splash-zoom/);
});

test("Desktop Tauri v2 enables withGlobalTauri and remote IPC capabilities on Light default canvas", () => {
  const conf = JSON.parse(readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/tauri.conf.json"), "utf8")) as {
    app: { withGlobalTauri: boolean; windows: Array<{ backgroundColor: string }> };
  };
  assert.equal(conf.app.withGlobalTauri, true);
  assert.equal(conf.app.windows[0].backgroundColor, "#FFFFFF");

  const caps = JSON.parse(readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/capabilities/default.json"), "utf8")) as {
    remote?: { urls?: string[] };
  };
  assert.ok(caps.remote?.urls?.includes("https://www.logicintelligencetechnologies.in/*"));

  const gate = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopGate.tsx"), "utf8");
  assert.match(gate, /useLogicTheme\("light"\)/);
  assert.match(gate, /LightPondRipple/);

  const dl = readFileSync(join(ROOT, "src/app/(marketing)/downloads/DownloadsClient.tsx"), "utf8");
  assert.match(dl, /Open Anyway/);
  assert.match(dl, /xattr -cr/);
});

test("Settings switches tabs client-side without server reload via SettingsClientShell & SettingsStoreProvider", () => {
  const shell = readFileSync(join(ROOT, "src/app/(portal)/settings/components/settings-client-shell.tsx"), "utf8");
  assert.match(shell, /window\.history\.replaceState/);
  assert.match(shell, /SettingsStoreProvider/);

  const nav = readFileSync(join(ROOT, "src/app/(portal)/settings/components/settings-nav.tsx"), "utf8");
  assert.match(nav, /onSelect\(t\.id\)/);

  const bootstrapApi = readFileSync(join(ROOT, "src/app/api/settings/bootstrap/route.ts"), "utf8");
  assert.match(bootstrapApi, /loadSettingsBootstrap/);

  const routeTransition = readFileSync(join(ROOT, "src/components/motion/route-transition.tsx"), "utf8");
  assert.match(routeTransition, /pathname\?\.startsWith\("\/settings\/"\)/);

  const popupLoading = readFileSync(join(ROOT, "src/app/@modal/(.)settings/[[...tab]]/loading.tsx"), "utf8");
  assert.match(popupLoading, /max-w-\[1040px\]/);
});

test("Desktop ticket helpers validate loopback ports, state, ticket tokens, and SHA-256 digests", () => {
  assert.equal(isValidDesktopLoopbackPort(1024), true);
  assert.equal(isValidDesktopLoopbackPort(54321), true);
  assert.equal(isValidDesktopLoopbackPort(65535), true);
  assert.equal(isValidDesktopLoopbackPort(80), false);
  assert.equal(isValidDesktopLoopbackPort(70000), false);
  assert.equal(isValidDesktopLoopbackPort(12.5), false);

  assert.equal(isValidDesktopState("state_token_1234567890"), true);
  assert.equal(isValidDesktopState("short"), false);
  assert.equal(isValidDesktopState("bad/state?chars=12345"), false);

  assert.equal(isValidDesktopTicket("ticket_value_1234567890_abcdef"), true);
  assert.equal(isValidDesktopTicket("too_short_ticket"), false);

  const hashA = hashDesktopTicket("sample_desktop_ticket_1234567890");
  const hashB = hashDesktopTicket("sample_desktop_ticket_1234567890");
  assert.equal(hashA, hashB);
  assert.match(hashA, /^[a-f0-9]{64}$/);
});

test("Desktop OAuth RFC 8252 loopback handoff spans Rust listener, browser PKCE routes, and WebView session hydration", () => {
  const mainRs = readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/src/main.rs"), "utf8");
  assert.match(mainRs, /start_oauth_loopback_listener/);
  assert.match(mainRs, /cancel_oauth_loopback_listener/);
  assert.match(mainRs, /127\.0\.0\.1/);
  assert.match(mainRs, /desktop:\/\/oauth-ticket/);
  assert.match(mainRs, /parse_loopback_callback_query/);

  const startRoute = readFileSync(join(ROOT, "src/app/api/auth/desktop/start/route.ts"), "utf8");
  assert.match(startRoute, /lit_desktop_oauth/);
  assert.match(startRoute, /signInWithOAuth/);
  assert.match(startRoute, /redirectTo/);

  const exchangeRoute = readFileSync(join(ROOT, "src/app/api/auth/desktop/exchange/route.ts"), "utf8");
  assert.match(exchangeRoute, /consumeDesktopAuthTicket/);
  assert.match(exchangeRoute, /access_token/);
  assert.match(exchangeRoute, /refresh_token/);

  const callbackRoute = readFileSync(join(ROOT, "src/app/auth/callback/route.ts"), "utf8");
  assert.match(callbackRoute, /lit_desktop_oauth/);
  assert.match(callbackRoute, /mintDesktopAuthTicket/);
  assert.match(callbackRoute, /desktop-bridge/);

  const useShell = readFileSync(join(ROOT, "src/features/logic-ai/desktop/useDesktopShell.ts"), "utf8");
  assert.match(useShell, /exchangeDesktopTicketAndHydrateSession/);
  assert.match(useShell, /supabase\.auth\.setSession/);
  assert.match(useShell, /supabase\.auth\.getSession/);
  assert.match(useShell, /desktop:\/\/oauth-ticket/);
});

test("3-slide top-animated onboarding and symmetrical rectangle Liquid Glass login are configured for Laptop & Desktop", () => {
  const onboarding = readFileSync(join(ROOT, "src/features/logic-ai/desktop/FirstRunOnboarding.tsx"), "utf8");
  assert.match(onboarding, /ModelsOrbitStage/);
  assert.match(onboarding, /ResearchCodeStage/);
  assert.match(onboarding, /EcosystemHubStage/);
  assert.match(onboarding, /max-w-\[840px\]/);
  assert.match(onboarding, /ArrowRight/);
  assert.match(onboarding, /ArrowLeft/);
  assert.match(onboarding, /Get Started/);

  const stages = readFileSync(join(ROOT, "src/features/logic-ai/desktop/OnboardingSlideAnimations.tsx"), "utf8");
  assert.match(stages, /export function ModelsOrbitStage/);
  assert.match(stages, /export function ResearchCodeStage/);
  assert.match(stages, /export function EcosystemHubStage/);
  assert.match(stages, /useReducedMotion/);

  const login = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopLogin.tsx"), "utf8");
  assert.match(login, /max-w-\[432px\]/);
  assert.match(login, /rounded-2xl/);
  assert.match(login, /timedOut/);
  assert.match(login, /Waiting for browser sign-in/);
  assert.match(login, /Try again/);

  const logicApp = readFileSync(join(ROOT, "src/features/logic-ai/LogicApp.tsx"), "utf8");
  assert.match(logicApp, /xl:max-w-\[54rem\]/);
  assert.match(logicApp, /SPRING_GENTLE/);
  assert.match(logicApp, /pl-\[76px\]/);
  assert.match(logicApp, /desktopShell/);

  const splash = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopSplash.tsx"), "utf8");
  assert.doesNotMatch(splash, /Opus 0\.1|Cadence 0\.1|Symphony 0\.1/);
  assert.doesNotMatch(splash, />Click anywhere to continue</);
  assert.doesNotMatch(splash, /Coimbatore|Light Liquid Glass Desktop Shell/);
  assert.match(splash, /Engineered by Logic Intelligence Technologies/);
  assert.match(splash, /onContinue/);

  const useShell = readFileSync(join(ROOT, "src/features/logic-ai/desktop/useDesktopShell.ts"), "utf8");
  assert.match(useShell, /invokeSafeUnsub/);
  assert.match(useShell, /unregister/);

  const gate = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopGate.tsx"), "utf8");
  assert.match(gate, /10_000/);
  assert.match(gate, /advanceFromSplash/);
});

test("Universal MCP Connect, CLI Login, and CLI Authorization Liquid Glass animations are wired across Docs, OAuth & CLI binary", () => {
  const mcpAnim = readFileSync(join(ROOT, "src/components/animations/McpConnectAnimation.tsx"), "utf8");
  assert.match(mcpAnim, /export function McpConnectAnimation/);
  assert.match(mcpAnim, /backdrop-blur-2xl/);

  const cliAnim = readFileSync(join(ROOT, "src/components/animations/CliAuthAnimations.tsx"), "utf8");
  assert.match(cliAnim, /export function CliLoginAnimation/);
  assert.match(cliAnim, /export function CliAuthorizationAnimation/);

  const mcpDocs = readFileSync(join(ROOT, "src/app/docs/mcp/page.tsx"), "utf8");
  assert.match(mcpDocs, /McpConnectAnimation/);

  const cliDocs = readFileSync(join(ROOT, "src/app/docs/cli/page.tsx"), "utf8");
  assert.match(cliDocs, /CliLoginAnimation/);
  assert.match(cliDocs, /CliAuthorizationAnimation/);
  assert.match(cliDocs, /McpConnectAnimation/);

  const oauthClient = readFileSync(join(ROOT, "src/app/oauth/authorize/AuthorizeClient.tsx"), "utf8");
  assert.match(oauthClient, /CliAuthorizationAnimation/);
  assert.match(oauthClient, /McpConnectAnimation/);
  assert.match(oauthClient, /max-w-\[500px\]/);

  const cliStartup = readFileSync(join(ROOT, "packages/logic-cli/src/startup-animation.ts"), "utf8");
  assert.match(cliStartup, /export async function playCliLoginAnimation/);
  assert.match(cliStartup, /export async function playCliAuthorizationAnimation/);
  assert.match(cliStartup, /export async function playMcpConnectAnimation/);

  const cliBin = readFileSync(join(ROOT, "packages/logic-cli/src/bin/logic.ts"), "utf8");
  assert.match(cliBin, /playCliLoginAnimation/);
  assert.match(cliBin, /playCliAuthorizationAnimation/);
  assert.match(cliBin, /playMcpConnectAnimation/);
});

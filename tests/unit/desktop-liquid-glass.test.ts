import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  hashDesktopTicket,
  isValidDesktopLoopbackPort,
  isValidDesktopState,
  isValidDesktopTicket,
} from "../../src/lib/auth/desktop-ticket-utils";

const ROOT = process.cwd();

test("Tauri desktop shell configures macOS Overlay vibrancy, NSHapticFeedbackManager, Windows Mica, and deep-link", () => {
  const conf = JSON.parse(readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/tauri.conf.json"), "utf8")) as {
    app: {
      macOSPrivateApi: boolean;
      withGlobalTauri: boolean;
      windows: Array<{ titleBarStyle: string; transparent: boolean; backgroundColor: string; url: string }>;
    };
    plugins: { "deep-link": { desktop: { schemes: string[] } } };
    bundle: { macOS: { signingIdentity: null }; windows: { certificateThumbprint: null } };
  };

  assert.equal(conf.app.macOSPrivateApi, true);
  assert.equal(conf.app.withGlobalTauri, true);
  assert.equal(conf.app.windows[0].titleBarStyle, "Overlay");
  assert.equal(conf.app.windows[0].transparent, true);
  assert.equal(conf.app.windows[0].backgroundColor, "#FFFFFF");
  assert.match(conf.app.windows[0].url, /\/logic\?desktop=1$/);
  assert.deepEqual(conf.plugins["deep-link"].desktop.schemes, ["logic-si"]);
  assert.equal(conf.bundle.macOS.signingIdentity, null);
  assert.equal(conf.bundle.windows.certificateThumbprint, null);

  const caps = JSON.parse(readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/capabilities/default.json"), "utf8")) as {
    remote?: { urls?: string[] };
  };
  assert.ok(caps.remote?.urls?.includes("https://www.logicintelligencetechnologies.in/*"));

  const cargo = readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/Cargo.toml"), "utf8");
  assert.match(cargo, /window-vibrancy/);
  assert.match(cargo, /tauri-plugin-deep-link/);
  assert.match(cargo, /tauri-plugin-global-shortcut/);
  assert.match(cargo, /tauri-plugin-single-instance/);
  assert.match(cargo, /objc2-app-kit/);

  const mainRs = readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/src/main.rs"), "utf8");
  assert.match(mainRs, /NSVisualEffectMaterial::UnderWindowBackground/);
  assert.match(mainRs, /apply_mica/);
  assert.match(mainRs, /CommandOrControl\+Shift\+L/);
  assert.match(mainRs, /logic-si:\/\//);
  assert.match(mainRs, /trigger_haptic/);
  assert.match(mainRs, /NSHapticFeedbackManager/);
});

test("Sensory architecture defines unified spring tokens, cross-platform haptics, and Web Audio sound cues", () => {
  const tokens = readFileSync(join(ROOT, "src/lib/sensory/motionTokens.ts"), "utf8");
  assert.match(tokens, /SPRING_SNAPPY/);
  assert.match(tokens, /SPRING_GENTLE/);
  assert.match(tokens, /SPRING_FLUID/);
  assert.match(tokens, /PRESS_CIRCLE/);
  assert.match(tokens, /PRESS_PILL/);

  const haptics = readFileSync(join(ROOT, "src/lib/sensory/haptics.ts"), "utf8");
  assert.match(haptics, /ensureIosTapticBridge/);
  assert.match(haptics, /trigger_haptic/);
  assert.match(haptics, /lit_haptics_enabled_v1/);
  assert.match(haptics, /lit_stream_haptic_v1/);

  const sound = readFileSync(join(ROOT, "src/lib/sensory/soundEngine.ts"), "utf8");
  assert.match(sound, /lit_sound_mode_v1/);
  assert.match(sound, /launchChime/);
  assert.match(sound, /sendWhoosh/);

  const hook = readFileSync(join(ROOT, "src/lib/sensory/useSensory.ts"), "utf8");
  assert.match(hook, /export function triggerSensory/);
  assert.match(hook, /export function useSensory/);
});

test("Desktop & web login offer Google, GitHub, and Email OTP cleanly without Apple Login or Desktop excluded header/bottom links", () => {
  const desktopLogin = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopLogin.tsx"), "utf8");
  assert.match(desktopLogin, /Continue with Google/);
  assert.match(desktopLogin, /Continue with GitHub/);
  assert.match(desktopLogin, /Continue with Email/);
  assert.match(desktopLogin, /Waiting for browser sign-in/);
  assert.match(desktopLogin, /h-dvh w-screen overflow-hidden/);
  assert.doesNotMatch(desktopLogin, /Continue with Apple|Sign in with Apple/i);
  assert.doesNotMatch(desktopLogin, /Download desktop app|\/api\/downloads\/desktop/);

  const webLogin = readFileSync(join(ROOT, "src/app/(auth)/login/page.tsx"), "utf8");
  assert.match(webLogin, /Continue with Google/);
  assert.match(webLogin, /Continue with GitHub/);
  assert.doesNotMatch(webLogin, /Continue with Apple|Sign in with Apple/i);
});

test("full-screen onboarding, preserved splash + launch cue, and 3-beat morph transition are configured", () => {
  const useShell = readFileSync(join(ROOT, "src/features/logic-ai/desktop/useDesktopShell.ts"), "utf8");
  assert.match(useShell, /logic_desktop_onboarded_v2/);
  assert.match(useShell, /logic_mobile_onboarded_v1/);
  assert.match(useShell, /triggerDesktopHaptic/);

  const onboarding = readFileSync(join(ROOT, "src/features/logic-ai/desktop/FirstRunOnboarding.tsx"), "utf8");
  assert.match(onboarding, /ChaosArcsStage/);
  assert.match(onboarding, /ConvergingBeamsStage/);
  assert.match(onboarding, /ModelFanArcStage/);
  assert.match(onboarding, /DotMatrixWaveStage/);
  assert.match(onboarding, /EffortlessPillsStage/);
  assert.match(onboarding, /MOBILE_SLIDES/);
  assert.doesNotMatch(onboarding, /LiquidGlassBar/);
  assert.match(onboarding, /100dvh/);
  assert.match(onboarding, /Enter Workspace/);
  assert.doesNotMatch(onboarding, /NotificationEnableButton/);
  assert.match(onboarding, /water-ripple/);

  const splash = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopSplash.tsx"), "utf8");
  assert.doesNotMatch(splash, /Opus 0\.1|Cadence 0\.1|Symphony 0\.1/);
  assert.doesNotMatch(splash, />Click anywhere to continue</);
  assert.match(splash, /Engineered by Logic&nbsp;Intelligence&nbsp;Technologies/);
  assert.match(splash, /triggerSensory\("launch"\)/);

  const gate = readFileSync(join(ROOT, "src/features/logic-ai/desktop/DesktopGate.tsx"), "utf8");
  assert.match(gate, /useLogicTheme\("light"\)/);
  assert.match(gate, /WorkspaceMorphTransition/);
  assert.match(gate, /10_000/);

  const mobileGate = readFileSync(join(ROOT, "src/features/logic-ai/mobile/MobileWelcomeGate.tsx"), "utf8");
  assert.match(mobileGate, /isInstalledAppRuntime/);
  assert.match(mobileGate, /Home-Screen App/);
});

test("Liquid Glass tokens, AmbientMotionBackground, and 4K/Full-Screen LogicApp workspace styling are wired", () => {
  const css = readFileSync(join(ROOT, "src/app/styles/desktop-liquid-glass.css"), "utf8");
  assert.match(css, /\[data-logic-theme="dark"\]/);
  assert.match(css, /\[data-desktop-ambient="paused"\]/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /\.lit-liquid-surface/);
  assert.match(css, /\.lit-liquid-inner/);
  assert.match(css, /\.lit-liquid-circle/);
  assert.match(css, /\.lit-send-contrast/);

  const logicApp = readFileSync(join(ROOT, "src/features/logic-ai/LogicApp.tsx"), "utf8");
  assert.match(logicApp, /fixed inset-0 z-50 h-dvh w-screen overflow-hidden lg:hidden/);
  assert.match(logicApp, /2xl:max-w-\[980px\]/);
  assert.match(logicApp, /lit-liquid-circle/);
  assert.match(logicApp, /pl-\[76px\]/);
  assert.match(logicApp, /SPRING_GENTLE/);

  const ambient = readFileSync(join(ROOT, "src/components/motion/AmbientMotionBackground.tsx"), "utf8");
  assert.match(ambient, /export function AmbientMotionBackground/);
  assert.match(ambient, /dot-matrix-field/);
  assert.match(ambient, /ambient-peach-rose\.mp4/);
  assert.equal(existsSync(join(ROOT, "public/videos/ambient/ambient-pink-sphere.mp4")), true);
});

test("Settings modal preserves 0ms client switching with Liquid Glass, Sensory controls, and Replay Welcome", () => {
  const shell = readFileSync(join(ROOT, "src/app/(portal)/settings/components/settings-client-shell.tsx"), "utf8");
  assert.match(shell, /window\.history\.replaceState/);
  assert.match(shell, /SettingsStoreProvider/);
  assert.match(shell, /WelcomeTourRow/);

  const modal = readFileSync(join(ROOT, "src/app/(portal)/settings/components/settings-modal.tsx"), "utf8");
  assert.match(modal, /lit-liquid-surface/);

  const prefTabs = readFileSync(join(ROOT, "src/app/(portal)/settings/components/preference-tabs.tsx"), "utf8");
  assert.match(prefTabs, /Haptics & Sound/);
  assert.match(prefTabs, /Sound Effects/);
  assert.match(prefTabs, /Haptic Feedback/);
  assert.match(prefTabs, /Streaming Haptic Pulse/);

  const logicTabs = readFileSync(join(ROOT, "src/app/(portal)/settings/components/logic-tabs.tsx"), "utf8");
  assert.match(logicTabs, /Replay Desktop Welcome/);
  assert.match(logicTabs, /Replay Mobile Welcome/);

  const nav = readFileSync(join(ROOT, "src/app/(portal)/settings/components/settings-nav.tsx"), "utf8");
  assert.match(nav, /onSelect\(t\.id\)/);

  const bootstrapApi = readFileSync(join(ROOT, "src/app/api/settings/bootstrap/route.ts"), "utf8");
  assert.match(bootstrapApi, /loadSettingsBootstrap/);
});

test("Wide landscape MCP/CLI/OAuth stage replaces narrow portrait boxes across OAuth, Bridge & Docs", () => {
  const stage = readFileSync(join(ROOT, "src/components/animations/LandscapeConnectStage.tsx"), "utf8");
  assert.match(stage, /max-w-\[880px\]/);
  assert.match(stage, /dot-matrix-field/);

  const oauthClient = readFileSync(join(ROOT, "src/app/oauth/authorize/AuthorizeClient.tsx"), "utf8");
  assert.match(oauthClient, /LandscapeConnectStage/);
  assert.match(oauthClient, /max-w-\[880px\]/);

  const bridge = readFileSync(join(ROOT, "src/app/auth/desktop-bridge/page.tsx"), "utf8");
  assert.match(bridge, /LandscapeConnectStage/);

  const mcpDocs = readFileSync(join(ROOT, "src/app/docs/mcp/page.tsx"), "utf8");
  assert.match(mcpDocs, /LandscapeConnectStage/);

  const cliDocs = readFileSync(join(ROOT, "src/app/docs/cli/page.tsx"), "utf8");
  assert.match(cliDocs, /LandscapeConnectStage/);
});

test("Native mobile Capacitor v7 project, iOS .mobileconfig profile, and /downloads installers are wired cleanly", () => {
  const capConfig = readFileSync(join(ROOT, "apps/logic-mobile/capacitor.config.ts"), "utf8");
  assert.match(capConfig, /in\.logicintelligencetechnologies\.logicsi/);
  assert.match(capConfig, /https:\/\/www\.logicintelligencetechnologies\.in\/logic\?mobile_app=1/);

  const manifest = readFileSync(join(ROOT, "apps/logic-mobile/android/app/src/main/AndroidManifest.xml"), "utf8");
  assert.match(manifest, /android:scheme="logic-si"/);
  assert.match(manifest, /RECORD_AUDIO/);

  const plist = readFileSync(join(ROOT, "apps/logic-mobile/ios/App/App/Info.plist"), "utf8");
  assert.match(plist, /<string>logic-si<\/string>/);
  assert.match(plist, /NSMicrophoneUsageDescription/);

  assert.equal(existsSync(join(ROOT, "public/downloads/Logic-Super-Intelligence.mobileconfig")), true);
  const mc = readFileSync(join(ROOT, "public/downloads/Logic-Super-Intelligence.mobileconfig"), "utf8");
  assert.match(mc, /com\.apple\.webClip\.managed/);
  assert.match(mc, /<string>Logic SI<\/string>/);

  const logicPage = readFileSync(join(ROOT, "src/app/logic/page.tsx"), "utf8");
  assert.match(logicPage, /logic-og-banner\.jpg/);

  const logicLayout = readFileSync(join(ROOT, "src/app/logic/layout.tsx"), "utf8");
  assert.match(logicLayout, /logic-og-banner\.jpg/);

  const dl = readFileSync(join(ROOT, "src/app/(marketing)/downloads/DownloadsClient.tsx"), "utf8");
  assert.match(dl, /Open Anyway/);
  assert.match(dl, /xattr -cr/);
  assert.match(dl, /Android \(\.apk\)/);
  assert.match(dl, /iOS \(\.mobileconfig\)/);
  assert.match(dl, /iOS \(\.ipa\)/);
  assert.match(dl, /Google Play Store &amp; Apple App Store Beta/);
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

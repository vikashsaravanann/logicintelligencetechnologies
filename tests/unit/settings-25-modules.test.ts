import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isWithinQuietHours, DEFAULT_NOTIFICATION_PREFS } from "../../src/lib/notifications/shared.ts";
import { maskIpAddress, detectOsAndDevice } from "../../src/lib/auth/device-info.ts";
import { initialsFromName } from "../../src/components/shared/LogicUserAvatar.tsx";
import { SETTINGS_TABS, TAB_ALIASES, isSettingsTab } from "../../src/app/(portal)/settings/settings-tabs.ts";

const ROOT = process.cwd();

describe("25-Module Settings, Desktop Permissions, Notifications & Animated Avatar Architecture", () => {
  it("Settings taxonomy registers all 25+ modules and aliases cleanly", () => {
    assert.ok(SETTINGS_TABS.length >= 26);
    for (const id of [
      "account",
      "billing",
      "usage",
      "notifications",
      "personal-intelligence",
      "avatar",
      "task",
      "assistants",
      "appearance",
      "voice",
      "browser",
      "capabilities",
      "wellbeing",
      "connectors",
      "code",
      "api-keys",
      "privacy",
      "login-history",
      "import-memory",
      "public-links",
      "privacy-hub",
      "usage-id",
      "support",
      "report",
      "help-hub",
      "help",
      "about",
    ]) {
      assert.ok(isSettingsTab(id), `Expected settings tab ${id} to be registered`);
    }
    assert.equal(TAB_ALIASES["public-keys"], "public-links");
    assert.equal(TAB_ALIASES["user-id"], "usage-id");
    assert.equal(TAB_ALIASES["login"], "login-history");
  });

  it("Quiet Hours calculation respects overnight spans in local timezone", () => {
    const prefs = { ...DEFAULT_NOTIFICATION_PREFS, quiet_hours_enabled: true, quiet_start: "22:00", quiet_end: "08:00", timezone: "Asia/Kolkata" };
    // 23:30 IST == 18:00 UTC
    assert.equal(isWithinQuietHours(prefs, new Date("2026-12-17T18:00:00Z")), true);
    // 14:00 IST == 08:30 UTC
    assert.equal(isWithinQuietHours(prefs, new Date("2026-12-17T08:30:00Z")), false);
  });

  it("Login history masks IPs safely and parses Desktop/Browser agents", () => {
    assert.equal(maskIpAddress("203.0.113.45"), "203.0.113.0/24");
    assert.equal(maskIpAddress("2001:0db8:85a3:0000:0000:8a2e:0370:7334"), "2001:0db8:85a3::/48");
    const mac = detectOsAndDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36");
    assert.equal(mac.osName, "macOS");
    assert.equal(mac.isDesktop, false);
    const desk = detectOsAndDevice("Logic-Super-Intelligence-Tauri/1.0.0 (Macintosh; Mac OS X)");
    assert.equal(desk.isDesktop, true);
  });

  it("Avatar initials helper produces crisp 1-2 character monograms", () => {
    assert.equal(initialsFromName("Vikash Saravanan"), "VS");
    assert.equal(initialsFromName("", "createwithvikash@gmail.com"), "CR");
  });

  it("SQL migration defines strict owner-only RLS across new tables", () => {
    const sql = readFileSync(join(ROOT, "supabase/migrations/20261217040000_settings_desktop_25_modules.sql"), "utf8");
    for (const tbl of [
      "user_notification_preferences",
      "user_notifications",
      "user_tasks",
      "user_login_history",
      "user_public_keys",
      "problem_reports",
    ]) {
      assert.match(sql, new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${tbl}`));
      assert.match(sql, new RegExp(`ALTER TABLE public\\.${tbl} ENABLE ROW LEVEL SECURITY`));
      assert.match(sql, new RegExp(`REVOKE ALL ON public\\.${tbl} FROM anon`));
    }
    assert.match(sql, /auth\.uid\(\)/);
  });

  it("Tauri desktop app wires notification, autostart, tray, and permission settings commands cleanly", () => {
    const cargo = readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/Cargo.toml"), "utf8");
    const caps = readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/capabilities/default.json"), "utf8");
    const mainRs = readFileSync(join(ROOT, "apps/logic-desktop/src-tauri/src/main.rs"), "utf8");
    assert.match(cargo, /tauri-plugin-notification/);
    assert.match(cargo, /tauri-plugin-autostart/);
    assert.match(cargo, /tray-icon/);
    assert.match(caps, /notification:default/);
    assert.match(caps, /autostart:default/);
    assert.match(mainRs, /open_os_permission_settings/);
    assert.match(mainRs, /TrayIconBuilder/);
  });

  it("Admin Support & Command Center wire Problem Reports queue and user notifications", () => {
    const supportPage = readFileSync(join(ROOT, "src/app/admin/support/page.tsx"), "utf8");
    const actionsFile = readFileSync(join(ROOT, "src/app/admin/support/data-request-actions.ts"), "utf8");
    const cmdCenter = readFileSync(join(ROOT, "src/app/admin/command-center/page.tsx"), "utf8");
    assert.match(supportPage, /problem_reports/);
    assert.match(actionsFile, /updateProblemReportStatus/);
    assert.match(actionsFile, /dispatchUserNotification/);
    assert.match(cmdCenter, /openProblemReports/);
  });
});

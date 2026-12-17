"use client";

import { useCallback, useEffect, useState } from "react";
import { BellOff, BellRing, Check, Laptop, MoonStar, Send, ShieldCheck, Trash2, Volume2 } from "lucide-react";
import { Panel, Row, Toggle, ghostButtonClass, inputClass } from "./settings-ui";
import { NotificationEnableButton } from "@/features/logic-ai/NotificationEnableButton";
import {
  fireDesktopOrWebNotification,
  getDesktopAutostart,
  hasTauriRuntime,
  openOsPermissionSettings,
  queryNotificationPermission,
  requestDesktopOrWebNotificationPermission,
  setDesktopAutostart,
  updateDesktopShortcut,
  type PermissionStatusState,
} from "@/features/logic-ai/desktop/useDesktopShell";
import type { LogicPrefs } from "./logic-tabs";
import { useOptionalSettingsStore } from "./settings-store";

export type NotificationPrefsState = {
  desktop_enabled: boolean;
  web_push_enabled: boolean;
  email_enabled: boolean;
  sound_enabled: boolean;
  badge_enabled: boolean;
  ai_completion: boolean;
  scheduled_tasks: boolean;
  billing_quota: boolean;
  support_updates: boolean;
  security_alerts: boolean;
  product_updates: boolean;
  quiet_hours_enabled: boolean;
  quiet_start: string;
  quiet_end: string;
  timezone: string;
  hide_lockscreen_preview?: boolean;
};

type InboxItem = {
  id: string;
  category: string;
  title: string;
  body: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

const SHORTCUT_CHOICES = [
  { id: "CommandOrControl+Shift+L", label: "Cmd / Ctrl + Shift + L (Default)" },
  { id: "CommandOrControl+Alt+L", label: "Cmd / Ctrl + Option / Alt + L" },
  { id: "CommandOrControl+Shift+Space", label: "Cmd / Ctrl + Shift + Space" },
];

export function NotificationsTab({
  initialDesktopPrefs,
}: {
  initialDesktopPrefs?: LogicPrefs["desktop"];
}) {
  const store = useOptionalSettingsStore();
  const [prefs, setPrefs] = useState<NotificationPrefsState | null>(
    () => store?.data.notifications.preferences ?? null,
  );
  const [inbox, setInbox] = useState<InboxItem[]>(() => store?.data.notifications.items ?? []);
  const [unreadCount, setUnreadCount] = useState(() => store?.data.notifications.unreadCount ?? 0);
  const [perm, setPerm] = useState<PermissionStatusState>("default");
  const [isDesktop, setIsDesktop] = useState(false);
  const [autostart, setAutostart] = useState(false);
  const [keepInTray, setKeepInTray] = useState(initialDesktopPrefs?.keepInTray !== false);
  const [shortcut, setShortcut] = useState(initialDesktopPrefs?.globalShortcut ?? "CommandOrControl+Shift+L");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const loadAll = useCallback(async () => {
    const res = await fetch("/api/logic/notifications", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as {
        preferences: NotificationPrefsState;
        notifications: InboxItem[];
        unreadCount: number;
      };
      setPrefs(json.preferences);
      setInbox(json.notifications);
      setUnreadCount(json.unreadCount);
      store?.patchLocal((cur) => ({
        ...cur,
        notifications: {
          preferences: { ...cur.notifications.preferences, ...json.preferences },
          items: json.notifications,
          unreadCount: json.unreadCount,
        },
      }));
    }
  }, [store]);

  useEffect(() => {
    if (!store?.data.notifications.preferences) void loadAll();
    const desk = hasTauriRuntime();
    setIsDesktop(desk);
    void queryNotificationPermission().then(setPerm);
    if (desk) void getDesktopAutostart().then(setAutostart);
  }, [loadAll, store?.data.notifications.preferences]);

  const patch = async (nextPatch: Partial<NotificationPrefsState>) => {
    setPrefs((cur) => (cur ? { ...cur, ...nextPatch } : cur));
    const res = await fetch("/api/logic/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nextPatch),
    });
    setStatusMsg(res.ok ? "Saved" : "Could not save preferences");
    setTimeout(() => setStatusMsg(null), 1800);
  };

  const sendTest = async () => {
    setTesting(true);
    try {
      const res = await fetch("/api/logic/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test" }),
      });
      if (perm !== "granted") {
        const nextPerm = await requestDesktopOrWebNotificationPermission();
        setPerm(nextPerm);
      }
      const fired = await fireDesktopOrWebNotification({
        title: "Logic Super Intelligence — Test Alert",
        body: "Native OS & web notifications are working cleanly.",
        href: "/settings/notifications",
        sound: prefs?.sound_enabled !== false,
      });
      setStatusMsg(
        fired
          ? "Test notification delivered to your screen!"
          : res.ok
            ? "Test alert recorded in your in-app inbox (allow OS notifications above for banner popups)."
            : "Could not dispatch test notification",
      );
      void loadAll();
    } finally {
      setTesting(false);
      setTimeout(() => setStatusMsg(null), 3500);
    }
  };

  const permBadge =
    perm === "granted"
      ? { label: "Allowed", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" }
      : perm === "denied"
        ? { label: "Blocked by OS / Browser", cls: "bg-red-50 text-red-700 border-red-200" }
        : { label: "Not Asked Yet", cls: "bg-amber-50 text-amber-800 border-amber-200" };

  return (
    <div className="space-y-6">
      {/* Soft Pre-Prompt & OS Permission Acceptance Card */}
      <div className="rounded-[26px] border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sky-50 text-[#1565C0]">
                <BellRing className="h-4 w-4" />
              </span>
              <h3 className="text-[16px] font-semibold text-[var(--lit-navy,#0B2545)]">
                {isDesktop ? "macOS / Windows Desktop Permissions" : "Browser & Desktop Notification Status"}
              </h3>
              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${permBadge.cls}`}>
                {permBadge.label}
              </span>
            </div>
            <p className="text-[13.5px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
              Receive instant native notifications when Deep Research finishes, Scheduled Tasks complete, support engineers reply, or new sign-ins occur.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <NotificationEnableButton
              size="hero"
              onStatusChange={(res) => {
                setPerm(res);
                void loadAll();
              }}
            />
            {perm === "denied" && isDesktop ? (
              <button type="button" onClick={() => void openOsPermissionSettings("notifications")} className={ghostButtonClass}>
                Open OS Settings
              </button>
            ) : null}
            <button type="button" disabled={testing} onClick={() => void sendTest()} className={ghostButtonClass}>
              <Send className="h-4 w-4" /> {testing ? "Sending…" : "Send Test Notification"}
            </button>
          </div>
        </div>
        {perm === "denied" && !isDesktop ? (
          <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-[12.5px] text-amber-900">
            Notifications are currently blocked in your browser. Open Browser Site Settings (or Safari Settings → Websites → Notifications) to allow this site.
          </p>
        ) : null}
        {statusMsg ? (
          <p role="status" className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-emerald-700">
            <Check className="h-4 w-4" /> {statusMsg}
          </p>
        ) : null}
      </div>

      {/* Delivery Channels */}
      {prefs ? (
        <>
          <Panel
            title="Delivery channels"
            description="Control where Logic Super Intelligence sends alerts across Desktop, Web, Email, and audio cues."
          >
            <Row label="Desktop OS notifications" hint="Show macOS Notification Center / Windows Action Center alerts when unfocused.">
              <Toggle
                label="Desktop OS notifications"
                checked={prefs.desktop_enabled}
                onChange={(v) => void patch({ desktop_enabled: v })}
              />
            </Row>
            <Row label="Web Push notifications" hint="Allow live browser notifications when working inside /logic on the web.">
              <Toggle
                label="Web Push notifications"
                checked={prefs.web_push_enabled}
                onChange={(v) => void patch({ web_push_enabled: v })}
              />
            </Row>
            <Row label="Email notifications" hint="Receive ticket replies, billing confirmations, and security notices via email.">
              <Toggle
                label="Email notifications"
                checked={prefs.email_enabled}
                onChange={(v) => void patch({ email_enabled: v })}
              />
            </Row>
            <Row label="Notification sound" hint="Play a subtle acoustic chime with non-quiet notifications.">
              <Toggle
                label="Notification sound"
                checked={prefs.sound_enabled}
                onChange={(v) => void patch({ sound_enabled: v })}
              />
            </Row>
            <Row label="Dock / Taskbar badge counter" hint="Display unread count badge on Desktop icon & navigation indicator.">
              <Toggle
                label="Badge counter"
                checked={prefs.badge_enabled}
                onChange={(v) => void patch({ badge_enabled: v })}
              />
            </Row>
            <Row
              label="Hide message preview on lock screen"
              hint="Mask chat titles & response snippets on OS banners and push alerts so only private badges appear."
            >
              <Toggle
                label="Hide message preview on lock screen"
                checked={Boolean(prefs.hide_lockscreen_preview)}
                onChange={(v) => void patch({ hide_lockscreen_preview: v })}
              />
            </Row>
          </Panel>

          {/* 6 Event Categories */}
          <Panel
            title="Event categories"
            description="Choose which events wake you up. Every toggle gates delivery on the server."
          >
            <Row label="AI Response & Deep Research completed" hint="Alert when long Logic Symphony 0.1 or Deep Research runs finish while window is in background.">
              <Toggle
                label="AI completion"
                checked={prefs.ai_completion}
                onChange={(v) => void patch({ ai_completion: v })}
              />
            </Row>
            <Row label="Scheduled Tasks & Custom Assistant runs" hint="Alert when saved tasks finish or pause for approval.">
              <Toggle
                label="Scheduled tasks"
                checked={prefs.scheduled_tasks}
                onChange={(v) => void patch({ scheduled_tasks: v })}
              />
            </Row>
            <Row label="Usage quota & billing alerts" hint="Notify at 50% / 80% token thresholds, receipts, and plan renewals.">
              <Toggle
                label="Quota & billing"
                checked={prefs.billing_quota}
                onChange={(v) => void patch({ billing_quota: v })}
              />
            </Row>
            <Row label="Support tickets & engagement updates" hint="Instant alert when LIT Support or your assigned engineer replies.">
              <Toggle
                label="Support updates"
                checked={prefs.support_updates}
                onChange={(v) => void patch({ support_updates: v })}
              />
            </Row>
            <Row label="Security & new login alerts" hint="Always active for new device sign-ins and API key creation.">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" /> Always On
              </span>
            </Row>
            <Row label="Product updates & release notes" hint="Occasional changelog & newsletter announcements (syncs newsletter opt-in).">
              <Toggle
                label="Product updates"
                checked={prefs.product_updates}
                onChange={(v) => void patch({ product_updates: v })}
              />
            </Row>
          </Panel>

          {/* Quiet Hours (Do Not Disturb) */}
          <Panel
            title="Quiet Hours (Do Not Disturb)"
            description="Silence non-security desktop popups and sounds automatically during rest hours."
          >
            <Row label="Enable Quiet Hours" hint={`Applies to ${prefs.timezone || "Asia/Kolkata"} local time.`}>
              <Toggle
                label="Enable Quiet Hours"
                checked={prefs.quiet_hours_enabled}
                onChange={(v) => void patch({ quiet_hours_enabled: v })}
              />
            </Row>
            <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-2 sm:px-6">
              <div>
                <label htmlFor="quiet-start" className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-[var(--lit-ink,#121826)]">
                  <MoonStar className="h-3.5 w-3.5 text-[#6D4AFF]" /> Start time
                </label>
                <input
                  id="quiet-start"
                  type="time"
                  value={prefs.quiet_start}
                  onChange={(e) => void patch({ quiet_start: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="quiet-end" className="mb-1 flex items-center gap-1.5 text-[13px] font-medium text-[var(--lit-ink,#121826)]">
                  <Volume2 className="h-3.5 w-3.5 text-sky-600" /> Resume time
                </label>
                <input
                  id="quiet-end"
                  type="time"
                  value={prefs.quiet_end}
                  onChange={(e) => void patch({ quiet_end: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>
          </Panel>

          {/* Desktop App Native Controls (Visible on Desktop Runtime + Previewable on Web) */}
          <Panel
            title="Desktop App Behavior (macOS & Windows)"
            description={isDesktop ? "Connected live to the Logic Super Intelligence Desktop App." : "Configured here and automatically synced whenever you launch the macOS .dmg or Windows .exe app."}
          >
            <Row label="Launch at Login" hint="Start Logic Super Intelligence automatically when your computer turns on.">
              <Toggle
                label="Launch at Login"
                checked={autostart}
                onChange={(v) => {
                  setAutostart(v);
                  if (isDesktop) void setDesktopAutostart(v);
                  void fetch("/api/logic/prefs", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ desktop: { launchAtLogin: v } }),
                  });
                }}
              />
            </Row>
            <Row label="Keep running in Menu Bar / System Tray" hint="Hide window instead of quitting so global quick-launch stays instant.">
              <Toggle
                label="System Tray"
                checked={keepInTray}
                onChange={(v) => {
                  setKeepInTray(v);
                  void fetch("/api/logic/prefs", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ desktop: { keepInTray: v } }),
                  });
                }}
              />
            </Row>
            <Row label="Global Quick-Launch Shortcut" hint="Summon or hide Logic SI from any application.">
              <select
                value={shortcut}
                aria-label="Global quick-launch shortcut"
                onChange={(e) => {
                  const val = e.target.value;
                  setShortcut(val);
                  if (isDesktop) void updateDesktopShortcut(val);
                  void fetch("/api/logic/prefs", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ desktop: { globalShortcut: val } }),
                  });
                }}
                className={`${inputClass} w-full sm:w-64`}
              >
                {SHORTCUT_CHOICES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </Row>
          </Panel>

          {/* Recent Notifications Inbox */}
          <Panel
            title={`Recent alerts (${unreadCount} unread)`}
            footer={
              inbox.length > 0 ? (
                <div className="flex flex-wrap justify-end gap-2">
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        void fetch("/api/logic/notifications", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "mark_read" }),
                        }).then(() => void loadAll());
                      }}
                      className={ghostButtonClass}
                    >
                      Mark all read
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      void fetch("/api/logic/notifications?all=1", {
                        method: "DELETE",
                      }).then(() => void loadAll());
                    }}
                    className={`${ghostButtonClass} text-red-600 dark:text-red-400`}
                  >
                    <Trash2 className="mr-1 inline h-3.5 w-3.5" />
                    Delete all
                  </button>
                </div>
              ) : undefined
            }
          >
            {inbox.length === 0 ? (
              <div className="flex items-center gap-2.5 px-5 py-5 text-[13.5px] text-[var(--lit-text-muted,#52677C)] sm:px-6">
                <BellOff className="h-4 w-4 shrink-0" />
                <span>No alerts yet. Click Send Test Notification above to verify live delivery.</span>
              </div>
            ) : (
              inbox.slice(0, 8).map((n) => (
                <div key={n.id} className="flex items-start justify-between gap-3 px-5 py-3.5 sm:px-6">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {!n.read_at ? <span className="h-2 w-2 shrink-0 rounded-full bg-[#1565C0]" /> : null}
                      <p className="truncate text-[13.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{n.title}</p>
                    </div>
                    <p className="mt-0.5 text-[12.5px] text-[var(--lit-text-muted,#52677C)]">{n.body}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--lit-text-muted,#52677C)]">
                      <Laptop className="h-3 w-3" />
                      {new Date(n.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void fetch(`/api/logic/notifications?id=${encodeURIComponent(n.id)}`, {
                          method: "DELETE",
                        }).then(() => void loadAll());
                      }}
                      aria-label={`Delete notification ${n.title}`}
                      className="grid h-7 w-7 place-items-center rounded-full text-[var(--lit-text-muted)] hover:bg-red-500/15 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </Panel>
        </>
      ) : null}
    </div>
  );
}

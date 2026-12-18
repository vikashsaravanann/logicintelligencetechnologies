"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getClientSupabase } from "@/lib/supabase/client";

type TauriPluginUnsub = (() => unknown) | { unregister?: () => unknown };

function invokeSafeUnsub(handle: TauriPluginUnsub | null | undefined) {
  if (!handle) return;
  try {
    if (typeof handle === "function") {
      void handle();
    } else if (typeof handle === "object" && typeof handle.unregister === "function") {
      void handle.unregister();
    }
  } catch {
    /* ignore teardown errors in WebView */
  }
}

const DESKTOP_FLAG_KEY = "logic_desktop_shell_v1";
const APP_FLAG_KEY = "logic_installed_app_v1";
export const ONBOARDED_KEY = "logic_desktop_onboarded_v2";
export const MOBILE_ONBOARDED_KEY = "logic_mobile_onboarded_v1";

export type InstalledAppRuntimeSignals = {
  hasTauri: boolean;
  isCapacitorNative: boolean;
  search: string;
  displayModeStandalone: boolean;
  navigatorStandalone: boolean;
  sessionFlag: boolean;
};

type TauriInternals = {
  invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
};

export function hasTauriRuntime(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    (window as unknown as { __TAURI_INTERNALS__?: TauriInternals; __TAURI__?: unknown }).__TAURI_INTERNALS__ ||
      (window as unknown as { __TAURI__?: unknown }).__TAURI__,
  );
}

export function isCapacitorNative(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap?.isNativePlatform?.());
}

export function isInstalledAppRuntimeFromSignals(signals: InstalledAppRuntimeSignals): boolean {
  if (signals.hasTauri || signals.isCapacitorNative) return true;
  const sp = new URLSearchParams(signals.search);
  if (
    sp.get("desktop") === "1" ||
    sp.get("mobile_app") === "1" ||
    sp.get("source") === "ios-app" ||
    sp.get("source") === "ios-profile" ||
    sp.get("source") === "home-screen"
  ) {
    return true;
  }
  return signals.displayModeStandalone || signals.navigatorStandalone || signals.sessionFlag;
}

/**
 * Single source of truth for Installed App detection.
 * Returns TRUE strictly only for installed Desktop (.dmg/.exe), Capacitor Mobile (.apk/.ipa),
 * or installed Standalone Home-Screen Apps. Strictly FALSE for regular web browsers.
 */
export function isInstalledAppRuntime(): boolean {
  if (typeof window === "undefined") return false;
  let sessionFlag = false;
  try {
    sessionFlag = sessionStorage.getItem(APP_FLAG_KEY) === "1";
  } catch {
    // Storage can be unavailable in private browsing; runtime signals still work.
  }
  const search = window.location.search;
  if (isInstalledAppRuntimeFromSignals({ hasTauri: false, isCapacitorNative: false, search, displayModeStandalone: false, navigatorStandalone: false, sessionFlag })) {
    try {
      sessionStorage.setItem(APP_FLAG_KEY, "1");
    } catch {
      // The explicit app marker remains sufficient for this document.
    }
    return true;
  }
  return isInstalledAppRuntimeFromSignals({
    hasTauri: hasTauriRuntime(),
    isCapacitorNative: isCapacitorNative(),
    search,
    displayModeStandalone: Boolean(window.matchMedia?.("(display-mode: standalone)").matches),
    navigatorStandalone: Boolean((window.navigator as unknown as { standalone?: boolean }).standalone),
    sessionFlag,
  });
}

export function readMobileOnboarded(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(MOBILE_ONBOARDED_KEY) === "true";
  } catch {
    return false;
  }
}

export function markMobileOnboarded(value = true): void {
  if (typeof window === "undefined") return;
  try {
    if (value) {
      localStorage.setItem(MOBILE_ONBOARDED_KEY, "true");
      void fetch("/api/logic/prefs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appOnboardedAt: new Date().toISOString() }),
      }).catch(() => undefined);
    } else {
      localStorage.removeItem(MOBILE_ONBOARDED_KEY);
    }
  } catch {
    /* ignore */
  }
}

export async function triggerDesktopHaptic(pattern: "generic" | "alignment" | "level_change" = "generic"): Promise<void> {
  const invoke = tauriInvoke();
  if (invoke) {
    await invoke("trigger_haptic", { pattern }).catch(() => undefined);
  }
}

export function isDesktopClient(desktopParam = false): boolean {
  if (desktopParam) return true;
  if (hasTauriRuntime()) return true;
  if (typeof window === "undefined") return false;
  try {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("desktop") === "1") {
      sessionStorage.setItem(DESKTOP_FLAG_KEY, "1");
      return true;
    }
    return sessionStorage.getItem(DESKTOP_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

export function readDesktopOnboarded(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(ONBOARDED_KEY) === "true";
  } catch {
    return false;
  }
}

export function markDesktopOnboarded(value = true): void {
  if (typeof window === "undefined") return;
  try {
    if (value) {
      localStorage.setItem(ONBOARDED_KEY, "true");
      void fetch("/api/logic/prefs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appOnboardedAt: new Date().toISOString() }),
      }).catch(() => undefined);
    } else {
      localStorage.removeItem(ONBOARDED_KEY);
    }
  } catch {
    /* ignore storage failures */
  }
}

/** Open an OAuth URL securely in the system browser (Tauri Shell / Capacitor Browser / Web redirect). */
export async function openDesktopExternalUrl(url: string): Promise<void> {
  if (typeof window === "undefined") return;
  const cap = (
    window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        Plugins?: { Browser?: { open?: (opts: { url: string; presentationStyle?: string }) => Promise<void> } };
      };
    }
  ).Capacitor;
  if (cap?.isNativePlatform?.() && cap.Plugins?.Browser?.open) {
    try {
      await cap.Plugins.Browser.open({ url, presentationStyle: "popover" });
      return;
    } catch {
      /* fallback below */
    }
  }
  const internals = (window as unknown as { __TAURI_INTERNALS__?: TauriInternals }).__TAURI_INTERNALS__;
  if (internals?.invoke) {
    try {
      await internals.invoke("plugin:shell|open", { path: url });
      return;
    } catch {
      /* fallback to browser navigation */
    }
  }
  window.location.href = url;
}

/**
 * Canonical Website-Only Subscription & Plans router:
 * - Inside native Desktop (.dmg/.exe) & Mobile (iOS/Android) shells, launches the canonical
 *   Website Plans page in the system browser so Cashfree & Billing always run exclusively on Web.
 * - On Web browsers, navigates directly on the Website platform.
 */
export function useOpenWebsitePlans(): (planId?: string | null) => void {
  const router = useRouter();
  return useCallback(
    (planId?: string | null) => {
      if (typeof window === "undefined") return;
      const suffix = planId ? `?plan=${encodeURIComponent(planId)}` : "";
      const relativePath = `/logic/plans${suffix}`;
      const isLocalHost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
      const websiteOrigin = isLocalHost
        ? window.location.origin
        : "https://www.logicintelligencetechnologies.in";
      if (hasTauriRuntime() || isCapacitorNative()) {
        void openDesktopExternalUrl(`${websiteOrigin}${relativePath}`);
        return;
      }
      router.push(relativePath);
    },
    [router],
  );
}

export type PermissionStatusState = "granted" | "denied" | "default";

const SOFT_NOTIF_DISMISSED_KEY = "logic_notif_soft_dismissed_v1";

function tauriInvoke(): ((cmd: string, args?: Record<string, unknown>) => Promise<unknown>) | null {
  if (typeof window === "undefined") return null;
  const internals = (window as unknown as { __TAURI_INTERNALS__?: TauriInternals }).__TAURI_INTERNALS__;
  return internals?.invoke ?? null;
}

export function readNotificationSoftDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(SOFT_NOTIF_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function markNotificationSoftDismissed(dismissed = true): void {
  if (typeof window === "undefined") return;
  try {
    if (dismissed) localStorage.setItem(SOFT_NOTIF_DISMISSED_KEY, "1");
    else localStorage.removeItem(SOFT_NOTIF_DISMISSED_KEY);
  } catch {
    /* ignore */
  }
}

export async function queryNotificationPermission(): Promise<PermissionStatusState> {
  if (typeof window === "undefined") return "default";
  const invoke = tauriInvoke();
  if (invoke) {
    try {
      const granted = await invoke("plugin:notification|is_permission_granted");
      if (granted === true) return "granted";
      if (granted === false) return "default";
    } catch {
      /* fallback to browser API */
    }
  }
  if ("Notification" in window) {
    return Notification.permission as PermissionStatusState;
  }
  return "default";
}

export async function requestDesktopOrWebNotificationPermission(): Promise<PermissionStatusState> {
  if (typeof window === "undefined") return "default";
  const invoke = tauriInvoke();
  if (invoke) {
    try {
      const res = await invoke("plugin:notification|request_permission");
      if (res === "granted" || res === "denied" || res === "default") return res;
    } catch {
      /* fallback to browser Notification API */
    }
  }
  if ("Notification" in window) {
    try {
      const res = await Notification.requestPermission();
      return res as PermissionStatusState;
    } catch {
      return "denied";
    }
  }
  return "default";
}

export async function focusDesktopWindow(): Promise<void> {
  const invoke = tauriInvoke();
  if (invoke) {
    await invoke("focus_main_window").catch(() => undefined);
  } else if (typeof window !== "undefined") {
    window.focus();
  }
}

export async function openOsPermissionSettings(kind: "notifications" | "microphone"): Promise<void> {
  const invoke = tauriInvoke();
  if (invoke) {
    await invoke("open_os_permission_settings", { kind }).catch(() => undefined);
  }
}

export async function fireDesktopOrWebNotification(opts: {
  title: string;
  body: string;
  href?: string | null;
  sound?: boolean;
  onNavigate?: (href: string) => void;
}): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const invoke = tauriInvoke();
  if (invoke) {
    try {
      const granted = await queryNotificationPermission();
      if (granted !== "granted") return false;
      await invoke("plugin:notification|notify", {
        options: {
          title: opts.title,
          body: opts.body,
          sound: opts.sound === false ? undefined : "default",
          extra: opts.href ? { href: opts.href } : undefined,
        },
      });
      return true;
    } catch {
      /* fallback to web notification */
    }
  }
  const cap = (
    window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        Plugins?: {
          LocalNotifications?: {
            schedule?: (opts: {
              notifications: Array<{ id: number; title: string; body: string; extra?: Record<string, unknown> }>;
            }) => Promise<unknown>;
          };
        };
      };
    }
  ).Capacitor;
  if (cap?.isNativePlatform?.() && cap.Plugins?.LocalNotifications?.schedule) {
    try {
      await cap.Plugins.LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 1_000_000),
            title: opts.title,
            body: opts.body,
            extra: opts.href ? { href: opts.href } : undefined,
          },
        ],
      });
      return true;
    } catch {
      /* fallback to web notification */
    }
  }
  if ("Notification" in window && Notification.permission === "granted") {
    try {
      const n = new Notification(opts.title, {
        body: opts.body,
        icon: "/logic-app/icon-192.png",
        silent: opts.sound === false,
      });
      n.onclick = () => {
        window.focus();
        if (opts.href && opts.onNavigate) opts.onNavigate(opts.href);
        n.close();
      };
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export async function registerServiceWorkerPush(): Promise<{ ok: boolean; reason?: string }> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { ok: false, reason: "unsupported" };
  }
  try {
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    const res = await fetch("/api/logic/notifications/push-subscribe", { cache: "no-store" });
    if (!res.ok) return { ok: false, reason: "auth" };
    const { vapidPublicKey } = (await res.json()) as { vapidPublicKey?: string | null };
    if (!vapidPublicKey) return { ok: false, reason: "no_vapid" };

    const padded = vapidPublicKey.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (vapidPublicKey.length % 4)) % 4);
    const raw = atob(padded);
    const appKey = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i += 1) appKey[i] = raw.charCodeAt(i);

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: appKey });
    }
    const json = sub.toJSON();
    await fetch("/api/logic/notifications/push-subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platform: "web_push",
        endpointOrToken: sub.endpoint,
        subscription: json,
        deviceLabel: navigator.platform || "Web Browser",
      }),
    });
    return { ok: true };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

export function setAppBadgeCount(count: number): void {
  if (typeof navigator === "undefined") return;
  const nav = navigator as Navigator & {
    setAppBadge?: (contents?: number) => Promise<void>;
    clearAppBadge?: () => Promise<void>;
  };
  if (count > 0 && nav.setAppBadge) {
    void nav.setAppBadge(count).catch(() => undefined);
  } else if (count <= 0 && nav.clearAppBadge) {
    void nav.clearAppBadge().catch(() => undefined);
  }
}

export async function getDesktopAutostart(): Promise<boolean> {
  const invoke = tauriInvoke();
  if (!invoke) return false;
  try {
    return (await invoke("plugin:autostart|is_enabled")) === true;
  } catch {
    return false;
  }
}

export async function setDesktopAutostart(enabled: boolean): Promise<boolean> {
  const invoke = tauriInvoke();
  if (!invoke) return false;
  try {
    await invoke(enabled ? "plugin:autostart|enable" : "plugin:autostart|disable");
    return true;
  } catch {
    return false;
  }
}

export async function updateDesktopShortcut(shortcut: string): Promise<boolean> {
  const invoke = tauriInvoke();
  if (!invoke) return false;
  try {
    await invoke("update_global_shortcut", { shortcut });
    return true;
  } catch {
    return false;
  }
}

/** Listen for native tray menu events or desktop notification click actions. */
export function useDesktopEventBridge(handlers: {
  onNavigate?: (href: string) => void;
  onTrayAction?: (action: string) => void;
}) {
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    let disposed = false;
    const tauri = (
      window as unknown as {
        __TAURI__?: {
          event?: {
            listen: (name: string, cb: (e: { payload: unknown }) => void) => Promise<TauriPluginUnsub>;
          };
          notification?: {
            onAction?: (
              cb: (event: { notification?: { extra?: { href?: string } } }) => void,
            ) => Promise<TauriPluginUnsub>;
          };
        };
      }
    ).__TAURI__;

    const cleanups: Array<() => void> = [];
    if (tauri?.event?.listen) {
      void tauri.event
        .listen("desktop://tray-action", (ev) => {
          if (typeof ev.payload === "string") handlersRef.current.onTrayAction?.(ev.payload);
        })
        .then((handle) => {
          if (disposed) invokeSafeUnsub(handle);
          else cleanups.push(() => invokeSafeUnsub(handle));
        })
        .catch(() => undefined);
    }
    if (tauri?.notification?.onAction) {
      void tauri.notification
        .onAction((ev) => {
          void focusDesktopWindow();
          const href = ev?.notification?.extra?.href;
          if (href) handlersRef.current.onNavigate?.(href);
        })
        .then((handle) => {
          if (disposed) invokeSafeUnsub(handle);
          else cleanups.push(() => invokeSafeUnsub(handle));
        })
        .catch(() => undefined);
    }

    return () => {
      disposed = true;
      for (const fn of cleanups) fn();
    };
  }, []);
}

export function generateOAuthState(): string {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`.padEnd(24, "0");
}

export async function startDesktopLoopbackOAuthListener(state: string): Promise<number | null> {
  const invoke = tauriInvoke();
  if (!invoke) return null;
  try {
    const port = await invoke("start_oauth_loopback_listener", { state });
    return typeof port === "number" && port >= 1024 ? port : null;
  } catch {
    return null;
  }
}

export async function cancelDesktopLoopbackOAuthListener(): Promise<void> {
  const invoke = tauriInvoke();
  if (invoke) {
    await invoke("cancel_oauth_loopback_listener").catch(() => undefined);
  }
}

export async function exchangeDesktopTicketAndHydrateSession(ticket: string): Promise<{
  ok: boolean;
  displayName?: string;
  error?: string;
}> {
  try {
    const res = await fetch("/api/auth/desktop/exchange", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticket }),
    });
    const json = (await res.json().catch(() => null)) as {
      access_token?: string;
      refresh_token?: string;
      user?: { full_name?: string; email?: string };
      error?: string;
    } | null;

    if (!res.ok || !json?.access_token || !json?.refresh_token) {
      return { ok: false, error: json?.error || "Could not complete desktop sign-in." };
    }

    const supabase = getClientSupabase();
    const { data, error } = await supabase.auth.setSession({
      access_token: json.access_token,
      refresh_token: json.refresh_token,
    });
    if (error || !data.session?.user) {
      return { ok: false, error: error?.message || "Failed to store session." };
    }

    // Explicitly verify WebView session persistence before entering workspace
    const { data: verified } = await supabase.auth.getSession();
    if (!verified.session?.user) {
      return { ok: false, error: "Desktop session could not be persisted. Please retry." };
    }

    const displayName =
      json.user?.full_name ||
      (verified.session.user.user_metadata?.full_name as string | undefined) ||
      verified.session.user.email?.split("@")[0] ||
      "there";
    return { ok: true, displayName };
  } catch {
    return { ok: false, error: "Network error completing sign-in." };
  }
}

/**
 * Listen for RFC 8252 loopback OAuth tickets (`desktop://oauth-ticket`) and `logic-si://`
 * deep-link callbacks (`?ticket=...` or legacy token/code) forwarded from Tauri Rust.
 */
export function useDesktopOAuthDeepLink(
  onAuthenticated: (name: string) => void,
  opts?: {
    expectedStateRef?: React.MutableRefObject<string | null>;
    onError?: (message: string) => void;
  },
) {
  const [deepLinkBusy, setDeepLinkBusy] = useState(false);
  const onAuthRef = useRef(onAuthenticated);
  const optsRef = useRef(opts);
  useEffect(() => {
    onAuthRef.current = onAuthenticated;
    optsRef.current = opts;
  });

  const completeWithTicket = useCallback(async (ticket: string, state?: string | null) => {
    const currentOpts = optsRef.current;
    if (currentOpts?.expectedStateRef?.current && state && state !== currentOpts.expectedStateRef.current) {
      currentOpts.onError?.("OAuth state verification failed. Please retry.");
      return;
    }
    setDeepLinkBusy(true);
    try {
      const result = await exchangeDesktopTicketAndHydrateSession(ticket);
      if (result.ok && result.displayName) {
        onAuthRef.current(result.displayName);
      } else {
        optsRef.current?.onError?.(result.error || "Sign-in could not be verified.");
      }
    } finally {
      setDeepLinkBusy(false);
    }
  }, []);

  const handleDeepLinkUrl = useCallback(
    async (rawUrl: string) => {
      if (!rawUrl || !rawUrl.startsWith("logic-si://")) return;
      setDeepLinkBusy(true);
      try {
        const normalized = rawUrl.replace(/^logic-si:\/\//, "https://desktop.local/");
        const parsed = new URL(normalized);
        const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ""));
        const ticket = parsed.searchParams.get("ticket");
        const state = parsed.searchParams.get("state");

        if (ticket) {
          await completeWithTicket(ticket, state);
          return;
        }

        const accessToken = parsed.searchParams.get("access_token") || hashParams.get("access_token");
        const refreshToken = parsed.searchParams.get("refresh_token") || hashParams.get("refresh_token");
        const code = parsed.searchParams.get("code");

        const supabase = getClientSupabase();
        if (accessToken && refreshToken) {
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!error && data.session?.user) {
            const { data: verified } = await supabase.auth.getSession();
            if (verified.session?.user) {
              const name =
                (verified.session.user.user_metadata?.full_name as string | undefined) ||
                verified.session.user.email?.split("@")[0] ||
                "there";
              onAuthRef.current(name);
              return;
            }
          }
        } else if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error && data.session?.user) {
            const name =
              (data.session.user.user_metadata?.full_name as string | undefined) ||
              data.session.user.email?.split("@")[0] ||
              "there";
            onAuthRef.current(name);
          }
        }
      } finally {
        setDeepLinkBusy(false);
      }
    },
    [completeWithTicket],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onCustom = (ev: Event) => {
      const url = (ev as CustomEvent<string>).detail;
      if (typeof url === "string") void handleDeepLinkUrl(url);
    };
    window.addEventListener("desktop://deep-link", onCustom);

    let disposed = false;
    const cleanups: Array<() => void> = [];
    const tauriEvent = (
      window as unknown as {
        __TAURI__?: {
          event?: {
            listen: <T = unknown>(
              name: string,
              cb: (e: { payload: T }) => void,
            ) => Promise<TauriPluginUnsub>;
          };
        };
      }
    ).__TAURI__?.event;

    if (tauriEvent?.listen) {
      void tauriEvent
        .listen<string>("desktop://deep-link", (ev) => {
          if (typeof ev.payload === "string") void handleDeepLinkUrl(ev.payload);
        })
        .then((handle) => {
          if (disposed) invokeSafeUnsub(handle);
          else cleanups.push(() => invokeSafeUnsub(handle));
        })
        .catch(() => undefined);

      void tauriEvent
        .listen<{ ticket?: string; state?: string }>("desktop://oauth-ticket", (ev) => {
          if (ev.payload?.ticket) {
            void completeWithTicket(ev.payload.ticket, ev.payload.state ?? null);
          }
        })
        .then((handle) => {
          if (disposed) invokeSafeUnsub(handle);
          else cleanups.push(() => invokeSafeUnsub(handle));
        })
        .catch(() => undefined);
    }

    // Native Mobile (Capacitor iOS/Android) custom-scheme OAuth deep-link listener
    const cap = (
      window as unknown as {
        Capacitor?: {
          isNativePlatform?: () => boolean;
          Plugins?: {
            App?: {
              addListener?: (
                ev: "appUrlOpen",
                cb: (data: { url: string }) => void,
              ) => Promise<{ remove: () => Promise<void> }>;
            };
            Browser?: { close?: () => Promise<void> };
          };
        };
      }
    ).Capacitor;
    if (cap?.isNativePlatform?.() && cap.Plugins?.App?.addListener) {
      void cap.Plugins.App.addListener("appUrlOpen", (data) => {
        if (data?.url && data.url.startsWith("logic-si://")) {
          void cap.Plugins?.Browser?.close?.().catch(() => undefined);
          void handleDeepLinkUrl(data.url);
        }
      })
        .then((listener) => {
          if (disposed) void listener.remove().catch(() => undefined);
          else cleanups.push(() => void listener.remove().catch(() => undefined));
        })
        .catch(() => undefined);
    }

    return () => {
      disposed = true;
      window.removeEventListener("desktop://deep-link", onCustom);
      for (const fn of cleanups) fn();
    };
  }, [completeWithTicket, handleDeepLinkUrl]);

  return { deepLinkBusy };
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { getClientSupabase } from "@/lib/supabase/client";

const DESKTOP_FLAG_KEY = "logic_desktop_shell_v1";
export const ONBOARDED_KEY = "logic_desktop_onboarded_v1";

type TauriInternals = {
  invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
};

export function hasTauriRuntime(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean((window as unknown as { __TAURI_INTERNALS__?: TauriInternals }).__TAURI_INTERNALS__);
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
    if (value) localStorage.setItem(ONBOARDED_KEY, "true");
    else localStorage.removeItem(ONBOARDED_KEY);
  } catch {
    /* ignore storage failures */
  }
}

/** Open an OAuth URL securely in the system browser when inside Tauri, or redirect cleanly in web fallback. */
export async function openDesktopExternalUrl(url: string): Promise<void> {
  if (typeof window === "undefined") return;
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
  useEffect(() => {
    if (typeof window === "undefined") return;
    const tauri = (
      window as unknown as {
        __TAURI__?: {
          event?: {
            listen: (name: string, cb: (e: { payload: unknown }) => void) => Promise<() => void>;
          };
          notification?: {
            onAction?: (cb: (event: { notification?: { extra?: { href?: string } } }) => void) => Promise<() => void>;
          };
        };
      }
    ).__TAURI__;

    const cleanups: Array<() => void> = [];
    if (tauri?.event?.listen && handlers.onTrayAction) {
      void tauri.event
        .listen("desktop://tray-action", (ev) => {
          if (typeof ev.payload === "string") handlers.onTrayAction?.(ev.payload);
        })
        .then((fn) => cleanups.push(fn))
        .catch(() => undefined);
    }
    if (tauri?.notification?.onAction && handlers.onNavigate) {
      void tauri.notification
        .onAction((ev) => {
          void focusDesktopWindow();
          const href = ev?.notification?.extra?.href;
          if (href) handlers.onNavigate?.(href);
        })
        .then((fn) => cleanups.push(fn))
        .catch(() => undefined);
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [handlers]);
}

/**
 * Listen for `logic-si://auth/callback?access_token=...&refresh_token=...` or `?code=...`
 * deep-link deliveries forwarded from Tauri Rust (`desktop://deep-link`).
 */
export function useDesktopOAuthDeepLink(onAuthenticated: (name: string) => void) {
  const [deepLinkBusy, setDeepLinkBusy] = useState(false);

  const handleDeepLinkUrl = useCallback(
    async (rawUrl: string) => {
      if (!rawUrl || !rawUrl.startsWith("logic-si://")) return;
      setDeepLinkBusy(true);
      try {
        const normalized = rawUrl.replace(/^logic-si:\/\//, "https://desktop.local/");
        const parsed = new URL(normalized);
        const hashParams = new URLSearchParams(parsed.hash.replace(/^#/, ""));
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
            const name =
              (data.session.user.user_metadata?.full_name as string | undefined) ||
              data.session.user.email?.split("@")[0] ||
              "there";
            onAuthenticated(name);
            return;
          }
        } else if (code) {
          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error && data.session?.user) {
            const name =
              (data.session.user.user_metadata?.full_name as string | undefined) ||
              data.session.user.email?.split("@")[0] ||
              "there";
            onAuthenticated(name);
          }
        }
      } finally {
        setDeepLinkBusy(false);
      }
    },
    [onAuthenticated],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onCustom = (ev: Event) => {
      const url = (ev as CustomEvent<string>).detail;
      if (typeof url === "string") void handleDeepLinkUrl(url);
    };
    window.addEventListener("desktop://deep-link", onCustom);

    let unlisten: (() => void) | undefined;
    const tauriEvent = (
      window as unknown as {
        __TAURI_INTERNALS__?: {
          metadata?: unknown;
        };
        __TAURI__?: {
          event?: {
            listen: (name: string, cb: (e: { payload: string }) => void) => Promise<() => void>;
          };
        };
      }
    ).__TAURI__?.event;

    if (tauriEvent?.listen) {
      void tauriEvent.listen("desktop://deep-link", (ev) => {
        if (typeof ev.payload === "string") void handleDeepLinkUrl(ev.payload);
      }).then((fn) => {
        unlisten = fn;
      });
    }

    return () => {
      window.removeEventListener("desktop://deep-link", onCustom);
      if (unlisten) unlisten();
    };
  }, [handleDeepLinkUrl]);

  return { deepLinkBusy };
}

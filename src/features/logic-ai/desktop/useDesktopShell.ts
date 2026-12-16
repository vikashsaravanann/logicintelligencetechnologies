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

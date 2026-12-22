"use client";

import { createThemeOwners } from "./theme-owners";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { UserSettings } from "@/config/logic-ai";

export type LogicThemeMode = "system" | "light" | "dark";
export type ContextWindowMode = "400k" | "1m";

const THEME_KEY = "logic:theme";
const APPEARANCE_KEY = "logic:appearance";
const CONTEXT_KEY = "logic:contextWindow";
const SYNC_EVENT = "logic:prefs-sync";

export type SyncedPrefs = {
  theme?: LogicThemeMode;
  appearance?: Partial<UserSettings["appearance"]>;
  contextWindow?: ContextWindowMode;
};

export function readStoredTheme(): LogicThemeMode | null {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "system" || v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

export function readStoredAppearance(): Partial<UserSettings["appearance"]> | null {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY);
    return raw ? (JSON.parse(raw) as Partial<UserSettings["appearance"]>) : null;
  } catch {
    return null;
  }
}

export function readStoredContextWindow(): ContextWindowMode | null {
  try {
    const v = localStorage.getItem(CONTEXT_KEY);
    return v === "400k" || v === "1m" ? v : null;
  } catch {
    return null;
  }
}

export function broadcastLogicPrefs(patch: SyncedPrefs): void {
  try {
    if (patch.theme) localStorage.setItem(THEME_KEY, patch.theme);
    if (patch.appearance) {
      const prev = readStoredAppearance() ?? {};
      localStorage.setItem(APPEARANCE_KEY, JSON.stringify({ ...prev, ...patch.appearance }));
    }
    if (patch.contextWindow) localStorage.setItem(CONTEXT_KEY, patch.contextWindow);
    window.dispatchEvent(new CustomEvent<SyncedPrefs>(SYNC_EVENT, { detail: patch }));
  } catch {
    /* ignore storage errors */
  }
}

export function resolveLogicTheme(mode: LogicThemeMode, systemDark: boolean): "light" | "dark" {
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  return systemDark ? "dark" : "light";
}

export function capacitorStatusBarStyle(resolved: "light" | "dark"): "LIGHT" | "DARK" {
  return resolved === "dark" ? "LIGHT" : "DARK";
}

export function useLogicTheme(initialMode: LogicThemeMode = "system"): {
  mode: LogicThemeMode;
  resolved: "light" | "dark";
  setMode: (m: LogicThemeMode) => void;
} {
  // Start from the server value; the saved theme is applied in the layout effect below
  // (reading it here would leave the server-rendered theme on screen after hydration).
  const [mode, setMode] = useState<LogicThemeMode>(initialMode);
  const [systemDark, setSystemDark] = useState(false);

  useLayoutEffect(() => {
    const stored = readStoredTheme();
    if (stored) setMode(stored);
    else if (initialMode) setMode(initialMode);
  }, [initialMode]);

  useLayoutEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onSync = (e: Event) => {
      const detail = (e as CustomEvent<SyncedPrefs>).detail;
      if (detail?.theme) setMode(detail.theme);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_KEY && (e.newValue === "system" || e.newValue === "light" || e.newValue === "dark")) {
        setMode(e.newValue);
      }
    };
    window.addEventListener(SYNC_EVENT, onSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SYNC_EVENT, onSync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const resolved = resolveLogicTheme(mode, systemDark);
  const updateMode = useCallback((m: LogicThemeMode) => {
    setMode(m);
    broadcastLogicPrefs({ theme: m });
  }, []);

  return { mode, resolved, setMode: updateMode };
}

/**
 * Synchronizes <html>, <body>, <meta name="theme-color">, Tailwind `.dark`,
 * and native Capacitor StatusBar so the iOS notch / Dynamic Island strip and
 * system chrome match Light (#FFFFFF) or Dark (#000000) seamlessly everywhere.
 */
const pageThemeOwners = createThemeOwners();

/** The public site's own choice (next-themes stores it under "theme"); light by default. */
function siteTheme(): "light" | "dark" {
  try {
    return localStorage.getItem("theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function applyPageTheme(): void {
  const owned = pageThemeOwners.size > 0;
  const theme = pageThemeOwners.current(siteTheme());
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  // Pop-ups render outside their page's themed wrapper; mark the root so they match it.
  if (owned) root.setAttribute("data-logic-theme", theme);
  else root.removeAttribute("data-logic-theme");
  root.style.colorScheme = theme;
  const bg = owned ? (theme === "dark" ? "#000000" : "#FFFFFF") : "";
  root.style.backgroundColor = bg;
  document.body.style.backgroundColor = bg;
  let metas = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
  if (!metas.length && owned) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
    metas = [meta];
  }
  for (const m of metas) m.content = theme === "dark" ? "#000000" : "#FFFFFF";
  const cap = (
    window as unknown as {
      Capacitor?: {
        isNativePlatform?: () => boolean;
        Plugins?: {
          StatusBar?: {
            setStyle?: (opts: { style: "DARK" | "LIGHT" }) => Promise<void>;
            setBackgroundColor?: (opts: { color: string }) => Promise<void>;
          };
        };
      };
    }
  ).Capacitor;
  if (cap?.isNativePlatform?.() && cap.Plugins?.StatusBar) {
    void Promise.resolve(cap.Plugins.StatusBar.setStyle?.({ style: capacitorStatusBarStyle(theme) })).catch(() => undefined);
    void Promise.resolve(cap.Plugins.StatusBar.setBackgroundColor?.({ color: theme === "dark" ? "#000000" : "#FFFFFF" })).catch(() => undefined);
  }
}

/**
 * Puts the whole page (<html> "dark" class, background, theme-color meta and the
 * native status bar) in this component's theme while it is mounted. When the
 * last such component closes, the page returns to the site's own theme, so
 * closing them in any order can never leave the page stuck in dark mode.
 */
export function useSyncDocumentTheme(resolved: "light" | "dark"): void {
  const owner = useRef<symbol | null>(null);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const id = pageThemeOwners.add(resolved);
    owner.current = id;
    applyPageTheme();
    return () => {
      pageThemeOwners.remove(id);
      owner.current = null;
      applyPageTheme();
    };
    // Register once per mount; theme changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!owner.current) return;
    pageThemeOwners.update(owner.current, resolved);
    applyPageTheme();
  }, [resolved]);
}

export function subscribeLogicPrefs(cb: (patch: SyncedPrefs) => void): () => void {
  const onSync = (e: Event) => {
    const detail = (e as CustomEvent<SyncedPrefs>).detail;
    if (detail) cb(detail);
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === APPEARANCE_KEY && e.newValue) {
      try {
        cb({ appearance: JSON.parse(e.newValue) as Partial<UserSettings["appearance"]> });
      } catch {
        /* ignore */
      }
    } else if (e.key === CONTEXT_KEY && (e.newValue === "400k" || e.newValue === "1m")) {
      cb({ contextWindow: e.newValue });
    } else if (e.key === THEME_KEY && (e.newValue === "system" || e.newValue === "light" || e.newValue === "dark")) {
      cb({ theme: e.newValue });
    }
  };
  window.addEventListener(SYNC_EVENT, onSync);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(SYNC_EVENT, onSync);
    window.removeEventListener("storage", onStorage);
  };
}

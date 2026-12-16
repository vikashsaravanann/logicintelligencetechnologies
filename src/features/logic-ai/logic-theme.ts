"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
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

export function useLogicTheme(initialMode: LogicThemeMode = "system"): {
  mode: LogicThemeMode;
  resolved: "light" | "dark";
  setMode: (m: LogicThemeMode) => void;
} {
  const [mode, setMode] = useState<LogicThemeMode>(() => readStoredTheme() ?? initialMode);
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

  const updateMode = useCallback((next: LogicThemeMode) => {
    setMode(next);
    broadcastLogicPrefs({ theme: next });
  }, []);

  return {
    mode,
    resolved: resolveLogicTheme(mode, systemDark),
    setMode: updateMode,
  };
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

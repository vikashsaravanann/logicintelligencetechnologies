"use client";

import { createContext, useCallback, useContext, useState } from "react";
import type { SettingsBootstrapPayload } from "@/lib/logic/settings-bootstrap";

const CLIENT_BOOTSTRAP_CACHE = new Map<string, SettingsBootstrapPayload>();
let inFlightPrefetch: Promise<SettingsBootstrapPayload | null> | null = null;

export function getCachedSettingsBootstrap(userId?: string): SettingsBootstrapPayload | null {
  if (userId) return CLIENT_BOOTSTRAP_CACHE.get(userId) ?? null;
  const first = CLIENT_BOOTSTRAP_CACHE.values().next();
  return first.done ? null : first.value;
}

export function setCachedSettingsBootstrap(data: SettingsBootstrapPayload): void {
  CLIENT_BOOTSTRAP_CACHE.set(data.userId, data);
}

/** Silently pre-warms `/api/settings/bootstrap` once so Settings opens & switches instantaneously. */
export async function prefetchSettingsBootstrap(force = false): Promise<SettingsBootstrapPayload | null> {
  const existing = getCachedSettingsBootstrap();
  if (!force && existing && Date.now() - existing.fetchedAt < 90_000) {
    return existing;
  }
  if (inFlightPrefetch) return inFlightPrefetch;

  inFlightPrefetch = fetch("/api/settings/bootstrap", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) return null;
      const json = (await res.json()) as { bootstrap?: SettingsBootstrapPayload };
      if (json.bootstrap) {
        setCachedSettingsBootstrap(json.bootstrap);
        return json.bootstrap;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      inFlightPrefetch = null;
    });

  return inFlightPrefetch;
}

type SettingsStoreCtx = {
  data: SettingsBootstrapPayload;
  activeTab: string;
  showList: boolean;
  selectTab: (tabId: string, opts?: { showList?: boolean }) => void;
  patchLocal: (updater: (cur: SettingsBootstrapPayload) => SettingsBootstrapPayload) => void;
  refreshBackground: () => Promise<void>;
};

const SettingsCtx = createContext<SettingsStoreCtx | null>(null);

export function SettingsStoreProvider({
  initial,
  activeTab,
  showList,
  selectTab,
  children,
}: {
  initial: SettingsBootstrapPayload;
  activeTab: string;
  showList: boolean;
  selectTab: (tabId: string, opts?: { showList?: boolean }) => void;
  children: React.ReactNode;
}) {
  const [data, setData] = useState<SettingsBootstrapPayload>(() => {
    const cached = CLIENT_BOOTSTRAP_CACHE.get(initial.userId);
    if (cached && cached.fetchedAt > initial.fetchedAt) return cached;
    setCachedSettingsBootstrap(initial);
    return initial;
  });

  const patchLocal = useCallback((updater: (cur: SettingsBootstrapPayload) => SettingsBootstrapPayload) => {
    setData((prev) => {
      const next = updater(prev);
      setCachedSettingsBootstrap(next);
      return next;
    });
  }, []);

  const refreshBackground = useCallback(async () => {
    const fresh = await prefetchSettingsBootstrap(true);
    if (fresh && fresh.userId === data.userId) {
      setData(fresh);
    }
  }, [data.userId]);

  return (
    <SettingsCtx.Provider
      value={{
        data,
        activeTab,
        showList,
        selectTab,
        patchLocal,
        refreshBackground,
      }}
    >
      {children}
    </SettingsCtx.Provider>
  );
}

/** Optional hook for Settings tabs so they render instantaneously with cached state when inside SettingsStoreProvider. */
export function useOptionalSettingsStore(): SettingsStoreCtx | null {
  return useContext(SettingsCtx);
}

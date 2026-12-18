"use client";

import { useEffect, useState } from "react";
import { getClientSupabase } from "@/lib/supabase/client";
import { fireDesktopOrWebNotification, setAppBadgeCount } from "./desktop/useDesktopShell";

const CLIENT_ID_KEY = "logic:client-id";
const HEARTBEAT_INTERVAL_MS = 25_000;

function getOrCreateClientId(): string {
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
  } catch {
    /* storage may be disabled; an in-memory client id still supports presence */
  }

  const id = window.crypto?.randomUUID
    ? window.crypto.randomUUID()
    : `logic-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  try {
    window.localStorage.setItem(CLIENT_ID_KEY, id);
  } catch {
    /* storage may be disabled */
  }
  return id;
}

export function useLogicChatPresence(userId: string | undefined, conversationId: string | null) {
  const [clientId, setClientId] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setClientId(getOrCreateClientId()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!userId || !conversationId || !clientId) return;
    let active = false;

    const postPresence = (nextActive: boolean, keepalive = false, force = false) => {
      if (active === nextActive && !force) return;
      active = nextActive;
      void fetch("/api/logic/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, clientId, active: nextActive }),
        keepalive,
      }).catch(() => undefined);
    };
    const syncPresence = () => {
      postPresence(document.visibilityState === "visible" && document.hasFocus());
    };
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === "visible" && document.hasFocus()) {
        postPresence(true, false, true);
      }
    }, HEARTBEAT_INTERVAL_MS);

    document.addEventListener("visibilitychange", syncPresence);
    window.addEventListener("focus", syncPresence);
    window.addEventListener("blur", syncPresence);
    syncPresence();

    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", syncPresence);
      window.removeEventListener("focus", syncPresence);
      window.removeEventListener("blur", syncPresence);
      postPresence(false, true);
    };
  }, [userId, conversationId, clientId]);
}

type NotificationPreferences = {
  hide_lockscreen_preview?: boolean;
  sound_enabled?: boolean;
  desktop_enabled?: boolean;
};

type LogicNotification = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  read_at: string | null;
};

export function useLogicNotificationDelivery({
  userId,
  activeConversationId,
  onNavigate,
}: {
  userId?: string;
  activeConversationId: string | null;
  onNavigate: (href: string) => void;
}) {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; href?: string } | null;
      if (data?.type === "lit-notif-navigate" && data.href) onNavigate(data.href);
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [onNavigate]);

  useEffect(() => {
    if (!userId) return;
    let disposed = false;
    const supabase = getClientSupabase();
    let channel: ReturnType<typeof supabase.channel> | undefined;
    const preferences = {
      hidePreview: false,
      soundEnabled: true,
      desktopEnabled: true,
    };
    let unreadCount = 0;

    const refreshNotificationState = async () => {
      try {
        const res = await fetch("/api/logic/notifications", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          unreadCount?: number;
          preferences?: NotificationPreferences;
        };
        if (disposed) return;
        unreadCount = json.unreadCount ?? 0;
        setAppBadgeCount(unreadCount);
        if (json.preferences) {
          preferences.hidePreview = Boolean(json.preferences.hide_lockscreen_preview);
          preferences.soundEnabled = json.preferences.sound_enabled !== false;
          preferences.desktopEnabled = json.preferences.desktop_enabled !== false;
        }
      } catch {
        /* ignore transient fetch errors */
      }
    };

    const onInserted = (payload: { new: unknown }) => {
      const row = payload.new as LogicNotification;
      if (!row.read_at) {
        unreadCount += 1;
        setAppBadgeCount(unreadCount);
      }

      const isViewingSameChat =
        activeConversationId != null &&
        typeof row.href === "string" &&
        row.href.includes(activeConversationId) &&
        document.visibilityState === "visible" &&
        document.hasFocus();
      if (!isViewingSameChat && preferences.desktopEnabled) {
        void fireDesktopOrWebNotification({
          title: preferences.hidePreview ? "Logic Super Intelligence" : row.title,
          body: preferences.hidePreview ? "New notification waiting — open Logic SI to view." : row.body,
          href: row.href,
          sound: preferences.soundEnabled,
          onNavigate,
        });
      }
    };

    void (async () => {
      await refreshNotificationState();
      if (disposed) return;
      channel = supabase
        .channel(`logic-notification-delivery-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "user_notifications",
            filter: `user_id=eq.${userId}`,
          },
          onInserted,
        )
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "user_notifications",
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            if (payload.eventType !== "INSERT") void refreshNotificationState();
          },
        )
        .subscribe();
    })();

    return () => {
      disposed = true;
      if (channel) void supabase.removeChannel(channel);
    };
  }, [userId, activeConversationId, onNavigate]);
}

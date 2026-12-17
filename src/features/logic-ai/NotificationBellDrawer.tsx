"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Bell, CheckCheck, Sparkles, X } from "lucide-react";
import { getClientSupabase } from "@/lib/supabase/client";
import { triggerSensory } from "@/lib/sensory/useSensory";
import { fireDesktopOrWebNotification, setAppBadgeCount } from "./desktop/useDesktopShell";

type NotificationItem = {
  id: string;
  category: string;
  title: string;
  body: string;
  href: string | null;
  read_at: string | null;
  created_at: string;
};

/**
 * Liquid Glass Notification Bell + Live Realtime Inbox + Smart Focus-Suppression.
 * Suppresses intrusive native popups when the user is actively reading that exact chat.
 */
export function NotificationBellDrawer({
  userId,
  activeConversationId,
  theme = "light",
  onNavigate,
}: {
  userId?: string;
  activeConversationId?: string | null;
  theme?: "light" | "dark";
  onNavigate?: (href: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [hidePreview, setHidePreview] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [desktopEnabled, setDesktopEnabled] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/logic/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        notifications?: NotificationItem[];
        unreadCount?: number;
        preferences?: {
          hide_lockscreen_preview?: boolean;
          sound_enabled?: boolean;
          desktop_enabled?: boolean;
        };
      };
      setItems(json.notifications ?? []);
      const count = json.unreadCount ?? 0;
      setUnreadCount(count);
      setAppBadgeCount(count);
      if (json.preferences) {
        setHidePreview(Boolean(json.preferences.hide_lockscreen_preview));
        setSoundEnabled(json.preferences.sound_enabled !== false);
        setDesktopEnabled(json.preferences.desktop_enabled !== false);
      }
    } catch {
      /* ignore transient fetch errors */
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    void loadNotifications();
  }, [userId, loadNotifications]);

  // Listen to Service Worker click messages for instant in-app deep link navigation
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const onMsg = (event: MessageEvent) => {
      const data = event.data as { type?: string; href?: string } | null;
      if (data?.type === "lit-notif-navigate" && data.href && onNavigate) {
        onNavigate(data.href);
      }
    };
    navigator.serviceWorker.addEventListener("message", onMsg);
    return () => navigator.serviceWorker.removeEventListener("message", onMsg);
  }, [onNavigate]);

  // Realtime listener for new user_notifications + Smart Focus-Suppression
  useEffect(() => {
    if (!userId) return;
    const supabase = getClientSupabase();
    const channel = supabase
      .channel(`notif-bell-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "user_notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as NotificationItem;
          setItems((prev) => [row, ...prev].slice(0, 30));
          setUnreadCount((c) => {
            const next = c + 1;
            setAppBadgeCount(next);
            return next;
          });

          const isViewingSameChat =
            activeConversationId != null &&
            typeof row.href === "string" &&
            row.href.includes(activeConversationId) &&
            typeof document !== "undefined" &&
            document.visibilityState === "visible" &&
            document.hasFocus();

          if (!isViewingSameChat && desktopEnabled) {
            void fireDesktopOrWebNotification({
              title: hidePreview ? "Logic Super Intelligence" : row.title,
              body: hidePreview ? "New notification waiting — open Logic SI to view." : row.body,
              href: row.href,
              sound: soundEnabled,
              onNavigate,
            });
          }
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, activeConversationId, desktopEnabled, hidePreview, soundEnabled, onNavigate]);

  async function markAllRead() {
    triggerSensory("row_select");
    setUnreadCount(0);
    setAppBadgeCount(0);
    setItems((prev) => prev.map((it) => ({ ...it, read_at: it.read_at ?? new Date().toISOString() })));
    await fetch("/api/logic/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_read" }),
    }).catch(() => undefined);
  }

  async function handleItemClick(item: NotificationItem) {
    triggerSensory("row_select");
    if (!item.read_at) {
      setUnreadCount((c) => {
        const next = Math.max(0, c - 1);
        setAppBadgeCount(next);
        return next;
      });
      setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, read_at: new Date().toISOString() } : x)));
      void fetch("/api/logic/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_read", id: item.id }),
      }).catch(() => undefined);
    }
    setOpen(false);
    if (item.href && onNavigate) onNavigate(item.href);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          triggerSensory(open ? "drawer_close" : "menu_toggle");
          setOpen((v) => !v);
          if (!open) void loadNotifications();
        }}
        className="lit-liquid-circle relative grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--lit-navy)] 2xl:h-12 2xl:w-12"
        aria-label="Notifications"
        title="Notifications"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 ? (
          <span
            aria-label={`${unreadCount} unread notifications`}
            className="absolute right-1.5 top-1.5 grid h-4 min-w-[16px] place-items-center rounded-full bg-[#0A0A0C] px-1 text-[9.5px] font-bold text-white ring-2 ring-white dark:bg-[#7DD3FC] dark:text-[#0A0A0C] dark:ring-black"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open && typeof document !== "undefined"
        ? createPortal(
            <div data-logic-theme={theme} className="fixed inset-0 z-[130]">
              <button
                type="button"
                aria-label="Close notifications"
                tabIndex={-1}
                onClick={() => setOpen(false)}
                className="fixed inset-0 bg-[#0A0A0C]/30 backdrop-blur-[2px]"
              />
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Notification Inbox"
                className="lit-liquid-surface fixed right-3 top-16 z-[135] flex max-h-[75dvh] w-[min(92vw,390px)] flex-col overflow-hidden rounded-[26px] text-[#0A0A0C] shadow-2xl sm:right-5 dark:text-white"
              >
                <div className="flex items-center justify-between border-b border-black/10 px-4 py-3 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC]" />
                    <span className="text-sm font-bold">Notifications</span>
                    {unreadCount > 0 ? (
                      <span className="rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.28))] px-2 py-0.5 text-[10.5px] font-bold">
                        {unreadCount}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => void markAllRead()}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#0284C7] hover:bg-black/[0.04] dark:text-[#7DD3FC] dark:hover:bg-white/[0.08]"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark read
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close"
                      className="grid h-8 w-8 place-items-center rounded-full hover:bg-black/[0.06] dark:hover:bg-white/10"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain p-2.5">
                  {items.length === 0 ? (
                    <div className="py-10 text-center text-xs text-[var(--lit-text-muted,#52677C)]">
                      You&apos;re all caught up. Alerts for Deep Research, Plan renewals, and Support arrive here in real time.
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {items.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => void handleItemClick(item)}
                            className={`w-full rounded-2xl px-3.5 py-2.5 text-left transition ${
                              item.read_at
                                ? "hover:bg-black/[0.04] dark:hover:bg-white/[0.05]"
                                : "bg-[var(--lit-fade-sky,rgba(125,211,252,0.18))] hover:bg-[var(--lit-fade-sky,rgba(125,211,252,0.28))]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-[13px] font-semibold">{item.title}</span>
                              {!item.read_at ? (
                                <span className="h-2 w-2 shrink-0 rounded-full bg-[#0284C7] dark:bg-[#7DD3FC]" />
                              ) : null}
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[12px] text-[var(--lit-text-muted,#52677C)]">
                              {item.body}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

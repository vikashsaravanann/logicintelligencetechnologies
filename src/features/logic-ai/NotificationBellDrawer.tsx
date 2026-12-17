"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "framer-motion";
import { Bell, CheckCheck, Sparkles, Trash2, X } from "lucide-react";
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

function SwipeableNotificationRow({
  item,
  onOpen,
  onDelete,
}: {
  item: NotificationItem;
  onOpen: (item: NotificationItem) => void;
  onDelete: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  const [snapX, setSnapX] = useState(0);
  const [dragging, setDragging] = useState(false);

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    setDragging(false);
    const { offset, velocity } = info;
    // Full bi-directional swipe-to-delete (Left->Right OR Right->Left)
    if (offset.x > 88 || offset.x < -88 || velocity.x > 520 || velocity.x < -520) {
      triggerSensory("row_select");
      onDelete(item.id);
      return;
    }
    // Partial swipe reveals clickable Trash button on either side
    if (offset.x > 40) setSnapX(68);
    else if (offset.x < -40) setSnapX(-68);
    else setSnapX(0);
  }

  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? undefined : { opacity: 0, height: 0, marginBottom: 0, overflow: "hidden" }}
      transition={{ duration: 0.2 }}
      className="relative overflow-hidden rounded-2xl"
    >
      {/* Left-to-Right reveal Trash zone + Right-to-Left reveal Trash zone */}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-between rounded-2xl bg-red-600 px-3 text-white"
      >
        <button
          type="button"
          tabIndex={snapX > 0 ? 0 : -1}
          onClick={() => onDelete(item.id)}
          aria-label={`Delete notification: ${item.title}`}
          className="inline-flex h-10 w-12 items-center justify-center rounded-xl hover:bg-white/15"
        >
          <Trash2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          tabIndex={snapX < 0 ? 0 : -1}
          onClick={() => onDelete(item.id)}
          aria-label={`Delete notification: ${item.title}`}
          className="inline-flex h-10 w-12 items-center justify-center rounded-xl hover:bg-white/15"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Foreground draggable Liquid Glass row */}
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -120, right: 120 }}
        dragElastic={0.25}
        animate={{ x: snapX }}
        transition={{ type: "spring", stiffness: 420, damping: 34 }}
        onDragStart={() => setDragging(true)}
        onDragEnd={handleDragEnd}
        className={`group relative flex items-start gap-2 rounded-2xl px-3.5 py-2.5 transition-colors ${
          item.read_at
            ? "bg-white/95 hover:bg-slate-50 dark:bg-[#111216] dark:hover:bg-[#171920]"
            : "bg-[#ECF7FE] hover:bg-[#DFF2FE] dark:bg-[#0D2133] dark:hover:bg-[#122B42]"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            if (dragging) return;
            if (snapX !== 0) {
              setSnapX(0);
              return;
            }
            onOpen(item);
          }}
          className="min-w-0 flex-1 text-left"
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

        {/* Desktop / mouse / keyboard accessible delete button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            triggerSensory("row_select");
            onDelete(item.id);
          }}
          aria-label={`Delete ${item.title}`}
          title="Delete notification"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[var(--lit-text-muted)] opacity-75 transition hover:bg-red-500/15 hover:text-red-600 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </motion.div>
    </motion.li>
  );
}

/**
 * Liquid Glass Notification Bell + Live Realtime Inbox + Bi-Directional Swipe-to-Delete + Smart Focus-Suppression.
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

  // Realtime listener for INSERT, UPDATE, and DELETE on user_notifications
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
          setItems((prev) => [row, ...prev.filter((x) => x.id !== row.id)].slice(0, 30));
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
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "user_notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const oldId = (payload.old as { id?: string } | null)?.id;
          if (!oldId) {
            void loadNotifications();
            return;
          }
          setItems((prev) => {
            const next = prev.filter((x) => x.id !== oldId);
            const unread = next.filter((x) => !x.read_at).length;
            setUnreadCount(unread);
            setAppBadgeCount(unread);
            return next;
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, activeConversationId, desktopEnabled, hidePreview, soundEnabled, onNavigate, loadNotifications]);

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

  async function deleteOne(id: string) {
    const prevItems = items;
    const nextItems = prevItems.filter((x) => x.id !== id);
    const nextUnread = nextItems.filter((x) => !x.read_at).length;
    setItems(nextItems);
    setUnreadCount(nextUnread);
    setAppBadgeCount(nextUnread);
    const res = await fetch(`/api/logic/notifications?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => null);
    if (!res?.ok) {
      setItems(prevItems);
      const restoreUnread = prevItems.filter((x) => !x.read_at).length;
      setUnreadCount(restoreUnread);
      setAppBadgeCount(restoreUnread);
    }
  }

  async function deleteAll() {
    triggerSensory("row_select");
    const prevItems = items;
    setItems([]);
    setUnreadCount(0);
    setAppBadgeCount(0);
    const res = await fetch("/api/logic/notifications?all=1", {
      method: "DELETE",
    }).catch(() => null);
    if (!res?.ok) {
      setItems(prevItems);
      const restoreUnread = prevItems.filter((x) => !x.read_at).length;
      setUnreadCount(restoreUnread);
      setAppBadgeCount(restoreUnread);
    }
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
            <div data-logic-theme={theme} className={`fixed inset-0 z-[130] ${theme === "dark" ? "dark" : ""}`}>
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
                <div className="flex items-center justify-between gap-2 border-b border-black/10 px-4 py-3 dark:border-white/10">
                  <div className="flex min-w-0 items-center gap-2">
                    <Sparkles className="h-4 w-4 shrink-0 text-[#0284C7] dark:text-[#7DD3FC]" />
                    <span className="truncate text-sm font-bold">Notifications</span>
                    {unreadCount > 0 ? (
                      <span className="rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.28))] px-2 py-0.5 text-[10.5px] font-bold">
                        {unreadCount}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={() => void markAllRead()}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-[#0284C7] hover:bg-black/[0.04] dark:text-[#7DD3FC] dark:hover:bg-white/[0.08]"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Mark read</span>
                      </button>
                    ) : null}
                    {items.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => void deleteAll()}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete all</span>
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
                    <>
                      <p className="mb-1.5 px-2 text-[10.5px] text-[var(--lit-text-muted,#52677C)]">
                        Swipe left or right on any alert to delete
                      </p>
                      <ul className="space-y-1.5">
                        <AnimatePresence initial={false}>
                          {items.map((item) => (
                            <SwipeableNotificationRow
                              key={item.id}
                              item={item}
                              onOpen={(it) => void handleItemClick(it)}
                              onDelete={(id) => void deleteOne(id)}
                            />
                          ))}
                        </AnimatePresence>
                      </ul>
                    </>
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

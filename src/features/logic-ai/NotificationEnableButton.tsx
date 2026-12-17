"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BellRing, CheckCircle2 } from "lucide-react";
import { SPRING_FLUID, SPRING_SNAPPY } from "@/lib/sensory/motionTokens";
import { triggerSensory } from "@/lib/sensory/useSensory";
import {
  hasTauriRuntime,
  queryNotificationPermission,
  registerServiceWorkerPush,
  requestDesktopOrWebNotificationPermission,
  type PermissionStatusState,
} from "./desktop/useDesktopShell";

/**
 * Unified Liquid Glass "Enable Notifications" button shared across Web (/logic),
 * Desktop App (macOS/Windows), iOS App, Android App & Settings.
 * Matches the exact pill scale and alignment of "Launch Workspace" / "Enter Workspace".
 */
export function NotificationEnableButton({
  size = "hero",
  className = "",
  onStatusChange,
}: {
  size?: "hero" | "compact";
  className?: string;
  onStatusChange?: (status: PermissionStatusState) => void;
}) {
  const reduce = useReducedMotion();
  const [perm, setPerm] = useState<PermissionStatusState>("default");
  const [justEnabled, setJustEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void queryNotificationPermission().then((p) => {
      setPerm(p);
      onStatusChange?.(p);
    });
  }, [onStatusChange]);

  async function handleEnable() {
    if (busy) return;
    setBusy(true);
    triggerSensory("toggle_flip");
    const res = await requestDesktopOrWebNotificationPermission();
    setPerm(res);
    onStatusChange?.(res);

    const isDesk = hasTauriRuntime();
    if (res === "granted") {
      setJustEnabled(true);
      triggerSensory("auth_success");
      if (!isDesk) void registerServiceWorkerPush();
      setTimeout(() => setJustEnabled(false), 2600);
    }

    await fetch("/api/logic/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        isDesk
          ? { desktop_permission: res, desktop_enabled: res === "granted" }
          : { web_permission: res, web_push_enabled: res === "granted" },
      ),
    }).catch(() => undefined);

    setBusy(false);
  }

  const enabled = perm === "granted";
  const sizeCls =
    size === "hero"
      ? "min-h-[48px] px-7 py-3 text-sm font-semibold"
      : "min-h-[44px] px-5 py-2.5 text-xs font-semibold";

  return (
    <motion.button
      type="button"
      disabled={busy}
      onClick={() => void handleEnable()}
      whileHover={reduce ? undefined : { y: -1.5, scale: 1.01 }}
      whileTap={reduce ? undefined : { scale: 0.97 }}
      transition={SPRING_FLUID}
      aria-pressed={enabled}
      className={`lit-liquid-surface relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full transition-shadow ${sizeCls} ${
        enabled
          ? "border-emerald-400/50 bg-emerald-50/75 text-emerald-800 shadow-[0_10px_28px_-12px_rgba(16,185,129,0.45)] dark:bg-emerald-950/40 dark:text-emerald-200"
          : "text-[var(--lit-navy,#0B2545)] hover:shadow-[0_12px_30px_-12px_rgba(14,165,233,0.42)] dark:text-white"
      } ${className}`}
    >
      <AnimatePresence>
        {justEnabled && !reduce ? (
          <motion.span
            key="pulse"
            initial={{ scale: 0.4, opacity: 0.7 }}
            animate={{ scale: 2.3, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: "easeOut" }}
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-r from-sky-400/30 via-emerald-300/30 to-sky-400/30"
          />
        ) : null}
      </AnimatePresence>

      {enabled ? (
        <motion.span
          key="checked"
          initial={reduce ? false : { scale: 0.6, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={SPRING_SNAPPY}
          className="inline-flex shrink-0"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        </motion.span>
      ) : (
        <motion.span
          key="bell"
          animate={
            reduce
              ? undefined
              : { rotate: [0, -14, 14, -8, 8, 0] }
          }
          transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 3.2, ease: "easeInOut" }}
          className="inline-flex shrink-0"
        >
          <BellRing className="h-4 w-4 text-[#0284C7] dark:text-[#7DD3FC]" />
        </motion.span>
      )}

      <span className="relative z-10 whitespace-nowrap">
        {busy
          ? "Enabling…"
          : enabled
            ? "Notifications Enabled"
            : perm === "denied"
              ? "Notifications Blocked"
              : "Enable Notifications"}
      </span>
    </motion.button>
  );
}

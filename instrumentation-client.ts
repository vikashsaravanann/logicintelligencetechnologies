"use client";

import * as Sentry from "@sentry/nextjs";
import { scrubSentryEvent } from "./src/lib/observability/sentry-scrub";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

function runtimePlatform(): string {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes("capacitor") && ua.includes("android")) return "android-app";
  if (ua.includes("capacitor") && (ua.includes("iphone") || ua.includes("ipad"))) return "ios-app";
  if (ua.includes("electron") && ua.includes("windows")) return "windows-exe";
  if (ua.includes("electron") && (ua.includes("macintosh") || ua.includes("mac os"))) return "macos-dmg";
  if (ua.includes("electron")) return "desktop";
  return "web";
}

/**
 * "Reliability and speed reports" in the privacy choices. Off means we send nothing from this
 * browser, not even an error. A visitor who has made no choice keeps sending, which is what the
 * cookie policy says. Reading the browser store can fail in private mode, so a failure keeps
 * the normal behaviour instead of losing every error report.
 */
function diagnosticsAllowed(): boolean {
  try {
    const raw = window.localStorage.getItem("lit_cookie_preferences_v1");
    if (!raw) return true;
    const saved: unknown = JSON.parse(raw);
    if (saved && typeof saved === "object" && "analytics" in saved) {
      return (saved as { analytics?: unknown }).analytics !== false;
    }
    return true;
  } catch {
    return true;
  }
}

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  tunnel: true,
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 0,
  beforeSend: (event) => (diagnosticsAllowed() ? scrubSentryEvent(event) : null),
  initialScope: { tags: { platform: runtimePlatform(), surface: "web" } },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

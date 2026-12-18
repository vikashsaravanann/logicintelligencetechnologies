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

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  tunnel: true,
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 0,
  beforeSend: scrubSentryEvent,
  initialScope: { tags: { platform: runtimePlatform(), surface: "web" } },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;

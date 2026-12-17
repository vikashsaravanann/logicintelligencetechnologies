"use client";

export type HapticPattern =
  | "detent"
  | "selection"
  | "impactSoft"
  | "impactFirm"
  | "streamPulse"
  | "success"
  | "warningError";

const HAPTIC_PREF_KEY = "lit_haptics_enabled_v1";
const STREAM_HAPTIC_PREF_KEY = "lit_stream_haptic_v1";

let lastStreamAt = 0;
let iosSwitchInput: HTMLInputElement | null = null;
let iosSwitchLabel: HTMLLabelElement | null = null;

function isIosSafariLike(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod/i.test(ua) || (ua.includes("Mac") && navigator.maxTouchPoints > 1);
}

function ensureIosTapticBridge(): HTMLLabelElement | null {
  if (typeof document === "undefined" || !isIosSafariLike()) return null;
  if (iosSwitchLabel && document.body?.contains(iosSwitchLabel)) return iosSwitchLabel;
  if (!document.body) return null;

  const id = "lit-ios-taptic-switch";
  const existingInput = document.getElementById(id) as HTMLInputElement | null;
  const existingLabel = document.querySelector(`label[for="${id}"]`) as HTMLLabelElement | null;
  if (existingInput && existingLabel) {
    iosSwitchInput = existingInput;
    iosSwitchLabel = existingLabel;
    return iosSwitchLabel;
  }

  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.id = id;
  input.tabIndex = -1;
  input.ariaHidden = "true";
  Object.assign(input.style, {
    position: "fixed",
    left: "-9999px",
    top: "-9999px",
    width: "1px",
    height: "1px",
    opacity: "0",
    pointerEvents: "none",
  });

  const label = document.createElement("label");
  label.htmlFor = id;
  label.ariaHidden = "true";
  Object.assign(label.style, {
    position: "fixed",
    left: "-9999px",
    top: "-9999px",
    width: "1px",
    height: "1px",
    opacity: "0",
    pointerEvents: "none",
  });

  document.body.appendChild(input);
  document.body.appendChild(label);
  iosSwitchInput = input;
  iosSwitchLabel = label;
  return label;
}

export function getHapticsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(HAPTIC_PREF_KEY) !== "false";
  } catch {
    return true;
  }
}

export function setHapticsEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(HAPTIC_PREF_KEY, enabled ? "true" : "false");
  } catch {
    /* ignore */
  }
}

export function getStreamHapticsEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = localStorage.getItem(STREAM_HAPTIC_PREF_KEY);
    if (raw === "true") return true;
    if (raw === "false") return false;
    // Default ON for touch mobile/tablet devices, opt-in elsewhere
    return typeof navigator !== "undefined" && navigator.maxTouchPoints > 0;
  } catch {
    return false;
  }
}

export function setStreamHapticsEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STREAM_HAPTIC_PREF_KEY, enabled ? "true" : "false");
  } catch {
    /* ignore */
  }
}

function reducedMotionActive(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

type TauriInternals = {
  invoke?: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>;
};

type CapacitorPlugins = {
  isNativePlatform?: () => boolean;
  Plugins?: {
    Haptics?: {
      impact?: (opts: { style: "LIGHT" | "MEDIUM" | "HEAVY" }) => Promise<void>;
      selectionChanged?: () => Promise<void>;
      notification?: (opts: { type: "SUCCESS" | "WARNING" | "ERROR" }) => Promise<void>;
    };
  };
};

const ANDROID_VIBRATE_MAP: Record<HapticPattern, number[]> = {
  detent: [6],
  selection: [8],
  impactSoft: [10],
  impactFirm: [16],
  streamPulse: [4],
  success: [10, 40, 14],
  warningError: [18, 35, 18, 35, 12],
};

function mapTauriMacOsPattern(pattern: HapticPattern): "generic" | "alignment" | "level_change" {
  switch (pattern) {
    case "detent":
    case "streamPulse":
    case "warningError":
      return "alignment";
    case "selection":
    case "impactFirm":
      return "level_change";
    default:
      return "generic";
  }
}

/**
 * Cross-device native haptics dispatcher:
 * - macOS Desktop App (Tauri): AppKit `NSHapticFeedbackManager` via `trigger_haptic`
 * - Native iOS/Android Mobile App (Capacitor): `Capacitor.Plugins.Haptics`
 * - iOS 17.4+ Safari / PWA: Hidden `<input type="checkbox" switch>` Taptic click
 * - Android Web / PWA: Calibrated `navigator.vibrate(...)` millisecond patterns
 */
export function triggerHaptic(pattern: HapticPattern, opts?: { force?: boolean }): void {
  if (typeof window === "undefined") return;
  if (reducedMotionActive()) return;
  if (!opts?.force && !getHapticsEnabled()) return;

  if (pattern === "streamPulse") {
    if (!opts?.force && !getStreamHapticsEnabled()) return;
    const now = performance.now();
    if (now - lastStreamAt < 140) return;
    lastStreamAt = now;
  }

  // 1) Tauri macOS Force Touch Trackpad Haptics
  const tauri = (window as unknown as { __TAURI_INTERNALS__?: TauriInternals }).__TAURI_INTERNALS__;
  if (tauri?.invoke) {
    const nativePattern = mapTauriMacOsPattern(pattern);
    void tauri.invoke("trigger_haptic", { pattern: nativePattern }).catch(() => undefined);
    if (pattern === "success" || pattern === "warningError") {
      setTimeout(() => {
        void tauri.invoke?.("trigger_haptic", { pattern: nativePattern }).catch(() => undefined);
      }, 65);
    }
    return;
  }

  // 2) Capacitor Native iOS / Android Haptics Plugin
  const cap = (window as unknown as { Capacitor?: CapacitorPlugins }).Capacitor;
  const capHaptics = cap?.Plugins?.Haptics;
  if (cap?.isNativePlatform?.() && capHaptics) {
    try {
      if (pattern === "success") void capHaptics.notification?.({ type: "SUCCESS" });
      else if (pattern === "warningError") void capHaptics.notification?.({ type: "WARNING" });
      else if (pattern === "detent" || pattern === "selection" || pattern === "streamPulse") {
        void capHaptics.selectionChanged?.();
      } else if (pattern === "impactFirm") void capHaptics.impact?.({ style: "MEDIUM" });
      else void capHaptics.impact?.({ style: "LIGHT" });
      return;
    } catch {
      /* fall through */
    }
  }

  // 3) Android Browser / Chrome PWA vibration
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function" && !isIosSafariLike()) {
    try {
      navigator.vibrate(ANDROID_VIBRATE_MAP[pattern]);
      return;
    } catch {
      /* fall through */
    }
  }

  // 4) iOS 17.4+ Safari / PWA Home Screen Taptic Bridge (strictly guarded against stealing input focus)
  if (typeof document !== "undefined") {
    const active = document.activeElement;
    if (active && (active.tagName === "TEXTAREA" || active.tagName === "INPUT" || (active as HTMLElement).isContentEditable)) {
      return;
    }
  }
  const label = ensureIosTapticBridge();
  if (label && pattern !== "streamPulse") {
    try {
      label.click();
      if (pattern === "success") {
        setTimeout(() => {
          const active = document.activeElement;
          if (active && (active.tagName === "TEXTAREA" || active.tagName === "INPUT")) return;
          label.click();
        }, 65);
      }
    } catch {
      /* ignore */
    }
  }
}

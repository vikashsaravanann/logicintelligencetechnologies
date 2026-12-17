"use client";

import { useEffect, useState } from "react";

export interface VisualViewportState {
  /** Exact visible height when software keyboard is open, else null (use CSS 100dvh). */
  height: number | null;
  /** Exact visualViewport top offset (prevents iOS focus auto-scroll pushing fixed headers off-screen). */
  offsetTop: number;
  /** True when the on-screen mobile/tablet keyboard shrinks visualViewport significantly. */
  keyboardOpen: boolean;
}

/**
 * Keeps /logic strictly locked to window.visualViewport on iOS Safari, Android Chrome,
 * and standalone .mobileconfig WebClip / Capacitor apps so the top controls and greeting
 * remain visible while the composer sits flush above the virtual keyboard.
 */
export function useVisualViewportLock(): VisualViewportState {
  const [state, setState] = useState<VisualViewportState>({
    height: null,
    offsetTop: 0,
    keyboardOpen: false,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const vv = window.visualViewport;
    if (!vv) return;

    let baselineHeight = Math.max(window.innerHeight, vv.height);

    const sync = () => {
      if (vv.height > baselineHeight) baselineHeight = vv.height;
      const shrunk = baselineHeight - vv.height > 110;
      const nextHeight = shrunk ? Math.round(vv.height) : null;
      const nextOffset = shrunk ? Math.max(0, Math.round(vv.offsetTop)) : 0;

      if (shrunk && window.scrollY !== 0) {
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      }

      setState((prev) =>
        prev.height === nextHeight &&
        prev.offsetTop === nextOffset &&
        prev.keyboardOpen === shrunk
          ? prev
          : { height: nextHeight, offsetTop: nextOffset, keyboardOpen: shrunk },
      );
    };

    const onFocusIn = () => {
      sync();
      window.setTimeout(sync, 60);
      window.setTimeout(sync, 240);
    };

    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    window.addEventListener("focusin", onFocusIn, true);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
      window.removeEventListener("focusin", onFocusIn, true);
    };
  }, []);

  return state;
}

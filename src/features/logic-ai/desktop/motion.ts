"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";

/** Standardized Apple-grade Liquid Glass spring curves (60fps GPU-only properties). */
export const SPRING_GENTLE = {
  type: "spring" as const,
  stiffness: 260,
  damping: 28,
  mass: 0.9,
};

export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 330,
  damping: 30,
  mass: 0.85,
};

export const SPRING_SHEET = {
  type: "spring" as const,
  stiffness: 300,
  damping: 30,
  mass: 0.9,
};

/**
 * Battery & frame-rate guardrail:
 * Pauses subtle ambient background gradients when the desktop window is blurred/minimized,
 * document tab is hidden, or `prefers-reduced-motion` is enabled.
 */
export function useDesktopAmbientActive(): boolean {
  const prefersReduced = useReducedMotion();
  const [focused, setFocused] = useState(true);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setFocused(document.hasFocus());
    setVisible(document.visibilityState !== "hidden");

    const onFocus = () => setFocused(true);
    const onBlur = () => setFocused(false);
    const onVis = () => setVisible(document.visibilityState !== "hidden");

    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return !prefersReduced && focused && visible;
}

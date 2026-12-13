"use client";

import { useEffect } from "react";

/**
 * Adds a calm water-ripple from the tap point on primary buttons
 * (.lit-btn-primary and [data-ripple]). One listener for the whole page;
 * nothing renders, and nothing runs under prefers-reduced-motion.
 */
export default function PondRipple() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    function onPointerDown(e: PointerEvent) {
      if (reduce.matches) return;
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(".lit-btn-primary, [data-ripple]");
      if (!target || target.matches(":disabled")) return;
      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.2;
      const ripple = document.createElement("span");
      ripple.className = "lit-ripple";
      ripple.style.width = ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      if (getComputedStyle(target).position === "static") target.style.position = "relative";
      target.style.overflow = "hidden";
      target.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
    }
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);
  return null;
}

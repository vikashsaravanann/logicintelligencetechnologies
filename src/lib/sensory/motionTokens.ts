"use client";

/** Standardized Apple-grade Liquid Glass spring physics (strictly GPU-composited properties). */
export const SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 420,
  damping: 30,
  mass: 0.8,
};

export const SPRING_FLUID = {
  type: "spring" as const,
  stiffness: 280,
  damping: 28,
  mass: 0.95,
};

export const SPRING_GENTLE = {
  type: "spring" as const,
  stiffness: 180,
  damping: 24,
  mass: 1.1,
};

export const PRESS_CIRCLE = {
  whileHover: { y: -1, scale: 1.03 },
  whileTap: { scale: 0.92 },
  transition: SPRING_SNAPPY,
};

export const PRESS_PILL = {
  whileHover: { y: -1 },
  whileTap: { scale: 0.96 },
  transition: SPRING_SNAPPY,
};

export const PRESS_ROW = {
  whileTap: { scale: 0.985 },
  transition: SPRING_SNAPPY,
};

export type SensoryEvent =
  | "menu_toggle"
  | "new_chat"
  | "drawer_close"
  | "plus_toggle"
  | "model_switch"
  | "voice_start"
  | "voice_end"
  | "send"
  | "stop"
  | "stream_tick"
  | "row_select"
  | "tab_switch"
  | "toggle_flip"
  | "copy_success"
  | "download_ready"
  | "reaction"
  | "launch"
  | "slide_change"
  | "connect_pulse"
  | "auth_success"
  | "error";

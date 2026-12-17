"use client";

import { useCallback } from "react";
import { triggerHaptic, type HapticPattern } from "./haptics";
import { playSoundCue, type SoundCue } from "./soundEngine";
import type { SensoryEvent } from "./motionTokens";

const EVENT_MAP: Record<SensoryEvent, { haptic: HapticPattern; sound?: SoundCue }> = {
  menu_toggle: { haptic: "detent", sound: "glassTap" },
  new_chat: { haptic: "impactSoft", sound: "glassTap" },
  drawer_close: { haptic: "detent", sound: "glassTap" },
  plus_toggle: { haptic: "impactSoft", sound: "glassTap" },
  model_switch: { haptic: "selection", sound: "switchTick" },
  voice_start: { haptic: "impactSoft", sound: "voiceStart" },
  voice_end: { haptic: "impactSoft", sound: "voiceEnd" },
  send: { haptic: "impactFirm", sound: "sendWhoosh" },
  stop: { haptic: "impactSoft", sound: "stopThud" },
  stream_tick: { haptic: "streamPulse" },
  row_select: { haptic: "detent", sound: "switchTick" },
  tab_switch: { haptic: "detent", sound: "switchTick" },
  toggle_flip: { haptic: "selection", sound: "switchTick" },
  copy_success: { haptic: "success", sound: "glassTap" },
  download_ready: { haptic: "success", sound: "successChord" },
  reaction: { haptic: "selection", sound: "glassTap" },
  launch: { haptic: "impactSoft", sound: "launchChime" },
  slide_change: { haptic: "detent", sound: "switchTick" },
  connect_pulse: { haptic: "detent", sound: "connectPulse" },
  auth_success: { haptic: "success", sound: "successChord" },
  error: { haptic: "warningError", sound: "errorSoft" },
};

/** Non-hook helper safe anywhere inside event handlers or callbacks. */
export function triggerSensory(event: SensoryEvent): void {
  const mapped = EVENT_MAP[event];
  triggerHaptic(mapped.haptic);
  if (mapped.sound) {
    playSoundCue(mapped.sound);
  }
}

/** Unified React hook synchronizing native haptics + synthesized Liquid Glass audio cues. */
export function useSensory() {
  const trigger = useCallback((event: SensoryEvent) => {
    triggerSensory(event);
  }, []);

  return { trigger };
}

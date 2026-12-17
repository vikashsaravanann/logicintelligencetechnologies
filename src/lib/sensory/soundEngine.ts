"use client";

export type SoundMode = "subtle" | "crisp" | "off";

export type SoundCue =
  | "glassTap"
  | "switchTick"
  | "sendWhoosh"
  | "stopThud"
  | "voiceStart"
  | "voiceEnd"
  | "launchChime"
  | "connectPulse"
  | "successChord"
  | "errorSoft";

const SOUND_MODE_KEY = "lit_sound_mode_v1";

let sharedCtx: AudioContext | null = null;
let unlocked = false;

export function getSoundMode(): SoundMode {
  if (typeof window === "undefined") return "subtle";
  try {
    const raw = localStorage.getItem(SOUND_MODE_KEY);
    if (raw === "subtle" || raw === "crisp" || raw === "off") return raw;
  } catch {
    /* ignore */
  }
  return "subtle";
}

export function setSoundMode(mode: SoundMode): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SOUND_MODE_KEY, mode);
  } catch {
    /* ignore */
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (typeof document !== "undefined" && document.visibilityState === "hidden") return null;
  if (sharedCtx) {
    if (sharedCtx.state === "suspended") void sharedCtx.resume().catch(() => undefined);
    return sharedCtx;
  }
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    sharedCtx = new Ctx();
    if (!unlocked) {
      unlocked = true;
      const resumeOnce = () => {
        if (sharedCtx?.state === "suspended") void sharedCtx.resume().catch(() => undefined);
      };
      window.addEventListener("pointerdown", resumeOnce, { once: true, passive: true });
      window.addEventListener("keydown", resumeOnce, { once: true, passive: true });
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function tone(
  ctx: AudioContext,
  opts: {
    freq: number;
    endFreq?: number;
    duration: number;
    gain: number;
    type?: OscillatorType;
    delay?: number;
  },
) {
  const startAt = ctx.currentTime + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(opts.freq, startAt);
  if (opts.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(opts.endFreq, startAt + opts.duration);
  }

  amp.gain.setValueAtTime(0.0001, startAt);
  amp.gain.linearRampToValueAtTime(opts.gain, startAt + Math.min(0.014, opts.duration * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0001, startAt + opts.duration);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + opts.duration + 0.01);
}

/**
 * Feather-light Liquid Glass Web Audio UI synthesizer (< 5ms latency, zero external files).
 */
export function playSoundCue(cue: SoundCue, opts?: { mode?: SoundMode }): void {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const mode = opts?.mode ?? getSoundMode();
  if (mode === "off") return;

  const ctx = getAudioContext();
  if (!ctx || ctx.state === "suspended") return;

  const vol = mode === "crisp" ? 0.055 : 0.028;

  try {
    switch (cue) {
      case "glassTap":
        tone(ctx, { freq: 680, endFreq: 960, duration: 0.045, gain: vol, type: "sine" });
        break;
      case "switchTick":
        tone(ctx, { freq: 520, endFreq: 740, duration: 0.032, gain: vol * 0.85, type: "triangle" });
        break;
      case "sendWhoosh":
        tone(ctx, { freq: 440, endFreq: 880, duration: 0.09, gain: vol * 0.95, type: "sine" });
        tone(ctx, { freq: 880, endFreq: 1180, duration: 0.07, gain: vol * 0.45, type: "sine", delay: 0.02 });
        break;
      case "stopThud":
        tone(ctx, { freq: 290, endFreq: 165, duration: 0.07, gain: vol * 0.9, type: "triangle" });
        break;
      case "voiceStart":
        tone(ctx, { freq: 523.25, endFreq: 659.25, duration: 0.11, gain: vol, type: "sine" });
        tone(ctx, { freq: 783.99, duration: 0.14, gain: vol * 0.75, type: "sine", delay: 0.06 });
        break;
      case "voiceEnd":
        tone(ctx, { freq: 659.25, endFreq: 493.88, duration: 0.11, gain: vol * 0.9, type: "sine" });
        break;
      case "launchChime":
        tone(ctx, { freq: 523.25, duration: 0.24, gain: vol * 0.85, type: "sine" });
        tone(ctx, { freq: 659.25, duration: 0.26, gain: vol * 0.65, type: "sine", delay: 0.06 });
        tone(ctx, { freq: 783.99, duration: 0.32, gain: vol * 0.55, type: "sine", delay: 0.12 });
        break;
      case "connectPulse":
        tone(ctx, { freq: 480, endFreq: 720, duration: 0.12, gain: vol * 0.75, type: "sine" });
        break;
      case "successChord":
        tone(ctx, { freq: 587.33, duration: 0.18, gain: vol, type: "sine" });
        tone(ctx, { freq: 880, duration: 0.24, gain: vol * 0.8, type: "sine", delay: 0.065 });
        break;
      case "errorSoft":
        tone(ctx, { freq: 260, endFreq: 210, duration: 0.09, gain: vol * 0.8, type: "triangle" });
        tone(ctx, { freq: 210, endFreq: 175, duration: 0.1, gain: vol * 0.7, type: "triangle", delay: 0.09 });
        break;
    }
  } catch {
    /* non-fatal audio errors ignored cleanly */
  }
}

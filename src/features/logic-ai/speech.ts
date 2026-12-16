"use client";

/**
 * Natural female Read-Aloud engine:
 * 1) Prefers studio-quality neural TTS (/api/logic/tts using Orpheus "hannah")
 *    when enabled and the message is not Tamil script.
 * 2) Seamlessly falls back to the highest-ranked natural/enhanced female
 *    device voice via Web Speech API with decimal-safe sentence pacing.
 */

const NATURAL_QUALITY = /\b(natural|online|neural|enhanced|premium|studio)\b/i;

const FEMALE_PREFERRED = [
  /aria/i, /jenny/i, /neerja/i, /swara/i, /ava/i, /zoe/i, /sonia/i, /libby/i,
  /pallavi/i, /veena/i, /vani/i, /heera/i, /kalpana/i,
  /google uk english female/i, /samantha/i, /noelle/i, /nicky/i, /allison/i,
  /karen/i, /moira/i, /tessa/i, /serena/i, /fiona/i, /victoria/i, /zira/i,
  /hazel/i, /susan/i, /stephanie/i, /joelle/i, /google us english/i,
  /female/i,
];

const MALE_EXCLUDE =
  /\b(male|rishi|daniel|alex|fred|aaron|arthur|albert|prabhat|ravi|madhur|guy|ryan|christopher|eric|steffan|david|mark|george|thomas|junior|ralph|reed|rocko|eddy|grandpa|bruce|gordon|lee|oliver|william|james)\b/i;

let voicesCache: SpeechSynthesisVoice[] = [];
let currentUtterance: SpeechSynthesisUtterance | null = null;
let currentAudio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let activeAbort: AbortController | null = null;
let activePlayToken = 0;
let neuralDisabledUntil = 0;

export function speechSupported(): boolean {
  if (typeof window === "undefined") return false;
  return "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!speechSupported()) return Promise.resolve([]);
  const now = window.speechSynthesis.getVoices();
  if (now.length) {
    voicesCache = now;
    return Promise.resolve(now);
  }
  return new Promise((resolve) => {
    const done = () => {
      voicesCache = window.speechSynthesis.getVoices();
      resolve(voicesCache);
    };
    window.speechSynthesis.addEventListener("voiceschanged", done, { once: true });
    setTimeout(done, 1200);
  });
}

/** Rank female, natural/neural voices cleanly above male or compact robotic voices. */
export function rankVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    const isMale = MALE_EXCLUDE.test(v.name) && !/female/i.test(v.name);
    if (isMale) s -= 220;
    if (NATURAL_QUALITY.test(v.name) && !isMale) s += 160;
    const idx = FEMALE_PREFERRED.findIndex((re) => re.test(v.name));
    if (idx >= 0) s += 120 - idx * 2;
    if (/^en-IN/i.test(v.lang)) s += 32;
    else if (/^en-GB|^en-US|^en-AU/i.test(v.lang)) s += 24;
    else if (/^en/i.test(v.lang)) s += 18;
    else if (/^ta/i.test(v.lang)) s += 12;
    if (/compact/i.test(v.name)) s -= 30;
    return s;
  };
  return [...voices].sort((a, b) => score(b) - score(a));
}

function plain(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " (code snippet omitted) ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>|]/g, "")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/(\d)\.(\d)/g, "$1 point $2")
    .replace(/\s+/g, " ")
    .trim();
}

function splitSentences(body: string): string[] {
  const chunks: string[] = [];
  const raw = body.split(/(?<=[.!?।])\s+|\n+/);
  for (const part of raw) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    // Merge very short fragments with the previous chunk for smooth cadence.
    if (chunks.length && chunks[chunks.length - 1].length < 40 && trimmed.length < 120) {
      chunks[chunks.length - 1] = `${chunks[chunks.length - 1]} ${trimmed}`;
    } else {
      chunks.push(trimmed);
    }
  }
  return chunks.length ? chunks : [body];
}

export function stopSpeaking() {
  activePlayToken += 1;
  activeAbort?.abort();
  activeAbort = null;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
  if (speechSupported()) {
    currentUtterance = null;
    window.speechSynthesis.cancel();
  }
}

async function tryNeuralGirlVoice(text: string, token: number): Promise<boolean> {
  if (typeof window === "undefined" || Date.now() < neuralDisabledUntil) return false;
  const ctrl = new AbortController();
  activeAbort = ctrl;
  try {
    const res = await fetch("/api/logic/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.slice(0, 3600), voice: "hannah" }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      if (res.status === 503 || res.status === 400) {
        neuralDisabledUntil = Date.now() + 5 * 60_000;
      }
      return false;
    }
    if (token !== activePlayToken) return true;
    const blob = await res.blob();
    if (token !== activePlayToken || !blob.size) return token !== activePlayToken;
    const url = URL.createObjectURL(blob);
    currentUrl = url;
    const audio = new Audio(url);
    currentAudio = audio;
    await new Promise<void>((resolve) => {
      audio.onended = () => resolve();
      audio.onerror = () => resolve();
      audio.play().catch(() => resolve());
    });
    if (currentUrl === url) {
      URL.revokeObjectURL(url);
      currentUrl = null;
    }
    if (currentAudio === audio) currentAudio = null;
    return true;
  } catch {
    return token !== activePlayToken;
  } finally {
    if (activeAbort === ctrl) activeAbort = null;
  }
}

/** Speak text in a natural female voice; resolves when finished or stopped. */
export async function speak(text: string, opts: { voiceName?: string; onEnd?: () => void } = {}): Promise<void> {
  stopSpeaking();
  const token = activePlayToken;
  const body = plain(text).slice(0, 6000);
  if (!body) {
    opts.onEnd?.();
    return;
  }

  const tamil = /[\u0B80-\u0BFF]/.test(body);
  // Try studio neural voice when no specific device voice was explicitly selected and text is non-Tamil.
  if (!tamil && !opts.voiceName && body.length <= 3600) {
    const played = await tryNeuralGirlVoice(body, token);
    if (played) {
      if (token === activePlayToken) opts.onEnd?.();
      return;
    }
  }

  if (!speechSupported() || token !== activePlayToken) {
    if (token === activePlayToken) opts.onEnd?.();
    return;
  }

  const voices = voicesCache.length ? voicesCache : await loadVoices();
  if (token !== activePlayToken) return;

  const ranked = rankVoices(voices);
  const voice =
    (opts.voiceName && voices.find((v) => v.name === opts.voiceName)) ||
    (tamil ? ranked.find((v) => /^ta/i.test(v.lang)) : undefined) ||
    ranked[0];

  const isNeural = !!voice && NATURAL_QUALITY.test(voice.name);
  const parts = splitSentences(body);

  await new Promise<void>((resolve) => {
    let i = 0;
    const next = () => {
      if (token !== activePlayToken || i >= parts.length) {
        currentUtterance = null;
        if (token === activePlayToken) opts.onEnd?.();
        return resolve();
      }
      const u = new SpeechSynthesisUtterance(parts[i++]);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = tamil ? "ta-IN" : "en-IN";
      }
      u.rate = isNeural ? 1.0 : 0.96;
      u.pitch = isNeural ? 1.0 : 1.03;
      currentUtterance = u;
      u.onend = () => (currentUtterance === u && token === activePlayToken ? next() : resolve());
      u.onerror = () => {
        currentUtterance = null;
        if (token === activePlayToken) opts.onEnd?.();
        resolve();
      };
      window.speechSynthesis.speak(u);
    };
    next();
  });
}

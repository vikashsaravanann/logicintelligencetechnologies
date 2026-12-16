"use client";

/**
 * Natural female Read-Aloud engine:
 * 1) Uses studio neural TTS (/api/logic/tts via Orpheus "hannah") when active.
 * 2) When device TTS is used, triggers synchronously within the tap gesture so
 *    iOS/macOS Safari and mobile Chrome never drop playback, choosing the most
 *    natural neural/online/enhanced female voice available on the device.
 */

const NATURAL_QUALITY = /\b(natural|online|neural|enhanced|premium|studio|siri)\b/i;

const FEMALE_PREFERRED = [
  /aria/i, /jenny/i, /neerja/i, /swara/i, /ava/i, /zoe/i, /noelle/i,
  /google uk english female/i, /sonia/i, /libby/i, /pallavi/i,
  /nicky/i, /allison/i, /samantha/i, /veena/i, /vani/i, /heera/i, /kalpana/i,
  /karen/i, /moira/i, /tessa/i, /serena/i, /fiona/i, /victoria/i, /zira/i,
  /hazel/i, /susan/i, /stephanie/i, /joelle/i, /google us english/i,
  /female/i,
];

const ROBOTIC_OR_NOVELTY =
  /\b(compact|albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|kathy|organ|princess|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;

const MALE_EXCLUDE =
  /\b(male|rishi|daniel|alex|fred|aaron|arthur|prabhat|ravi|madhur|guy|ryan|christopher|eric|steffan|david|mark|george|thomas|junior|ralph|bruce|gordon|lee|oliver|william|james)\b/i;

let voicesCache: SpeechSynthesisVoice[] = [];
let currentUtterance: SpeechSynthesisUtterance | null = null;
let currentAudio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let activeAbort: AbortController | null = null;
let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
let activePlayToken = 0;
let neuralDisabledUntil = 0;

export function speechSupported(): boolean {
  if (typeof window === "undefined") return false;
  return ("speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") || typeof Audio !== "undefined";
}

function nativeSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!nativeSpeechSupported()) return Promise.resolve([]);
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

/** Rank cloud/neural/enhanced natural female voices well above robotic compact or male voices. */
export function rankVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    const isMale = MALE_EXCLUDE.test(v.name) && !/female/i.test(v.name);
    if (isMale) s -= 400;
    if (ROBOTIC_OR_NOVELTY.test(v.name)) s -= 180;
    if (NATURAL_QUALITY.test(v.name) && !isMale) s += 260;
    if (!v.localService && !isMale) s += 110; // Chrome/Edge cloud neural voices sound significantly more natural than local compact voices
    const idx = FEMALE_PREFERRED.findIndex((re) => re.test(v.name));
    if (idx >= 0) s += 150 - idx * 3;
    if (/^en-IN/i.test(v.lang)) s += 26;
    else if (/^en-GB|^en-US|^en-AU/i.test(v.lang)) s += 22;
    else if (/^en/i.test(v.lang)) s += 16;
    else if (/^ta/i.test(v.lang)) s += 12;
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
    if (chunks.length && chunks[chunks.length - 1].length + trimmed.length < 180) {
      chunks[chunks.length - 1] = `${chunks[chunks.length - 1]} ${trimmed}`;
    } else {
      chunks.push(trimmed);
    }
  }
  return chunks.length ? chunks : [body];
}

function clearKeepAlive() {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
}

export function stopSpeaking() {
  activePlayToken += 1;
  clearKeepAlive();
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
  if (nativeSpeechSupported()) {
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

function playNativeSpeech(body: string, tamil: boolean, voices: SpeechSynthesisVoice[], token: number, opts: { voiceName?: string; onEnd?: () => void }): Promise<void> {
  const ranked = rankVoices(voices);
  const voice =
    (opts.voiceName && voices.find((v) => v.name === opts.voiceName)) ||
    (tamil ? ranked.find((v) => /^ta/i.test(v.lang)) : undefined) ||
    ranked[0];

  const isNatural = !!voice && (NATURAL_QUALITY.test(voice.name) || !voice.localService);
  const parts = splitSentences(body);

  return new Promise<void>((resolve) => {
    let i = 0;
    if (voice && !voice.localService) {
      // Prevent Chromium from stalling cloud voices after ~15s.
      keepAliveTimer = setInterval(() => {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 10_000);
    }
    const finish = () => {
      clearKeepAlive();
      currentUtterance = null;
      if (token === activePlayToken) opts.onEnd?.();
      resolve();
    };
    const next = () => {
      if (token !== activePlayToken || i >= parts.length) return finish();
      const u = new SpeechSynthesisUtterance(parts[i++]);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else {
        u.lang = tamil ? "ta-IN" : "en-IN";
      }
      u.rate = isNatural ? 1.0 : 0.96;
      u.pitch = isNatural ? 1.0 : 1.04;
      currentUtterance = u;
      u.onend = () => (currentUtterance === u && token === activePlayToken ? next() : resolve());
      u.onerror = () => finish();
      window.speechSynthesis.speak(u);
    };
    next();
  });
}

/** Speak text in a natural female voice; resolves when finished or stopped. */
export async function speak(text: string, opts: { voiceName?: string; neuralTts?: boolean; onEnd?: () => void } = {}): Promise<void> {
  stopSpeaking();
  const token = activePlayToken;
  const body = plain(text).slice(0, 6000);
  if (!body) {
    opts.onEnd?.();
    return;
  }

  const tamil = /[\u0B80-\u0BFF]/.test(body);
  // Only attempt neural fetch before speechSynthesis when the server confirmed neural TTS is active;
  // otherwise call speechSynthesis synchronously inside the tap gesture so Safari/mobile never blocks audio.
  if (opts.neuralTts && !tamil && !opts.voiceName && body.length <= 3600) {
    const played = await tryNeuralGirlVoice(body, token);
    if (played) {
      if (token === activePlayToken) opts.onEnd?.();
      return;
    }
  }

  if (!nativeSpeechSupported() || token !== activePlayToken) {
    if (token === activePlayToken) opts.onEnd?.();
    return;
  }

  // Use synchronously cached voices whenever available to preserve iOS/Safari user activation.
  const cached = voicesCache.length ? voicesCache : window.speechSynthesis.getVoices();
  if (cached.length) {
    voicesCache = cached;
    await playNativeSpeech(body, tamil, cached, token, opts);
    return;
  }

  const loaded = await loadVoices();
  if (token !== activePlayToken) return;
  await playNativeSpeech(body, tamil, loaded, token, opts);
}

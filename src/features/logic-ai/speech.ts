"use client";

/**
 * Instant-start Natural Female Read-Aloud engine:
 * 1) Normalizes Markdown, tables, headings, list bullets, currency, code blocks,
 *    and URLs into clean spoken prose (`toSpokenText`).
 * 2) Unlocks one persistent <audio> element synchronously inside the tap gesture
 *    so mobile Safari / Chrome NEVER blocks playback after async fetch.
 * 3) Sends a micro Chunk #1 (<= 160 chars, synthesized in < 1.2s) with 5.5s timeout
 *    while prefetching Chunks #2..N in parallel, emitting live M:SS countdown progress.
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

const SILENT_WAV_DATA_URI = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

let voicesCache: SpeechSynthesisVoice[] = [];
let currentUtterance: SpeechSynthesisUtterance | null = null;
let sharedAudio: HTMLAudioElement | null = null;
let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
let progressTimer: ReturnType<typeof setInterval> | null = null;
let activeAbort: AbortController | null = null;
let activePlayToken = 0;
let neuralDisabledUntil = 0;

export type SpeechProgress = {
  remainingSec: number;
  totalSec: number;
};

export function speechSupported(): boolean {
  if (typeof window === "undefined") return false;
  return ("speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined") || typeof Audio !== "undefined";
}

function nativeSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

/** Estimate total spoken duration in integer seconds (~14.5 chars/sec natural cadence). */
export function estimateSpeechDurationSec(spokenBody: string): number {
  const len = spokenBody.trim().length;
  if (!len) return 0;
  return Math.max(2, Math.round(len / 14.5));
}

export function formatSpeechTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

function unlockSharedAudioSync(): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  try {
    if (!sharedAudio) {
      sharedAudio = new Audio();
      sharedAudio.preload = "auto";
    }
    sharedAudio.muted = true;
    sharedAudio.src = SILENT_WAV_DATA_URI;
    void sharedAudio.play().catch(() => undefined);
    sharedAudio.pause();
    sharedAudio.muted = false;
    return sharedAudio;
  } catch {
    return null;
  }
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
    setTimeout(done, 800);
  });
}

/** Rank natural/neural/cloud female voices above robotic compact or male voices. */
export function rankVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    const isMale = MALE_EXCLUDE.test(v.name) && !/female/i.test(v.name);
    if (isMale) s -= 400;
    if (ROBOTIC_OR_NOVELTY.test(v.name)) s -= 180;
    if (NATURAL_QUALITY.test(v.name) && !isMale) s += 260;
    if (!v.localService && !isMale) s += 110;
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

/** Convert Markdown answers, tables, currency, code blocks & symbols into clean spoken prose. */
export function toSpokenText(markdown: string): string {
  const lines = markdown
    .replace(/```[\s\S]*?```/g, "\nCode example shown on screen.\n")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/https?:\/\/\S+/g, "")
    .split(/\r?\n/);

  const cleaned: string[] = [];
  for (const raw of lines) {
    let line = raw.trim();
    if (!line || /^\|?[\s:-]+(?:\|[\s:-]+)+\|?$/.test(line)) continue;
    if (line.startsWith("|") && line.endsWith("|")) {
      line = line
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean)
        .join(", ");
    }
    line = line
      .replace(/^#{1,6}\s+/, "")
      .replace(/^>\s*/, "")
      .replace(/^[-*•◦▪]\s+/, "")
      .replace(/^\d+[.)]\s+/, "")
      .replace(/[*_`~]/g, "")
      .replace(/₹\s?(\d[\d,]*(?:\.\d+)?)/g, "$1 rupees")
      .replace(/(\d+)\s*[×x]\s*(\d+)/gi, "$1 by $2")
      .replace(/(\d+)\s*×/g, "$1 times")
      .replace(/\s*→\s*/g, ", then ")
      .replace(/\s*·\s*/g, ", ")
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
      .replace(/\.\.+/g, ".")
      .replace(/([,;:])\s*\./g, "$1")
      .replace(/\s+/g, " ")
      .trim();

    if (!line) continue;
    if (!/[.!?।:]$/.test(line)) line += ".";
    cleaned.push(line);
  }

  return cleaned
    .join(" ")
    .replace(/(\d)\.(\d)/g, "$1 point $2")
    .replace(/\s+/g, " ")
    .trim();
}

export function chunkSpeechText(body: string, maxChars = 720): string[] {
  const sentences = body
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (!sentences.length) return [body.slice(0, maxChars)];
  const chunks: string[] = [];
  let buf = "";
  for (const s of sentences) {
    if (s.length > maxChars) {
      if (buf) {
        chunks.push(buf);
        buf = "";
      }
      for (let i = 0; i < s.length; i += maxChars) chunks.push(s.slice(i, i + maxChars));
      continue;
    }
    const candidate = buf ? `${buf} ${s}` : s;
    if (candidate.length > maxChars) {
      chunks.push(buf);
      buf = s;
    } else {
      buf = candidate;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

/** Make Chunk #1 short (~160 chars) for sub-1.5s voice startup while keeping rest ~650 chars. */
function buildFastStartChunks(body: string): string[] {
  const firstSplit = chunkSpeechText(body, 160);
  const first = firstSplit[0] ?? body.slice(0, 160);
  const restText = body.slice(first.length).trim();
  if (!restText) return [first];
  return [first, ...chunkSpeechText(restText, 650)].slice(0, 14);
}

function clearTimers() {
  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
  if (progressTimer) {
    clearInterval(progressTimer);
    progressTimer = null;
  }
}

export function stopSpeaking() {
  activePlayToken += 1;
  clearTimers();
  activeAbort?.abort();
  activeAbort = null;
  if (sharedAudio) {
    const oldSrc = sharedAudio.src;
    sharedAudio.onended = null;
    sharedAudio.onerror = null;
    sharedAudio.pause();
    sharedAudio.removeAttribute("src");
    if (oldSrc.startsWith("blob:")) URL.revokeObjectURL(oldSrc);
  }
  if (nativeSpeechSupported()) {
    currentUtterance = null;
    window.speechSynthesis.cancel();
  }
}

async function fetchOrpheusBlob(chunk: string, signal: AbortSignal, timeoutMs: number): Promise<Blob | null> {
  const reqCtrl = new AbortController();
  const onParentAbort = () => reqCtrl.abort();
  signal.addEventListener("abort", onParentAbort, { once: true });
  const timer = setTimeout(() => reqCtrl.abort(), timeoutMs);
  try {
    const res = await fetch("/api/logic/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: chunk, voice: "hannah" }),
      signal: reqCtrl.signal,
    });
    if (!res.ok) {
      if (res.status === 503 || res.status === 400) neuralDisabledUntil = Date.now() + 5 * 60_000;
      return null;
    }
    const blob = await res.blob();
    return blob.size ? blob : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onParentAbort);
  }
}

async function playOrpheusSequence(
  body: string,
  token: number,
  unlockedAudio: HTMLAudioElement | null,
  onProgress?: (p: SpeechProgress) => void,
): Promise<boolean> {
  if (typeof window === "undefined" || Date.now() < neuralDisabledUntil) return false;
  const chunks = buildFastStartChunks(body);
  const totalEstSec = estimateSpeechDurationSec(body);
  const ctrl = new AbortController();
  activeAbort = ctrl;

  const startedAt = Date.now();
  progressTimer = setInterval(() => {
    if (token !== activePlayToken) return;
    const elapsed = Math.floor((Date.now() - startedAt) / 1000);
    onProgress?.({ remainingSec: Math.max(0, totalEstSec - elapsed), totalSec: totalEstSec });
  }, 250);

  try {
    // 5.5s hard cap on Chunk #1 so mobile users never wait 40-50s before hearing voice.
    let nextPromise: Promise<Blob | null> | null = fetchOrpheusBlob(chunks[0], ctrl.signal, 5500);
    for (let i = 0; i < chunks.length; i++) {
      if (token !== activePlayToken) return true;
      const blob = await nextPromise;
      if (!blob) return i > 0;
      if (token !== activePlayToken) return true;
      nextPromise = i + 1 < chunks.length ? fetchOrpheusBlob(chunks[i + 1], ctrl.signal, 15_000).catch(() => null) : null;

      const url = URL.createObjectURL(blob);
      const audio = unlockedAudio ?? new Audio();
      sharedAudio = audio;
      audio.src = url;

      const playSucceeded = await new Promise<boolean>((resolve) => {
        audio.onended = () => resolve(true);
        audio.onerror = () => resolve(false);
        void audio.play().catch(() => resolve(false));
      });
      URL.revokeObjectURL(url);
      if (!playSucceeded) return i > 0;
    }
    return true;
  } catch {
    return token !== activePlayToken;
  } finally {
    clearTimers();
    if (activeAbort === ctrl) activeAbort = null;
  }
}

function playNativeSpeech(
  body: string,
  tamil: boolean,
  voices: SpeechSynthesisVoice[],
  token: number,
  opts: { voiceName?: string; onEnd?: () => void; onProgress?: (p: SpeechProgress) => void },
): Promise<void> {
  const ranked = rankVoices(voices);
  const voice =
    (opts.voiceName && voices.find((v) => v.name === opts.voiceName)) ||
    (tamil ? ranked.find((v) => /^ta/i.test(v.lang)) : undefined) ||
    ranked[0];

  const isNatural = !!voice && (NATURAL_QUALITY.test(voice.name) || !voice.localService);
  const parts = chunkSpeechText(body, 200);
  const totalSec = estimateSpeechDurationSec(body);
  const startedAt = Date.now();

  return new Promise<void>((resolve) => {
    let i = 0;
    progressTimer = setInterval(() => {
      if (token !== activePlayToken) return;
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      opts.onProgress?.({ remainingSec: Math.max(0, totalSec - elapsed), totalSec });
    }, 250);

    if (voice && !voice.localService) {
      keepAliveTimer = setInterval(() => {
        if (window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      }, 10_000);
    }
    const finish = () => {
      clearTimers();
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
      u.rate = isNatural ? 0.99 : 0.96;
      u.pitch = 1.0;
      currentUtterance = u;
      u.onend = () => (currentUtterance === u && token === activePlayToken ? next() : resolve());
      u.onerror = () => finish();
      window.speechSynthesis.speak(u);
    };
    setTimeout(next, 25);
  });
}

/** Speak text clearly in a natural female voice; resolves when finished or stopped. */
export async function speak(
  text: string,
  opts: { voiceName?: string; neuralTts?: boolean; onProgress?: (p: SpeechProgress) => void; onEnd?: () => void } = {},
): Promise<void> {
  // Synchronously unlock audio during tap gesture before any async fetch.
  const unlockedAudio = unlockSharedAudioSync();
  stopSpeaking();
  const token = activePlayToken;
  const body = toSpokenText(text).slice(0, 7200);
  if (!body) {
    opts.onEnd?.();
    return;
  }

  const totalSec = estimateSpeechDurationSec(body);
  opts.onProgress?.({ remainingSec: totalSec, totalSec });

  const tamil = /[\u0B80-\u0BFF]/.test(body);
  if (opts.neuralTts && !tamil && !opts.voiceName) {
    const played = await playOrpheusSequence(body, token, unlockedAudio, opts.onProgress);
    if (played) {
      if (token === activePlayToken) opts.onEnd?.();
      return;
    }
  }

  if (!nativeSpeechSupported() || token !== activePlayToken) {
    if (token === activePlayToken) opts.onEnd?.();
    return;
  }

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

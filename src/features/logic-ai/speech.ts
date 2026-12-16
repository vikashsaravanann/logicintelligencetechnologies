"use client";

/**
 * High-clarity natural female Read-Aloud engine:
 * 1) Normalizes Markdown, tables, headings, list bullets, currency, code blocks,
 *    and URLs into clean, natural spoken English/Tamil prose (`toSpokenText`).
 * 2) Uses studio Groq Orpheus ("hannah", WAV) in ~750-char prefetched chunks for
 *    smooth zero-gap playback across long English replies.
 * 3) Falls back synchronously (within the tap gesture) to ranked natural/neural
 *    female device voices via Web Speech API for Tamil script or offline mode.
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
let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
let activeAbort: AbortController | null = null;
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
    if (!line) continue;
    // Skip pure Markdown table alignment rows (| :--- | :---: |) or horizontal rules.
    if (/^\|?[\s:|-]{3,}\|?$/.test(line)) continue;
    if (/^\|.*\|$/.test(line)) {
      const cells = line
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim())
        .filter(Boolean);
      if (!cells.length) continue;
      line = cells.join(", ") + ".";
    }
    line = line
      .replace(/^#{1,6}\s+(.+)$/, "$1.")
      .replace(/^\s*(?:[-*•]+|\d+[.)])\s+(.+)$/, "$1.")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/[*_~>]/g, "")
      .replace(/₹\s?(\d[\d,]*(?:\.\d+)?)/g, "$1 rupees")
      .replace(/(\d+)\s*[×x]\s*(\d+)/gi, "$1 by $2")
      .replace(/(\d+)\s*×/g, "$1 times")
      .replace(/\s*→\s*/g, ", then ")
      .replace(/\s*·\s*/g, ", ")
      // Strip decorative symbols & emoji ranges that TTS reads literally or stumbles on.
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
    const oldSrc = currentAudio.src;
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
    if (oldSrc.startsWith("blob:")) URL.revokeObjectURL(oldSrc);
  }
  if (nativeSpeechSupported()) {
    currentUtterance = null;
    window.speechSynthesis.cancel();
  }
}

async function fetchOrpheusBlob(chunk: string, signal: AbortSignal): Promise<Blob | null> {
  const res = await fetch("/api/logic/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: chunk, voice: "hannah" }),
    signal,
  });
  if (!res.ok) {
    if (res.status === 503 || res.status === 400) neuralDisabledUntil = Date.now() + 5 * 60_000;
    return null;
  }
  const blob = await res.blob();
  return blob.size ? blob : null;
}

async function playOrpheusSequence(body: string, token: number): Promise<boolean> {
  if (typeof window === "undefined" || Date.now() < neuralDisabledUntil) return false;
  const chunks = chunkSpeechText(body, 720).slice(0, 12);
  const ctrl = new AbortController();
  activeAbort = ctrl;
  try {
    let nextPromise: Promise<Blob | null> | null = fetchOrpheusBlob(chunks[0], ctrl.signal);
    for (let i = 0; i < chunks.length; i++) {
      if (token !== activePlayToken) return true;
      const blob = await nextPromise;
      if (!blob) return i > 0;
      if (token !== activePlayToken) return true;
      nextPromise = i + 1 < chunks.length ? fetchOrpheusBlob(chunks[i + 1], ctrl.signal).catch(() => null) : null;
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      currentAudio = audio;
      await new Promise<void>((resolve) => {
        audio.onended = () => resolve();
        audio.onerror = () => resolve();
        audio.play().catch(() => resolve());
      });
      URL.revokeObjectURL(url);
      if (currentAudio === audio) currentAudio = null;
    }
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
  const parts = chunkSpeechText(body, 200);

  return new Promise<void>((resolve) => {
    let i = 0;
    if (voice && !voice.localService) {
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
      u.rate = isNatural ? 0.99 : 0.96;
      u.pitch = 1.0;
      currentUtterance = u;
      u.onend = () => (currentUtterance === u && token === activePlayToken ? next() : resolve());
      u.onerror = () => finish();
      window.speechSynthesis.speak(u);
    };
    setTimeout(next, 45);
  });
}

/** Speak text clearly in a natural female voice; resolves when finished or stopped. */
export async function speak(text: string, opts: { voiceName?: string; neuralTts?: boolean; onEnd?: () => void } = {}): Promise<void> {
  stopSpeaking();
  const token = activePlayToken;
  const body = toSpokenText(text).slice(0, 7200);
  if (!body) {
    opts.onEnd?.();
    return;
  }

  const tamil = /[\u0B80-\u0BFF]/.test(body);
  if (opts.neuralTts && !tamil && !opts.voiceName) {
    const played = await playOrpheusSequence(body, token);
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

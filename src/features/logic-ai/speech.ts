"use client";

/**
 * Read-aloud with the browser's own speech engine (no server, no cost).
 * A clear female voice is picked first; Tamil text uses a Tamil voice when
 * the device has one.
 */

const FEMALE_PREFERRED = [
  /neerja/i, /veena/i, /heera/i, /pallavi/i, /kalpana/i, /swara/i, // Indian English / Indian voices
  /google uk english female/i, /samantha/i, /aria/i, /jenny/i, /sonia/i, /libby/i, /zira/i, /karen/i, /moira/i, /tessa/i, /fiona/i, /victoria/i, /serena/i,
  /female/i,
];

let voicesCache: SpeechSynthesisVoice[] = [];

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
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

/** Female voices first, English and Indian voices before others. */
export function rankVoices(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    const idx = FEMALE_PREFERRED.findIndex((re) => re.test(v.name));
    if (idx >= 0) s += 100 - idx;
    if (/^en-IN/i.test(v.lang)) s += 30;
    else if (/^en/i.test(v.lang)) s += 20;
    else if (/^ta/i.test(v.lang)) s += 10;
    if (/male/i.test(v.name) && !/female/i.test(v.name)) s -= 80;
    return s;
  };
  return [...voices].sort((a, b) => score(b) - score(a));
}

function plain(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " (code block) ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>|]/g, "")
    .replace(/^\s*[-•]\s+/gm, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

let current: SpeechSynthesisUtterance | null = null;

export function stopSpeaking() {
  if (!speechSupported()) return;
  current = null;
  window.speechSynthesis.cancel();
}

/** Speak the text; resolves when finished or stopped. */
export async function speak(text: string, opts: { voiceName?: string; onEnd?: () => void } = {}): Promise<void> {
  if (!speechSupported()) return;
  stopSpeaking();
  const voices = voicesCache.length ? voicesCache : await loadVoices();
  const body = plain(text).slice(0, 6000);
  const tamil = /[஀-௿]/.test(body);
  const ranked = rankVoices(voices);
  const voice =
    (opts.voiceName && voices.find((v) => v.name === opts.voiceName)) ||
    (tamil ? voices.find((v) => /^ta/i.test(v.lang)) : undefined) ||
    ranked[0];
  // Chrome stops long utterances, so speak sentence by sentence.
  const parts = body.match(/[^.!?।\n]+[.!?।]?/g) ?? [body];
  await new Promise<void>((resolve) => {
    let i = 0;
    const next = () => {
      if (i >= parts.length) {
        current = null;
        opts.onEnd?.();
        return resolve();
      }
      const u = new SpeechSynthesisUtterance(parts[i++].trim());
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      } else u.lang = tamil ? "ta-IN" : "en-IN";
      u.rate = 1;
      u.pitch = 1.05;
      current = u;
      u.onend = () => (current === u ? next() : resolve());
      u.onerror = () => {
        current = null;
        opts.onEnd?.();
        resolve();
      };
      window.speechSynthesis.speak(u);
    };
    next();
  });
}

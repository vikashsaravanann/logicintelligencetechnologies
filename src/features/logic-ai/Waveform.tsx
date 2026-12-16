"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Square } from "lucide-react";

const BARS = 15;
const DOTS = 6;

/** Colour along the bar row: faint lavender → violet → bright blue (as in the reference). */
function barColor(i: number): string {
  const t = i / (BARS - 1);
  const from = [224, 222, 255];
  const mid = [167, 139, 250];
  const to = [59, 130, 246];
  const mix = (a: number[], b: number[], k: number) => a.map((v, j) => Math.round(v + (b[j] - v) * k));
  const c = t < 0.55 ? mix(from, mid, t / 0.55) : mix(mid, to, (t - 0.55) / 0.45);
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

/** Bars + tapering dots. `levels` are 0..1 per bar; when absent the bars pulse on their own. */
function Bars({ levels }: { levels?: number[] }) {
  return (
    <div className="flex h-12 min-w-0 flex-1 items-center gap-[5px] overflow-hidden" aria-hidden>
      {Array.from({ length: BARS }, (_, i) => {
        const lvl = levels?.[i];
        const h = lvl === undefined ? undefined : `${Math.max(28, Math.round(lvl * 100))}%`;
        return (
          <span
            key={i}
            className={`w-[clamp(9px,2.6vw,13px)] shrink-0 rounded-full ${lvl === undefined ? "motion-safe:animate-[lit-ws-bar_1.1s_ease-in-out_infinite]" : "transition-[height] duration-75"}`}
            style={{
              height: h ?? "70%",
              background: barColor(i),
              opacity: 0.35 + (i / BARS) * 0.65,
              animationDelay: lvl === undefined ? `${(i % 5) * 0.12}s` : undefined,
            }}
          />
        );
      })}
      {Array.from({ length: DOTS }, (_, i) => (
        <span key={`d${i}`} className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: i === 0 ? "#3B82F6" : "#C7D2FE", opacity: 1 - i * 0.13 }} />
      ))}
    </div>
  );
}

/** Shown under a reply while it is being read aloud. */
export function SpeakingBar({ onStop }: { onStop: () => void }) {
  return (
    <div className="flex max-w-md items-center gap-3 rounded-[28px] border border-black/10 bg-white px-5 py-2.5 shadow-[0_10px_30px_-18px_rgba(11,37,69,0.4)]" role="status" aria-label="Reading the reply aloud">
      <Bars />
      <button type="button" onClick={onStop} className="grid h-11 w-14 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-900 hover:bg-slate-200" aria-label="Stop reading">
        <Square className="h-4 w-4 fill-current" />
      </button>
    </div>
  );
}

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

export function voiceInputSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
}

/**
 * Voice input: the live waveform from the microphone, with ■ Stop and ↑ Send.
 * Speech is turned into text by the browser.
 */
export function VoiceInputBar({ lang, onText, onSend, onCancel }: { lang: string; onText: (t: string) => void; onSend: (t: string) => void; onCancel: () => void }) {
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0.3));
  const textRef = useRef("");
  const recRef = useRef<Recognition | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let raf = 0;
    let stopped = false;

    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (Ctor) {
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      let finalText = "";
      rec.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) finalText += r[0].transcript + " ";
          else interim += r[0].transcript;
        }
        textRef.current = (finalText + interim).trim();
        onText(textRef.current);
      };
      rec.onend = () => {
        if (!stopped) {
          try {
            rec.start();
          } catch {
            /* already running */
          }
        }
      };
      rec.onerror = () => undefined;
      try {
        rec.start();
      } catch {
        /* ignore */
      }
      recRef.current = rec;
    }

    void (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser();
        an.fftSize = 64;
        src.connect(an);
        const data = new Uint8Array(an.frequencyBinCount);
        const tick = () => {
          an.getByteFrequencyData(data);
          const next = Array.from({ length: BARS }, (_, i) => Math.min(1, (data[Math.min(data.length - 1, i + 1)] ?? 0) / 200));
          setLevels(next);
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        /* no mic permission: bars keep their gentle default */
      }
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      try {
        recRef.current?.stop();
      } catch {
        /* ignore */
      }
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close();
    };
  }, [lang, onText]);

  return (
    <div className="lit-sheet rounded-[30px] border border-black/10 bg-white px-5 pb-3 pt-3 shadow-[0_10px_40px_-18px_rgba(11,37,69,0.45)]" role="group" aria-label="Voice input">
      <Bars levels={levels} />
      <div className="mt-2 flex items-center justify-end gap-3">
        <button type="button" onClick={onCancel} className="grid h-12 w-[72px] place-items-center rounded-full bg-slate-100 text-slate-950 hover:bg-slate-200" aria-label="Stop listening">
          <Square className="h-[18px] w-[18px] fill-current" />
        </button>
        <button type="button" onClick={() => onSend(textRef.current)} className="grid h-12 w-[72px] place-items-center rounded-full bg-[#4472EE] text-white hover:bg-[#3A63D8]" aria-label="Send">
          <ArrowUp className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}

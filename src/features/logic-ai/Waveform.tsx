"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2, Square } from "lucide-react";

const TOTAL_DOTS = 24;
const BAR_MAX_PX = 38;
const BAR_MIN_PX = 8;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Full 100% edge-to-edge gradient strip across ALL bars (0 left -> TOTAL_DOTS-1 right):
 * smooth lavender-sky entry on far left gliding seamlessly into vibrant luminous cobalt/blue at right.
 */
function dotVisual(i: number, level: number): { background: string; opacity: number; glow: boolean } {
  const t = i / Math.max(1, TOTAL_DOTS - 1); // 0..1 across full 100% width
  const r = Math.round(147 + (29 - 147) * t);
  const g = Math.round(197 + (78 - 197) * t);
  const b = Math.round(253 + (235 - 253) * t);
  const baseOpacity = 0.34 + 0.66 * Math.pow(t, 0.72);
  const boost = level > 0.1 ? Math.min(1, baseOpacity + level * 0.35) : baseOpacity;
  return {
    background: `rgb(${r},${g},${b})`,
    opacity: boost,
    glow: level > 0.32,
  };
}

/** 100% edge-to-edge right-to-left scrolling wave bars (zero dead static right dots). */
function Bars({ levels }: { levels: number[] }) {
  return (
    <div className="flex h-11 min-w-0 flex-1 items-center justify-between gap-[3px] px-0.5 sm:gap-1.5" aria-hidden>
      {Array.from({ length: TOTAL_DOTS }, (_, i) => {
        const lvl = clamp01(levels[i] ?? 0);
        const heightPx = Math.round(BAR_MIN_PX + lvl * (BAR_MAX_PX - BAR_MIN_PX));
        const vis = dotVisual(i, lvl);
        return (
          <span
            key={i}
            className="w-[6.5px] sm:w-[8px] shrink-0 rounded-full transition-[height,opacity] duration-75 ease-out"
            style={{
              height: `${heightPx}px`,
              background: vis.background,
              opacity: vis.opacity,
              boxShadow: vis.glow ? "0 0 10px rgba(37, 99, 235, 0.35)" : undefined,
            }}
          />
        );
      })}
    </div>
  );
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Shown under a reply while it is being read aloud: 100% R-to-L running wave + live M:SS countdown timer. */
export function SpeakingBar({
  onStop,
  remainingSec = 0,
}: {
  onStop: () => void;
  remainingSec?: number;
}) {
  const [levels, setLevels] = useState<number[]>(() => Array(TOTAL_DOTS).fill(0.28));

  useEffect(() => {
    let phase = 0;
    const id = setInterval(() => {
      phase += 0.38;
      // Moving wave traveling smoothly from far-right index 23 -> far-left index 0
      const frame = Array.from({ length: TOTAL_DOTS }, (_, i) => {
        const waveA = 0.5 + 0.5 * Math.sin(i * 0.55 + phase);
        const waveB = 0.5 + 0.5 * Math.cos(i * 0.92 + phase * 1.45);
        return clamp01(0.16 + waveA * 0.52 + waveB * 0.32);
      });
      setLevels(frame);
    }, 55);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className="lit-popover flex w-full max-w-md items-center gap-2.5 rounded-[28px] px-4 py-2 sm:px-5 sm:py-2.5"
      role="status"
      aria-label="Reading the reply aloud"
    >
      <Bars levels={levels} />
      <span
        className="shrink-0 rounded-full bg-[var(--lit-ws-tint,rgba(15,23,42,0.06))] px-2.5 py-1 font-mono text-[12px] font-semibold tabular-nums text-[var(--lit-ink,#0F172A)]"
        aria-live="off"
      >
        {formatClock(remainingSec)}
      </span>
      <button
        type="button"
        onClick={onStop}
        className="grid h-10 w-12 sm:h-11 sm:w-14 shrink-0 place-items-center rounded-full bg-[var(--lit-ws-tint,rgba(15,23,42,0.06))] text-[var(--lit-ink,#0F172A)] hover:bg-[var(--lit-ws-tint-hover,rgba(15,23,42,0.12))]"
        aria-label="Stop reading"
      >
        <Square className="h-4 w-4 fill-current" />
      </button>
    </div>
  );
}

type SpeechResultItem = {
  isFinal: boolean;
  0: { transcript: string };
};

type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  start: () => void;
  stop: () => void;
  abort?: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<SpeechResultItem> }) => void) | null;
  onspeechstart?: (() => void) | null;
  onsoundstart?: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
};

export function voiceInputSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return Boolean(navigator.mediaDevices?.getUserMedia || w.SpeechRecognition || w.webkitSpeechRecognition);
}

function joinTranscript(a: string, b: string): string {
  const left = a.trim();
  const right = b.trim();
  if (!left) return right;
  if (!right) return left;
  return `${left} ${right}`;
}

function pickRecorderMime(): string | undefined {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") return undefined;
  for (const mime of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return undefined;
}

/**
 * Voice input: 100% R-to-L live speech waveform + hybrid capture
 * (instant browser SpeechRecognition preview + universal MediaRecorder -> Groq Whisper
 * fallback across Android, iOS, MacBook, Desktop, Laptop and Smart TVs).
 */
export function VoiceInputBar({
  lang,
  onText,
  onSend,
  onCancel,
}: {
  lang: string;
  onText: (t: string) => void;
  onSend: (t: string) => void;
  onCancel: () => void;
}) {
  const [levels, setLevels] = useState<number[]>(() => Array(TOTAL_DOTS).fill(0));
  const [micError, setMicError] = useState<string | null>(null);
  const [preview, setPreview] = useState("");
  const [finalizing, setFinalizing] = useState(false);
  const textRef = useRef("");
  const recRef = useRef<Recognition | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recorderMimeRef = useRef("audio/webm");
  const stopAudioRef = useRef<(() => void) | null>(null);
  const onTextRef = useRef(onText);
  useEffect(() => {
    onTextRef.current = onText;
  }, [onText]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;
    let raf = 0;
    let stopped = false;

    const committedRef = { current: "" };
    const sessionFinalRef = { current: "" };
    let errorRetries = 0;
    let restartTimer: ReturnType<typeof setTimeout> | null = null;
    let hasAcousticInput = false;
    let speechPulse = 0;

    const w = window as unknown as {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;

    const startRecognition = () => {
      if (stopped || !Ctor) return;
      const rec = new Ctor();
      rec.lang = lang || "en-IN";
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      sessionFinalRef.current = "";

      rec.onsoundstart = () => {
        speechPulse = Math.max(speechPulse, 0.55);
      };
      rec.onspeechstart = () => {
        speechPulse = Math.max(speechPulse, 0.85);
      };

      rec.onresult = (e) => {
        errorRetries = 0;
        speechPulse = 0.85;
        let finalBuf = "";
        let interimBuf = "";
        for (let i = 0; i < e.results.length; i++) {
          const r = e.results[i];
          const piece = r[0]?.transcript ?? "";
          if (r.isFinal) finalBuf = joinTranscript(finalBuf, piece);
          else interimBuf = joinTranscript(interimBuf, piece);
        }
        sessionFinalRef.current = finalBuf;
        const full = joinTranscript(committedRef.current, joinTranscript(finalBuf, interimBuf));
        textRef.current = full;
        setPreview(full);
        onTextRef.current(full);
      };

      rec.onerror = (e) => {
        const code = e?.error ?? "";
        if (code === "no-speech" || code === "aborted") return;
        const hasRecorder = Boolean(recorderRef.current && recorderRef.current.state === "recording");
        if ((code === "not-allowed" || code === "service-not-allowed") && !hasRecorder) {
          stopped = true;
          setMicError("Microphone permission is blocked. Allow microphone access and try again.");
          return;
        }
        // Whenever MediaRecorder is capturing audio cleanly, silently stay in Whisper mode instead of failing.
        if (hasRecorder) return;
        errorRetries += 1;
        if (errorRetries > 2) {
          stopped = true;
          setMicError("Live voice capture switched off. Tap Stop to transcribe recorded audio or type.");
        }
      };

      rec.onend = () => {
        if (sessionFinalRef.current) {
          committedRef.current = joinTranscript(committedRef.current, sessionFinalRef.current);
          sessionFinalRef.current = "";
          textRef.current = committedRef.current;
          setPreview(committedRef.current);
          onTextRef.current(committedRef.current);
        }
        if (!stopped && (!recorderRef.current || recorderRef.current.state !== "recording")) {
          restartTimer = setTimeout(() => {
            if (!stopped) startRecognition();
          }, 160);
        }
      };

      recRef.current = rec;
      try {
        rec.start();
      } catch {
        /* ignore concurrent start */
      }
    };

    // Live 100% edge-to-edge scrolling waveform feeding right edge (TOTAL_DOTS - 1) -> left (0).
    const history = Array(TOTAL_DOTS).fill(0);
    let smoothEnv = 0;
    let noiseFloor = 0.004;
    let peakTrack = 0.055;
    let lastShift = performance.now();
    let analyser: AnalyserNode | null = null;
    let timeData: Uint8Array<ArrayBuffer> | null = null;
    let freqData: Uint8Array<ArrayBuffer> | null = null;
    let silentGain: GainNode | null = null;

    const tick = (now: number) => {
      if (stopped) return;
      if (ctx && ctx.state === "suspended") {
        void ctx.resume().catch(() => undefined);
      }
      let sample = 0;
      if (hasAcousticInput && analyser && timeData && freqData) {
        analyser.getByteTimeDomainData(timeData);
        analyser.getByteFrequencyData(freqData);
        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / timeData.length);
        let bandSum = 0;
        const binEnd = Math.min(freqData.length, 44);
        for (let i = 2; i < binEnd; i++) bandSum += freqData[i];
        const bandLevel = bandSum / (Math.max(1, binEnd - 2) * 255);

        const combined = Math.max(rms, bandLevel * 0.22);
        if (combined < noiseFloor * 1.45) {
          noiseFloor = noiseFloor * 0.96 + combined * 0.04;
        } else {
          noiseFloor = noiseFloor * 0.995 + Math.min(noiseFloor, combined) * 0.005;
        }
        const floor = Math.max(0.003, noiseFloor * 1.35);
        peakTrack = Math.max(0.045, Math.min(0.24, Math.max(peakTrack * 0.992, combined - floor)));
        const raw = combined <= floor ? 0 : Math.min(1, Math.pow((combined - floor) / peakTrack, 0.68));
        speechPulse *= 0.88;
        sample = Math.max(raw, speechPulse * 0.65);
      } else {
        speechPulse *= 0.9;
        sample = speechPulse > 0.04 ? Math.min(1, speechPulse * (0.72 + 0.28 * Math.sin(now / 65))) : 0;
      }

      smoothEnv = sample > smoothEnv ? smoothEnv * 0.3 + sample * 0.7 : smoothEnv * 0.74 + sample * 0.26;

      if (now - lastShift >= 46) {
        lastShift = now;
        history.shift();
        history.push(smoothEnv);
      } else {
        history[TOTAL_DOTS - 1] = Math.max(history[TOTAL_DOTS - 1], smoothEnv);
      }

      setLevels([...history]);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    stopAudioRef.current = () => {
      stopped = true;
      if (restartTimer) clearTimeout(restartTimer);
      cancelAnimationFrame(raf);
      try {
        recRef.current?.stop();
      } catch {
        /* ignore */
      }
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      void ctx?.close().catch(() => undefined);
      ctx = null;
    };

    void (async () => {
      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx && !stopped) {
            ctx = new AudioCtx();
            if (ctx.state === "suspended") await ctx.resume().catch(() => undefined);
          }
          stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          });
          if (stopped) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          if (typeof MediaRecorder !== "undefined") {
            try {
              const mime = pickRecorderMime();
              const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
              recorderMimeRef.current = mr.mimeType || mime || "audio/webm";
              chunksRef.current = [];
              mr.ondataavailable = (ev) => {
                if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
              };
              mr.start(250);
              recorderRef.current = mr;
            } catch {
              /* continue cleanly with analyser + SpeechRecognition */
            }
          }
          if (ctx) {
            if (ctx.state === "suspended") await ctx.resume().catch(() => undefined);
            const src = ctx.createMediaStreamSource(stream);
            const an = ctx.createAnalyser();
            an.fftSize = 512;
            an.smoothingTimeConstant = 0.45;
            silentGain = ctx.createGain();
            silentGain.gain.value = 0;
            src.connect(an);
            an.connect(silentGain);
            silentGain.connect(ctx.destination);
            analyser = an;
            timeData = new Uint8Array(new ArrayBuffer(an.fftSize));
            freqData = new Uint8Array(new ArrayBuffer(an.frequencyBinCount));
            hasAcousticInput = true;
          }
        } catch {
          if (!Ctor) {
            setMicError("Could not access microphone. Allow microphone permission in browser settings and try again.");
            return;
          }
        }
      } else if (!Ctor) {
        setMicError("Voice input is not supported in this browser.");
        return;
      }
      if (Ctor && !stopped) {
        startRecognition();
      }
    })();

    return () => {
      try {
        if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
      } catch {
        /* ignore */
      }
      stopAudioRef.current?.();
    };
  }, [lang]);

  const finishRecording = async (shouldSend: boolean) => {
    if (finalizing) return;
    setFinalizing(true);
    try {
      const mr = recorderRef.current;
      if (mr && mr.state !== "inactive") {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 900);
          mr.addEventListener(
            "stop",
            () => {
              clearTimeout(timer);
              resolve();
            },
            { once: true },
          );
          try {
            mr.stop();
          } catch {
            clearTimeout(timer);
            resolve();
          }
        });
      }
      stopAudioRef.current?.();

      let finalText = textRef.current.trim();
      if (!finalText && chunksRef.current.length > 0) {
        const mime = recorderMimeRef.current || "audio/webm";
        const ext = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
        const blob = new Blob(chunksRef.current, { type: mime });
        if (blob.size > 400) {
          const form = new FormData();
          form.append("file", blob, `voice.${ext}`);
          form.append("lang", lang);
          const res = await fetch("/api/logic/transcribe", { method: "POST", body: form });
          if (res.ok) {
            const j = (await res.json().catch(() => ({}))) as { text?: string };
            if (j.text?.trim()) finalText = j.text.trim();
          } else {
            const errBody = (await res.json().catch(() => ({}))) as { error?: string };
            setMicError(errBody.error || "Could not transcribe voice clip right now.");
          }
        }
      }

      if (finalText) {
        onTextRef.current(finalText);
        setPreview(finalText);
      }
      if (shouldSend) {
        if (finalText) onSend(finalText);
        else onCancel();
      } else {
        onCancel();
      }
    } finally {
      setFinalizing(false);
    }
  };

  return (
    <div className="lit-popover lit-sheet rounded-[30px] px-4 pb-3 pt-3 sm:px-5" role="group" aria-label="Voice input">
      <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5 text-[12px] text-[var(--lit-text-muted,#52677C)]">
        <span className="truncate font-medium">
          {finalizing
            ? "Preparing transcript…"
            : preview
              ? preview
              : "Listening… speak naturally (English, Tamil or Tanglish)"}
        </span>
      </div>
      <Bars levels={levels} />
      {micError ? (
        <p role="alert" className="mt-1.5 text-[12px] text-red-600">
          {micError}
        </p>
      ) : null}
      <div className="mt-2.5 flex items-center justify-end gap-2.5 sm:gap-3">
        <button
          type="button"
          disabled={finalizing}
          onClick={() => void finishRecording(false)}
          className="grid h-11 w-[68px] sm:h-12 sm:w-[72px] place-items-center rounded-full bg-[var(--lit-ws-tint,rgba(15,23,42,0.06))] text-[var(--lit-ink,#0F172A)] hover:bg-[var(--lit-ws-tint-hover,rgba(15,23,42,0.12))] disabled:opacity-60"
          aria-label="Stop listening and review text"
        >
          {finalizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-[17px] w-[17px] fill-current" />}
        </button>
        <button
          type="button"
          disabled={finalizing}
          onClick={() => void finishRecording(true)}
          className="grid h-11 w-[68px] sm:h-12 sm:w-[72px] place-items-center rounded-full bg-[#2563EB] text-white hover:bg-[#1D4ED8] disabled:opacity-60"
          aria-label="Send voice message"
        >
          {finalizing ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowUp className="h-5 w-5 sm:h-6 sm:w-6" />}
        </button>
      </div>
    </div>
  );
}

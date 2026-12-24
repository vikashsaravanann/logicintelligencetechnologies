"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Loader2, Mail, Moon, Sun } from "lucide-react";
import { COMPANY } from "@/config/company";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { getClientSupabase } from "@/lib/supabase/client";
import { triggerSensory } from "@/lib/sensory/useSensory";
import { AmbientMotionBackground } from "@/components/motion/AmbientMotionBackground";
import { SPRING_GENTLE, SPRING_SHEET, SPRING_SNAPPY } from "./motion";
import {
  cancelDesktopLoopbackOAuthListener,
  generateOAuthState,
  hasTauriRuntime,
  isCapacitorNative,
  openDesktopExternalUrl,
  startDesktopLoopbackOAuthListener,
} from "./useDesktopShell";
import type { LogicThemeMode } from "../logic-theme";

const HERO_PORTRAIT_VIDEOS = [
  { src: "/videos/portrait/r1-preview.mp4", poster: "/videos/posters/r1.jpg", label: "Architecture & Code" },
  { src: "/videos/portrait/r2-preview.mp4", poster: "/videos/posters/r2.jpg", label: "Research & Study" },
  { src: "/videos/portrait/r6-preview.mp4", poster: "/videos/posters/r6.jpg", label: "MCP & CLI Agents" },
] as const;

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.14 3.56-8.84z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.11z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.61l4 3.11C6.22 6.87 8.87 4.76 12 4.76z" />
    </svg>
  );
}

function GitHubGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className="h-4 w-4 shrink-0">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

/**
 * Single-viewport (`h-dvh w-screen overflow-hidden`, zero vertical scroll) Login Surface:
 * - On Desktop (`variant="desktop"`): Left Liquid Glass auth card + Right trimmed 9:16 portrait video,
 *   strictly removing ONLY the 3 excluded controls (header Beta badge, header Download button, bottom Download link).
 * - On Mobile (`variant="mobile"`): Crisp thumb-aligned single-screen Liquid Glass auth card.
 */
export function DesktopLogin({
  welcomeName,
  oauthStateRef,
  externalError,
  onClearExternalError,
  onSignedIn,
  variant = "desktop",
  resolvedTheme = "light",
  onToggleTheme,
}: {
  welcomeName?: string | null;
  oauthStateRef?: React.MutableRefObject<string | null>;
  externalError?: string | null;
  onClearExternalError?: () => void;
  onSignedIn: (displayName: string) => void;
  variant?: "desktop" | "mobile";
  resolvedTheme?: "light" | "dark";
  onToggleTheme?: (mode: LogicThemeMode) => void;
}) {
  const [oauthWaiting, setOauthWaiting] = useState<"google" | "github" | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heroIdx, setHeroIdx] = useState(0);

  const visibleError = error || externalError || null;
  const currentVideo = HERO_PORTRAIT_VIDEOS[heroIdx] ?? HERO_PORTRAIT_VIDEOS[0];

  useEffect(() => {
    if (!oauthWaiting) {
      setTimedOut(false);
      return;
    }
    const timer = setTimeout(() => setTimedOut(true), 90_000);
    return () => clearTimeout(timer);
  }, [oauthWaiting]);

  useEffect(() => {
    if (externalError) {
      triggerSensory("error");
      setOauthWaiting(null);
      setTimedOut(false);
    }
  }, [externalError]);

  async function startOAuth(provider: "google" | "github") {
    triggerSensory("connect_pulse");
    setError(null);
    onClearExternalError?.();
    setTimedOut(false);
    setOauthWaiting(provider);

    try {
      const state = generateOAuthState();
      if (oauthStateRef) oauthStateRef.current = state;

      // Native Mobile App (Capacitor) uses system browser -> custom `logic-si://auth/callback`
      if (isCapacitorNative()) {
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        const startUrl = new URL(`${origin}/api/auth/desktop/start`);
        startUrl.searchParams.set("provider", provider);
        startUrl.searchParams.set("state", state);
        startUrl.searchParams.set("client", "mobile");
        await openDesktopExternalUrl(startUrl.toString());
        return;
      }

      if (hasTauriRuntime()) {
        const port = await startDesktopLoopbackOAuthListener(state);
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        const startUrl = new URL(`${origin}/api/auth/desktop/start`);
        startUrl.searchParams.set("provider", provider);
        startUrl.searchParams.set("state", state);
        if (port) startUrl.searchParams.set("port", String(port));
        await openDesktopExternalUrl(startUrl.toString());
        return;
      }

      const supabase = getClientSupabase();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        variant === "desktop" ? "/logic?desktop=1" : "/logic",
      )}`;
      const { data, error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: callbackUrl,
          skipBrowserRedirect: true,
          queryParams:
            provider === "google" ? { access_type: "offline", prompt: "select_account" } : undefined,
        },
      });
      if (oauthErr || !data?.url) throw oauthErr || new Error("Unable to start sign-in.");
      await openDesktopExternalUrl(data.url);
    } catch (err) {
      triggerSensory("error");
      setOauthWaiting(null);
      setError(err instanceof Error ? err.message : "Could not launch sign-in.");
    }
  }

  function cancelOAuth() {
    triggerSensory("drawer_close");
    if (oauthStateRef) oauthStateRef.current = null;
    void cancelDesktopLoopbackOAuthListener();
    setOauthWaiting(null);
    setTimedOut(false);
    setError(null);
    onClearExternalError?.();
  }

  async function sendEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    triggerSensory("send");
    setBusy(true);
    setError(null);
    try {
      const supabase = getClientSupabase();
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true },
      });
      if (otpErr) throw otpErr;
      setOtpSent(true);
    } catch (err) {
      triggerSensory("error");
      setError(err instanceof Error ? err.message : "Could not send code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!otp.trim()) return;
    triggerSensory("send");
    setBusy(true);
    setError(null);
    try {
      const supabase = getClientSupabase();
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: "email",
      });
      if (verifyErr || !data.user) throw verifyErr || new Error("Invalid or expired verification code.");
      const displayName =
        (data.user.user_metadata?.full_name as string | undefined) ||
        data.user.email?.split("@")[0] ||
        "there";
      onSignedIn(displayName);
    } catch (err) {
      triggerSensory("error");
      setError(err instanceof Error ? err.message : "Code verification failed.");
    } finally {
      setBusy(false);
    }
  }

  const authCard = (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={SPRING_GENTLE}
      className="lit-desktop-glass relative z-10 w-full max-w-[432px] rounded-3xl p-5 sm:p-7"
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative flex h-14 w-14 items-center justify-center">
          <AnimatePresence mode="wait">
            {welcomeName ? (
              <motion.div
                key="ok"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={SPRING_SNAPPY}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600"
              >
                <CheckCircle2 className="h-7 w-7" />
              </motion.div>
            ) : (
              <LogicOrbLogo size={50} />
            )}
          </AnimatePresence>
        </div>

        <h1 className="mt-3.5 font-poppins text-xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">
          {welcomeName ? `Hello, ${welcomeName}` : "Sign in to Logic Super Intelligence"}
        </h1>
        <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">
          {welcomeName ? "Opening your Logic SI workspace…" : COMPANY.legalName}
        </p>
      </div>

      {!welcomeName && (
        <div className="mt-6">
          {oauthWaiting ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={SPRING_SHEET}
              className="flex flex-col items-center space-y-4 py-5 text-center"
            >
              <div className="lit-desktop-glass-tile flex h-12 w-12 items-center justify-center rounded-xl">
                <Loader2 className="h-5 w-5 animate-spin text-[#1565C0]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">
                  Waiting for browser sign-in…
                </p>
                <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">
                  Complete authorization in your browser to return automatically.
                </p>
              </div>
              {timedOut && (
                <button
                  type="button"
                  onClick={() => void startOAuth(oauthWaiting)}
                  className="lit-specular-pill lit-send-contrast inline-flex h-10 items-center justify-center rounded-xl px-5 text-xs font-semibold shadow-sm"
                >
                  Try again
                </button>
              )}
              <button
                type="button"
                onClick={cancelOAuth}
                className="text-xs font-medium text-[var(--lit-text-muted,#52677C)] underline-offset-4 transition hover:text-[var(--lit-ink,#121826)] hover:underline"
              >
                Cancel
              </button>
            </motion.div>
          ) : (
            <div className="space-y-2.5">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.975 }}
                transition={SPRING_SNAPPY}
                onClick={() => void startOAuth("google")}
                className="lit-desktop-glass-tile flex h-11 w-full items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-semibold text-[var(--lit-ink,#121826)]"
              >
                <GoogleGlyph />
                <span>Continue with Google</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.975 }}
                transition={SPRING_SNAPPY}
                onClick={() => void startOAuth("github")}
                className="lit-desktop-glass-tile flex h-11 w-full items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-semibold text-[var(--lit-ink,#121826)]"
              >
                <GitHubGlyph />
                <span>Continue with GitHub</span>
              </motion.button>

              <div className="flex items-center gap-3 py-1">
                <span className="h-px flex-1 bg-[var(--lit-lg-ring)]" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
                  or
                </span>
                <span className="h-px flex-1 bg-[var(--lit-lg-ring)]" />
              </div>

              {!emailOpen ? (
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.975 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => {
                    triggerSensory("tab_switch");
                    setEmailOpen(true);
                    setError(null);
                    onClearExternalError?.();
                  }}
                  className="lit-specular-pill lit-send-contrast flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold"
                >
                  <Mail className="h-4 w-4" />
                  <span>Continue with Email</span>
                </motion.button>
              ) : (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={SPRING_SHEET}
                  className="overflow-hidden pt-0.5"
                >
                  {!otpSent ? (
                    <form onSubmit={sendEmailOtp} className="space-y-2.5">
                      <input
                        type="email"
                        required
                        autoFocus
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="lit-desktop-input h-11 w-full rounded-xl px-4 text-sm"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="lit-specular-pill lit-send-contrast inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-60"
                      >
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                        <span>{busy ? "Sending code..." : "Send 6-digit OTP"}</span>
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={verifyEmailOtp} className="space-y-2.5">
                      <p className="text-center text-xs text-[var(--lit-text-muted,#52677C)]">
                        Code sent to <strong className="text-[var(--lit-ink,#121826)]">{email}</strong>
                      </p>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={8}
                        autoFocus
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D+/g, ""))}
                        placeholder="6-digit OTP code"
                        className="lit-desktop-input h-11 w-full rounded-xl px-4 text-center font-mono text-base tracking-[0.35em]"
                      />
                      <button
                        type="submit"
                        disabled={busy}
                        className="lit-specular-pill lit-send-contrast inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-60"
                      >
                        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                        <span>{busy ? "Verifying..." : "Verify & Sign In"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSent(false);
                          setOtp("");
                          setError(null);
                        }}
                        className="w-full text-center text-[11px] text-[var(--lit-text-muted,#52677C)] underline"
                      >
                        Use a different email
                      </button>
                    </form>
                  )}
                </motion.div>
              )}

              {visibleError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300"
                >
                  {visibleError}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <p className="mt-5 text-center text-[11px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
        By continuing, you agree to the {COMPANY.legalName}{" "}
        <Link href="/terms" className="underline hover:text-[var(--lit-ink)]">
          Terms
        </Link>{" "}
        &amp;{" "}
        <Link href="/privacy" className="underline hover:text-[var(--lit-ink)]">
          Privacy Policy
        </Link>
        . You must be 18 or older, or a parent or guardian must agree for you.
      </p>
    </motion.div>
  );

  if (variant === "mobile") {
    return (
      <div className="relative z-10 flex h-dvh w-screen flex-col items-center justify-center overflow-hidden overscroll-none px-4 py-4">
        <AmbientMotionBackground preset="liquid-aurora" theme={resolvedTheme} />
        {authCard}
      </div>
    );
  }

  return (
    <div className="relative z-10 flex h-dvh w-screen flex-col overflow-hidden overscroll-none select-none">
      <AmbientMotionBackground preset="spatial-constellation" theme={resolvedTheme} />

      {/* Desktop Top Header — ZERO Beta badge and ZERO Download button */}
      <header
        data-tauri-drag-region=""
        className="relative z-20 mx-auto flex h-14 w-full max-w-6xl shrink-0 items-center justify-between gap-3 pl-[84px] pr-6 lg:pr-8"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Image
            src="/images/logos/circular/lit-company-256.png"
            alt={COMPANY.legalName}
            width={30}
            height={30}
            className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-black/10"
          />
          <span className="truncate font-poppins text-sm font-semibold tracking-tight text-[var(--lit-navy,#0B2545)]">
            {COMPANY.displayName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onToggleTheme ? (
            <button
              type="button"
              onClick={() => {
                triggerSensory("toggle_flip");
                onToggleTheme(resolvedTheme === "dark" ? "light" : "dark");
              }}
              aria-label="Toggle Light or Dark mode"
              className="lit-liquid-circle grid h-9 w-9 place-items-center rounded-full text-[var(--lit-navy,#0B2545)]"
            >
              {resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          ) : null}
        </div>
      </header>

      {/* No-Scroll Split Hero Matching Website Opening Section (Zero Bottom Download Button) */}
      <div className="relative z-10 mx-auto grid min-h-0 w-full max-w-6xl flex-1 items-center gap-8 px-6 pb-6 lg:grid-cols-12 lg:gap-10">
        <div className="flex items-center justify-center lg:col-span-5">{authCard}</div>

        <div className="hidden flex-col items-center justify-center lg:col-span-7 lg:flex">
          <div className="lit-desktop-glass relative aspect-[9/16] max-h-[min(64dvh,540px)] w-auto overflow-hidden rounded-[28px] shadow-[0_24px_60px_-24px_rgba(11,37,69,0.28)]">
            <video
              key={currentVideo.src}
              src={currentVideo.src}
              poster={currentVideo.poster}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
            />
          </div>

          <div className="mt-4 text-center">
            <p className="font-poppins text-xs font-semibold text-[var(--lit-navy,#0B2545)]">
              Engineered by {COMPANY.displayName}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
              {HERO_PORTRAIT_VIDEOS.map((v, idx) => (
                <button
                  key={v.label}
                  type="button"
                  onClick={() => {
                    triggerSensory("tab_switch");
                    setHeroIdx(idx);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    idx === heroIdx
                      ? "lit-send-contrast shadow-xs"
                      : "lit-liquid-surface text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-ink)]"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

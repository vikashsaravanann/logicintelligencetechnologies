"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Loader2, Mail } from "lucide-react";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { getClientSupabase } from "@/lib/supabase/client";
import { SPRING_GENTLE, SPRING_SHEET, SPRING_SNAPPY } from "./motion";
import {
  cancelDesktopLoopbackOAuthListener,
  generateOAuthState,
  hasTauriRuntime,
  openDesktopExternalUrl,
  startDesktopLoopbackOAuthListener,
} from "./useDesktopShell";

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.14 3.56-8.84z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.11z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.61l4 3.11C6.22 6.87 8.87 4.76 12 4.76z"
      />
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

export function DesktopLogin({
  welcomeName,
  oauthStateRef,
  externalError,
  onClearExternalError,
  onSignedIn,
}: {
  welcomeName?: string | null;
  oauthStateRef?: React.MutableRefObject<string | null>;
  externalError?: string | null;
  onClearExternalError?: () => void;
  onSignedIn: (displayName: string) => void;
}) {
  const [oauthWaiting, setOauthWaiting] = useState<"google" | "github" | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visibleError = error || externalError || null;

  useEffect(() => {
    if (!oauthWaiting) {
      setTimedOut(false);
      return;
    }
    const timer = setTimeout(() => {
      setTimedOut(true);
    }, 90_000);
    return () => clearTimeout(timer);
  }, [oauthWaiting]);

  useEffect(() => {
    if (externalError) {
      setOauthWaiting(null);
      setTimedOut(false);
    }
  }, [externalError]);

  async function startOAuth(provider: "google" | "github") {
    setError(null);
    onClearExternalError?.();
    setTimedOut(false);
    setOauthWaiting(provider);

    try {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "https://www.logicintelligencetechnologies.in";
      const inTauri = hasTauriRuntime();

      if (inTauri) {
        const state = generateOAuthState();
        if (oauthStateRef) oauthStateRef.current = state;
        const port = await startDesktopLoopbackOAuthListener(state);
        const params = new URLSearchParams({ provider, state });
        if (port) params.set("port", String(port));
        const startUrl = `${origin}/api/auth/desktop/start?${params.toString()}`;
        await openDesktopExternalUrl(startUrl);
        return;
      }

      const supabase = getClientSupabase();
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent("/logic?desktop=1")}` },
      });
      if (oauthErr) {
        setError(oauthErr.message);
        setOauthWaiting(null);
      }
    } catch {
      setError("Network error starting sign-in. Please try again.");
      setOauthWaiting(null);
    }
  }

  function cancelOAuth() {
    if (oauthStateRef) oauthStateRef.current = null;
    void cancelDesktopLoopbackOAuthListener();
    setOauthWaiting(null);
    setTimedOut(false);
  }

  async function sendEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    onClearExternalError?.();
    try {
      const supabase = getClientSupabase();
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        email: clean,
        options: { shouldCreateUser: true },
      });
      if (otpErr) {
        setError(otpErr.message);
        setBusy(false);
        return;
      }
      setOtpSent(true);
    } catch {
      setError("Could not send verification code. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyEmailOtp(e: React.FormEvent) {
    e.preventDefault();
    const cleanOtp = otp.trim();
    if (cleanOtp.length < 6) {
      setError("Enter the 6-digit code sent to your email.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const supabase = getClientSupabase();
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: cleanOtp,
        type: "email",
      });
      if (verifyErr || !data.session?.user) {
        setError(verifyErr?.message || "Invalid or expired verification code.");
        setBusy(false);
        return;
      }
      const { data: verified } = await supabase.auth.getSession();
      if (!verified.session?.user) {
        setError("Session could not be stored cleanly. Please retry.");
        setBusy(false);
        return;
      }
      const name =
        (verified.session.user.user_metadata?.full_name as string | undefined) ||
        verified.session.user.email?.split("@")[0] ||
        "there";
      onSignedIn(name);
    } catch {
      setError("Could not verify OTP right now.");
      setBusy(false);
    }
  }

  return (
    <div className="relative z-10 flex min-h-screen w-full flex-col items-center justify-center px-5 py-12 select-none">
      <div data-tauri-drag-region className="fixed inset-x-0 top-0 z-30 h-10" />

      {/* Symmetrical Rectangle Liquid Glass Login Card */}
      <motion.div
        layout
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 1.02 }}
        transition={SPRING_GENTLE}
        className="lit-desktop-glass w-full max-w-[432px] rounded-2xl p-8"
      >
        {/* Top Logic SI Orb */}
        <div className="flex flex-col items-center text-center">
          <div className="relative flex h-14 w-14 items-center justify-center">
            <AnimatePresence mode="wait">
              {welcomeName ? (
                <motion.div
                  key="auth-success-check"
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={SPRING_SNAPPY}
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-md"
                >
                  <CheckCircle2 className="h-7 w-7" />
                </motion.div>
              ) : (
                <LogicOrbLogo size={52} />
              )}
            </AnimatePresence>
          </div>

          <h1 className="mt-4 font-poppins text-xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">
            {welcomeName ? `Hello, ${welcomeName}` : "Sign in to Logic Super Intelligence"}
          </h1>
          <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)]">
            {welcomeName ? "Opening your Logic SI workspace…" : "Logic Intelligence Technologies"}
          </p>
        </div>

        {/* Auth Body */}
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
                    className="lit-specular-pill inline-flex h-10 items-center justify-center rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-5 text-xs font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] shadow-sm"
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
                {/* 1. Continue with Google */}
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => void startOAuth("google")}
                  className="lit-desktop-glass-tile flex h-11 w-full items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-semibold text-[var(--lit-ink,#121826)]"
                >
                  <GoogleGlyph />
                  <span>Continue with Google</span>
                </motion.button>

                {/* 2. Continue with GitHub */}
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => void startOAuth("github")}
                  className="lit-desktop-glass-tile flex h-11 w-full items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-semibold text-[var(--lit-ink,#121826)]"
                >
                  <GitHubGlyph />
                  <span>Continue with GitHub</span>
                </motion.button>

                {/* Clean symmetrical divider */}
                <div className="flex items-center gap-3 py-1.5">
                  <span className="h-px flex-1 bg-[var(--lit-lg-ring)]" />
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
                    or
                  </span>
                  <span className="h-px flex-1 bg-[var(--lit-lg-ring)]" />
                </div>

                {/* 3. Continue with Email (OTP) */}
                {!emailOpen ? (
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.985 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => {
                      setEmailOpen(true);
                      setError(null);
                      onClearExternalError?.();
                    }}
                    className="lit-specular-pill flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-4 text-sm font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)]"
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
                          className="lit-specular-pill inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-4 text-sm font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] disabled:opacity-60"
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
                          className="lit-specular-pill inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-4 text-sm font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] disabled:opacity-60"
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
                  <div className="space-y-2 pt-1">
                    <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                      {visibleError}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Micro Legal Footer */}
        <p className="mt-6 text-center text-[11px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
          By continuing, you agree to Logic Intelligence Technologies&apos;{" "}
          <Link href="/terms" className="underline hover:text-[var(--lit-ink)]">
            Terms
          </Link>{" "}
          &amp;{" "}
          <Link href="/privacy" className="underline hover:text-[var(--lit-ink)]">
            Privacy Policy
          </Link>
          .
        </p>
      </motion.div>
    </div>
  );
}

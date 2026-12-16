"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  Shield,
  User,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { COMPANY } from "@/config/company";
import { getClientSupabase } from "@/lib/supabase/client";
import { BackButton } from "@/components/navigation/back-button";

type Mode = "signin" | "signup" | "forgot" | "verify";

function validateEmail(email: string) {
  if (!email.trim()) return "Email is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a valid email address.";
  return undefined;
}

function validatePassword(password: string, isSignUp: boolean) {
  if (!password) return "Password is required.";
  if (isSignUp && password.length < 8) return "Use at least 8 characters.";
  return undefined;
}

function friendlyAuthError(message: string) {
  const m = (message || "").toLowerCase();
  if (m.includes("invalid login") || m.includes("invalid credentials"))
    return "Email or password is incorrect.";
  if (m.includes("email not confirmed"))
    return "Please confirm your email first — enter the 6-digit code we emailed you.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "An account with this email already exists. Sign in instead.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Wait a minute and try again.";
  return message || "Authentication failed.";
}

function safeNextPath(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const n = params.get("next");
    if (n && n.startsWith("/") && !n.startsWith("//") && !n.includes("\\") && !n.includes("://")) {
      return n;
    }
    const ref = params.get("ref");
    if (ref && /^[a-zA-Z0-9_-]+$/.test(ref)) {
      return `/client/dashboard?ref=${encodeURIComponent(ref)}`;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = useMemo(() => {
    try {
      return getClientSupabase();
    } catch {
      return null;
    }
  }, []);

  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirm?: string;
  }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverSuccess, setServerSuccess] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [ready, setReady] = useState(false);

  // Allow links such as /login?mode=signup to open the sign-up form directly.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("mode");
    if (requested === "signup" || requested === "forgot") setMode(requested);
  }, []);

  useEffect(() => {
    setReady(true);
    if (!supabase) {
      setServerError("Auth is temporarily unavailable. Please refresh the page.");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (cancelled || !session) return;
        // An unconfirmed account would bounce between here and the protected
        // page forever: explain instead of redirecting.
        const unconfirmed =
          !session.user.email_confirmed_at ||
          new URLSearchParams(window.location.search).get("reason") === "confirm-email";
        if (unconfirmed) {
          setServerError(
            `${session.user.email ?? "This account"} has not confirmed its email address yet. Open the confirmation link we emailed you, then sign in again.`
          );
          return;
        }
        router.replace(safeNextPath() || "/");
      } catch {
        /* stay on login */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router, supabase]);

  const callbackUrl = () => {
    const next = safeNextPath() || "/";
    return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  };

  const handleOAuthLogin = async (provider: "google") => {
    if (!supabase) return;
    try {
      setOauthBusy(provider);
      setServerError(null);
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: callbackUrl(),
          queryParams:
            provider === "google"
              ? { access_type: "offline", prompt: "consent" }
              : undefined,
        },
      });
      if (error) throw error;
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : `Could not continue with ${provider}.`;
      setServerError(friendlyAuthError(message));
      setOauthBusy(null);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const eErr = validateEmail(email);
    if (eErr) {
      setFieldErrors({ email: eErr });
      return;
    }
    setFieldErrors({});
    setIsLoading(true);
    setServerError(null);
    setServerSuccess(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (error) throw error;
      setServerSuccess(
        "If that email is registered, a reset link is on its way. Check inbox and spam."
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not send reset email.";
      setServerError(friendlyAuthError(message));
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const isSignUp = mode === "signup";
    const eErr = validateEmail(email);
    const pErr = validatePassword(password, isSignUp);
    const nErr = isSignUp && !name.trim() ? "Name is required." : undefined;
    const cErr = isSignUp && password !== confirm ? "Passwords do not match." : undefined;
    if (eErr || pErr || nErr || cErr) {
      setFieldErrors({ email: eErr, password: pErr, name: nErr, confirm: cErr });
      return;
    }

    setFieldErrors({});
    setIsLoading(true);
    setServerError(null);
    setServerSuccess(null);
    try {
      if (isSignUp) {
        // Our own server route creates the account and emails a 6-digit code.
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
        });
        const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !body.ok) throw new Error(body.error || "Could not create your account.");
        setServerSuccess(`We emailed a 6-digit code to ${email.trim()}. Enter it below to confirm your account.`);
        setCode("");
        setMode("verify");
      } else {
        const { data: signInData, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        // Idempotent: covers users who signed up while SMTP was failing (no welcome ever sent)
        fetch("/api/auth/send-welcome", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: signInData?.user?.id,
            email: email.trim(),
            fullName:
              (signInData?.user?.user_metadata?.full_name as string | undefined) ||
              (signInData?.user?.user_metadata?.name as string | undefined) ||
              null,
          }),
        }).catch(() => {});
        fetch("/api/auth/login-notification", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            screenSize:
              typeof window !== "undefined"
                ? `${window.screen.width}x${window.screen.height}`
                : undefined,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        }).catch(() => {});
        router.push(safeNextPath() || "/");
        router.refresh();
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Authentication failed.";
      if (!isSignUp && message.toLowerCase().includes("email not confirmed")) {
        await fetch("/api/auth/resend-code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim() }),
        }).catch(() => {});
        setServerSuccess(`Your email is not confirmed yet. We sent a 6-digit code to ${email.trim()}.`);
        setCode("");
        setMode("verify");
      } else {
        setServerError(friendlyAuthError(message));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (!/^\d{6}$/.test(code.trim())) {
      setServerError("Enter the 6-digit code from your email.");
      return;
    }
    setIsLoading(true);
    setServerError(null);
    try {
      const res = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !body.ok) throw new Error(body.error || "That code did not work.");
      if (password) {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (!error) {
          fetch("/api/auth/send-welcome", { method: "POST" }).catch(() => {});
          router.push(safeNextPath() || "/");
          router.refresh();
          return;
        }
      }
      setServerSuccess("Email confirmed. Sign in with your password.");
      setMode("signin");
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : "That code did not work.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    setServerError(null);
    const res = await fetch("/api/auth/resend-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim() }),
    }).catch(() => null);
    const body = (await res?.json().catch(() => ({}))) as { ok?: boolean; error?: string } | undefined;
    if (res?.ok && body?.ok) setServerSuccess(`A new code is on its way to ${email.trim()}.`);
    else setServerError(body?.error || "Could not send a new code. Please try again shortly.");
  };

  const inputBase =
    "w-full min-h-11 pl-11 pr-4 py-2.5 bg-white border border-[var(--lit-border-light,#DFE7EF)] rounded-xl text-sm text-[var(--lit-ink,#121826)] placeholder:text-[var(--lit-text-muted,#52677C)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--lit-teal,#1FA9A2)]/20 focus:border-[var(--lit-teal,#1FA9A2)] transition-all shadow-2xs";
  const busy = isLoading || Boolean(oauthBusy);
  const heading =
    mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : mode === "verify" ? "Verify your email" : "Welcome back";
  const sub =
    mode === "signup"
      ? "Use your work email. We will send a code to confirm it."
      : mode === "forgot"
        ? "Enter your email and we will send you a link to set a new password."
        : mode === "verify"
          ? "Enter the 6-digit code we emailed you. It expires in 10 minutes."
        : "Sign in to see your projects, invoices and support tickets.";

  if (!ready) {
    return (
      <div className="h-[100svh] overflow-hidden bg-[var(--lit-cloud,#F7F9FC)] flex items-center justify-center text-[var(--lit-text-muted,#52677C)] text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-[var(--lit-teal,#1FA9A2)] border-t-transparent rounded-full animate-spin" />
          <span>Verifying session…</span>
        </div>
      </div>
    );
  }

  const switchMode = (next: "signin" | "signup") => {
    setMode(next);
    setServerError(null);
    setServerSuccess(null);
  };

  const fieldLabel = "block text-[11px] font-semibold uppercase tracking-wider text-[var(--lit-navy,#0B2545)] mb-1";

  return (
    <main className="relative min-h-[100dvh] w-full overflow-x-auto overflow-y-auto lg:h-[100svh] lg:overflow-hidden bg-[radial-gradient(ellipse_at_top_left,#EEF2FF_0%,transparent_55%),radial-gradient(ellipse_at_bottom_right,#E0F2FE_0%,transparent_55%)] bg-[var(--lit-cloud,#F7F9FC)] text-[var(--lit-ink,#121826)] flex items-start sm:items-center justify-center px-4 py-6 sm:px-6 lg:py-3">
      {/* Subtle animated gradient ambient backdrop — Mobile & Tablet only (< lg) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden lg:hidden" aria-hidden>
        <div className="absolute -left-16 -top-12 h-64 w-64 rounded-full bg-sky-300/30 blur-3xl motion-safe:animate-[lit-login-orb_7s_ease-in-out_infinite]" />
        <div className="absolute -right-12 bottom-6 h-64 w-64 rounded-full bg-violet-300/25 blur-3xl motion-safe:animate-[lit-login-orb_9s_ease-in-out_infinite_reverse]" />
      </div>
      <div className="relative w-full max-w-[440px] lg:max-w-[920px] lg:max-h-full flex flex-col">
        <div className="mb-2 sm:mb-3 shrink-0">
          <BackButton fallbackHref="/" label="Home" inline />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] rounded-3xl border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-[0_20px_60px_-25px_rgba(11,37,69,0.25)] overflow-visible lg:overflow-hidden min-h-0 motion-safe:animate-[lit-login-card-in_0.48s_cubic-bezier(0.16,1,0.3,1)_both] lg:animate-none">
          {/* Brand panel: laptop and larger only, keeps phones scroll-free */}
          <aside className="hidden lg:flex flex-col justify-between bg-[var(--lit-navy,#0B2545)] text-white p-10 relative overflow-hidden">
            <div className="absolute -bottom-20 -right-20 w-72 h-72 rounded-full bg-[#6D4AFF]/25 blur-3xl pointer-events-none" aria-hidden />
            <div className="absolute -top-24 -left-16 w-64 h-64 rounded-full bg-[var(--lit-teal,#1FA9A2)]/20 blur-3xl pointer-events-none" aria-hidden />
            <div className="relative">
              <div className="flex items-center gap-3 mb-10">
                <span className="relative block w-11 h-11 rounded-xl overflow-hidden border border-white/20 bg-white shrink-0">
                  <Image src={COMPANY.logoIconPath} alt="" width={44} height={44} className="w-full h-full object-cover" />
                </span>
                <div className="leading-tight">
                  <p className="text-sm font-semibold">{COMPANY.displayName}</p>
                  <p className="text-[11px] text-cyan-200/90">Client Portal</p>
                </div>
              </div>
              <h2 className="text-3xl font-bold tracking-tight leading-tight font-heading mb-3">
                Your projects, <span className="text-cyan-300">in one place</span>.
              </h2>
              <p className="text-sm text-zinc-300 leading-relaxed">
                Track progress, sign agreements, pay invoices and raise support tickets with Logic Intelligence Technologies.
              </p>
              <ul className="mt-8 space-y-3 text-sm text-zinc-200">
                {["Project stages and files", "Invoices and receipts", "Support tickets and messages"].map((t) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-cyan-300 shrink-0" aria-hidden />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative pt-6 border-t border-white/10 text-[11px] text-zinc-400 flex items-center justify-between">
              <span>Encrypted connection · DPDP Act 2023</span>
              <Link href="/security" className="text-cyan-300 hover:underline">Security</Link>
            </div>
          </aside>

          {/* Form panel */}
          <section className="p-5 sm:p-8 lg:p-10 flex flex-col justify-center min-h-0">
            <div className="flex items-center gap-2.5 mb-4 lg:hidden">
              <span className="relative block w-10 h-10 rounded-xl overflow-hidden border border-sky-200 bg-white shrink-0 shadow-sm ring-2 ring-sky-400/20">
                <Image src={COMPANY.logoIconPath} alt="" width={40} height={40} className="w-full h-full object-cover" />
              </span>
              <div>
                <p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)] leading-tight">{COMPANY.displayName}</p>
                <p className="text-[11px] font-medium text-[var(--lit-teal,#1FA9A2)]">Client &amp; Workspace Portal</p>
              </div>
            </div>

            {(mode === "signin" || mode === "signup") && (
              <div className="flex rounded-2xl bg-slate-100 p-1 ring-1 ring-slate-200/80 mb-4" role="tablist" aria-label="Account">
                {(["signin", "signup"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => switchMode(m)}
                    className={`flex-1 rounded-xl py-2 text-xs sm:text-sm font-semibold transition ${
                      mode === m ? "bg-white text-[var(--lit-navy,#0B2545)] shadow-sm" : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    {m === "signin" ? "Sign in" : "Create account"}
                  </button>
                ))}
              </div>
            )}

            <div className="mb-4">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--lit-navy,#0B2545)] font-heading">
                {heading}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[var(--lit-text-muted,#52677C)] leading-snug">{sub}</p>
            </div>

            {serverError && (
              <div role="alert" className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex gap-2.5 items-start">
                <Shield className="w-4 h-4 shrink-0 mt-0.5 text-red-600" aria-hidden />
                <p className="leading-snug">{serverError}</p>
              </div>
            )}
            {serverSuccess && (
              <div role="status" className="mb-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex gap-2.5 items-start">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" aria-hidden />
                <p className="leading-snug">{serverSuccess}</p>
              </div>
            )}

            {mode !== "forgot" && mode !== "verify" && (
              <>
                <button
                  type="button"
                  onClick={() => handleOAuthLogin("google")}
                  disabled={busy}
                  aria-busy={busy}
                  className="w-full min-h-11 flex items-center justify-center gap-2.5 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white text-[var(--lit-navy,#0B2545)] text-sm font-semibold hover:bg-[var(--lit-cloud,#F7F9FC)] disabled:opacity-60 transition-colors shadow-2xs"
                >
                  {oauthBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden />
                  ) : (
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden>
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </svg>
                  )}
                  <span>Continue with Google</span>
                </button>

                <div className="relative my-3.5" aria-hidden>
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[var(--lit-border-light,#DFE7EF)]" />
                  </div>
                  <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                    <span className="px-3 bg-white text-[var(--lit-text-muted,#52677C)]">or use email</span>
                  </div>
                </div>
              </>
            )}

            {mode === "verify" ? (
              <form onSubmit={handleVerify} className="space-y-3">
                <div>
                  <label htmlFor="otp-code" className={fieldLabel}>6-digit code</label>
                  <input
                    id="otp-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="\d{6}"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="w-full min-h-12 px-4 text-center text-2xl font-mono tracking-[0.6em] bg-white border border-[var(--lit-border-light,#DFE7EF)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--lit-teal,#1FA9A2)]/20 focus:border-[var(--lit-teal,#1FA9A2)]"
                    placeholder="••••••"
                    autoFocus
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || code.length !== 6}
                  aria-busy={isLoading}
                  className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--lit-navy,#0B2545)] text-white font-semibold text-sm hover:bg-[#13315C] disabled:opacity-60 transition-colors shadow-xs"
                >
                  {isLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
                  <span>{isLoading ? "Checking…" : "Verify and continue"}</span>
                </button>
                <p className="text-center text-xs text-[var(--lit-text-muted,#52677C)]">
                  Didn&apos;t get it? Check spam, or{" "}
                  <button type="button" onClick={handleResendCode} className="text-[var(--lit-blue,#1565C0)] font-semibold hover:underline">
                    send a new code
                  </button>
                  .
                </p>
              </form>
            ) : (
              <form onSubmit={mode === "forgot" ? handleForgot : handleSubmit} className="space-y-3" noValidate>
                {mode === "signup" && (
                  <div>
                    <label htmlFor="login-name" className={fieldLabel}>Full name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--lit-text-muted,#52677C)]" aria-hidden />
                      <input id="login-name" type="text" value={name} onChange={(e) => setName(e.target.value)} className={inputBase} placeholder="Your name" autoComplete="name" />
                    </div>
                    {fieldErrors.name && <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.name}</p>}
                  </div>
                )}

                <div>
                  <label htmlFor="login-email" className={fieldLabel}>Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--lit-text-muted,#52677C)]" aria-hidden />
                    <input id="login-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputBase} placeholder="name@company.com" autoComplete="email" required />
                  </div>
                  {fieldErrors.email && <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.email}</p>}
                </div>

                {mode !== "forgot" && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="login-password" className={fieldLabel.replace(" mb-1", "")}>Password</label>
                      {mode === "signin" && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode("forgot");
                            setServerError(null);
                            setServerSuccess(null);
                          }}
                          className="text-xs text-[var(--lit-blue,#1565C0)] hover:underline font-medium"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--lit-text-muted,#52677C)]" aria-hidden />
                      <input
                        id="login-password"
                        type={showPass ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={inputBase + " pr-11"}
                        placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)] min-h-8 min-w-8 flex items-center justify-center"
                        aria-label={showPass ? "Hide password" : "Show password"}
                      >
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.password && <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.password}</p>}
                  </div>
                )}

                {mode === "signup" && (
                  <div>
                    <label htmlFor="login-confirm" className={fieldLabel}>Confirm password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--lit-text-muted,#52677C)]" aria-hidden />
                      <input id="login-confirm" type={showPass ? "text" : "password"} value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputBase + " pr-11"} placeholder="Repeat password" autoComplete="new-password" required />
                    </div>
                    {fieldErrors.confirm && <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.confirm}</p>}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  aria-busy={isLoading}
                  className="w-full !mt-4 min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--lit-navy,#0B2545)] text-white font-semibold text-sm hover:bg-[#13315C] disabled:opacity-60 transition-colors shadow-xs"
                >
                  {isLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden />}
                  <span>{isLoading ? "Please wait…" : mode === "forgot" ? "Send reset link" : mode === "signup" ? "Create account" : "Sign in"}</span>
                  {!isLoading && <ArrowRight className="w-4 h-4" aria-hidden />}
                </button>
              </form>
            )}

            {(mode === "forgot" || mode === "verify") && (
              <div className="mt-4 text-center text-xs">
                <button type="button" onClick={() => switchMode("signin")} className="text-[var(--lit-blue,#1565C0)] font-semibold hover:underline">
                  Back to sign in
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

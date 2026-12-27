"use client";

import { errorText } from "@/lib/ui/error-text";
import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  User,
  CheckCircle2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { COMPANY } from "@/config/company";
import { getClientSupabase } from "@/lib/supabase/client";
import { BetaRequestModal, type BetaModalTarget } from "@/components/shared/BetaRequestModal";
import { LoginShowcase } from "./components/LoginShowcase";
import { LoginPlans } from "./components/LoginPlans";

type Mode = "signin" | "signup" | "forgot" | "verify";

const HERO_VIDEOS = [
  { src: "/videos/portrait/r1-preview.mp4", poster: "/videos/posters/r1.jpg", label: "Architecture & Code" },
  { src: "/videos/portrait/r2-preview.mp4", poster: "/videos/posters/r2.jpg", label: "Research & Study" },
  { src: "/videos/portrait/r6-preview.mp4", poster: "/videos/posters/r6.jpg", label: "MCP & CLI Agents" },
] as const;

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

/** Clear the return backup once we navigate, so a later unrelated sign-in goes home. */
function finishReturn(dest: string): string {
  if (typeof document !== "undefined") document.cookie = "lit_return_to=; Path=/; Max-Age=0; SameSite=Lax";
  return dest;
}

export default function LoginPage() {
  const router = useRouter();
  const emailInputRef = useRef<HTMLInputElement>(null);
  const supabase = useMemo(() => {
    try {
      return getClientSupabase();
    } catch {
      return null;
    }
  }, []);

  const [mode, setMode] = useState<Mode>("signin");
  const [emailStepExpanded, setEmailStepExpanded] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<string | null>(null);
  const [lastUsed, setLastUsed] = useState<string | null>(null);
  const [heroVideoIdx, setHeroVideoIdx] = useState(0);
  const [betaTarget, setBetaTarget] = useState<BetaModalTarget | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<"plus" | "pro" | "max" | null>(null);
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

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("mode");
    if (requested === "signup" || requested === "forgot") {
      setMode(requested);
      setEmailStepExpanded(true);
    }
    try {
      setLastUsed(localStorage.getItem("lit:last_auth_method"));
    } catch {
      /* ignore */
    }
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
        const unconfirmed =
          !session.user.email_confirmed_at ||
          new URLSearchParams(window.location.search).get("reason") === "confirm-email";
        if (unconfirmed) {
          setServerError(
            `${session.user.email ?? "This account"} has not confirmed its email address yet. Open the confirmation link we emailed you, then sign in again.`,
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

  const rememberMethod = (m: string) => {
    try {
      localStorage.setItem("lit:last_auth_method", m);
    } catch {
      /* ignore */
    }
  };

  // Back up the return page so OAuth providers that drop ?next= still land there.
  useEffect(() => {
    const n = safeNextPath();
    if (n && n !== "/") {
      document.cookie = `lit_return_to=${encodeURIComponent(n)}; Path=/; Max-Age=900; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    }
  }, []);

  const callbackUrl = () => {
    const next = selectedPlan ? `/logic/plans?plan=${selectedPlan}` : safeNextPath() || "/";
    return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
  };

  const handleOAuthLogin = async (provider: "google" | "github") => {
    if (!supabase) return;
    try {
      setOauthBusy(provider);
      setServerError(null);
      rememberMethod(provider);
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: callbackUrl(),
          ...(provider === "google" ? { queryParams: { access_type: "offline", prompt: "select_account consent" } } : {}),
        },
      });
      if (error) throw error;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : `Could not continue with ${provider}.`;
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
      setServerSuccess("If that email is registered, a reset link is on its way. Check inbox and spam.");
    } catch (err: unknown) {
      const message = errorText(err, "Could not send reset email.");
      setServerError(friendlyAuthError(message));
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinueEmail = () => {
    const eErr = validateEmail(email);
    if (eErr) {
      setFieldErrors({ email: eErr });
      return;
    }
    setFieldErrors({});
    setServerError(null);
    setEmailStepExpanded(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    if (mode === "signin" && !emailStepExpanded) {
      handleContinueEmail();
      return;
    }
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
    rememberMethod("email");
    try {
      if (isSignUp) {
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
            screenSize: typeof window !== "undefined" ? `${window.screen.width}x${window.screen.height}` : undefined,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          }),
        }).catch(() => {});
        router.push(finishReturn(selectedPlan ? `/logic/plans?plan=${selectedPlan}` : safeNextPath() || "/"));
        router.refresh();
      }
    } catch (err: unknown) {
      const message = errorText(err, "Authentication failed.");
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
          router.push(finishReturn(selectedPlan ? `/logic/plans?plan=${selectedPlan}` : safeNextPath() || "/"));
          router.refresh();
          return;
        }
      }
      setServerSuccess("Email confirmed. Sign in with your password.");
      setMode("signin");
      setEmailStepExpanded(true);
    } catch (err: unknown) {
      setServerError(errorText(err, "That code did not work."));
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

  const focusAuthCard = (planId?: "plus" | "pro" | "max") => {
    if (planId) setSelectedPlan(planId);
    setEmailStepExpanded(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => {
      emailInputRef.current?.focus({ preventScroll: true });
    }, 320);
  };

  const inputBase =
    "w-full min-h-11 rounded-xl border border-[#DFE7EF] bg-[#F7F8FA] px-3.5 py-2.5 text-[15px] sm:text-sm text-[#141413] placeholder:text-[#64748B] focus:border-[#141413] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#141413]/10 transition-all";
  const busy = isLoading || Boolean(oauthBusy);
  const currentHeroVideo = HERO_VIDEOS[heroVideoIdx] ?? HERO_VIDEOS[0];

  if (!ready) {
    return (
      <div className="min-h-[100svh] bg-[#FAF9F6] flex items-center justify-center text-[#52677C] text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-[#141413] border-t-transparent rounded-full animate-spin" />
          <span>Loading sign in…</span>
        </div>
      </div>
    );
  }

  return (
    <div id="main-content" className="min-h-screen w-full overflow-x-hidden bg-[#FAF9F6] text-[#141413] selection:bg-[#E7F3FF] selection:text-[#1565C0]">
      {/* Compact Header (Mobile + Desktop) */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
        <Link href="/" className="inline-flex min-w-0 items-center gap-2.5 rounded-xl py-1 focus:outline-none">
          <Image
            src="/images/logos/circular/lit-company-256.png"
            alt={COMPANY.legalName}
            width={34}
            height={34}
            className="h-8 w-8 shrink-0 rounded-full object-cover shadow-2xs ring-1 ring-black/10"
            priority
          />
          <span className="font-poppins text-[14.5px] font-semibold tracking-tight text-[#141413] whitespace-nowrap sm:text-[16px]">
            {COMPANY.nameOnOneLine}
          </span>
        </Link>
        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <Link
            href="/docs"
            className="inline-flex rounded-full px-3.5 py-1.5 text-[13px] font-medium text-[#52677C] hover:bg-black/[0.04] hover:text-[#141413]"
          >
            Docs
          </Link>
          <span className="lit-specular-pill inline-flex items-center gap-1 rounded-full border border-[#6D4AFF]/25 bg-white/75 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#6D4AFF] shadow-xs backdrop-blur-md">
            <Sparkles className="h-3 w-3" aria-hidden />
            Beta
          </span>
          <Link
            href="/downloads"
            className="inline-flex items-center justify-center rounded-xl bg-[#141413] px-4 py-2 text-[13px] font-semibold text-white shadow-2xs transition hover:bg-black"
          >
            Download
          </Link>
        </div>
      </header>

      {/* Hero Split Section (Desktop centered branding + portrait video w/ clean strip below) */}
      <section className="mx-auto grid w-full max-w-6xl items-start gap-10 px-4 pb-12 pt-2 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pb-16 lg:pt-4">
        {/* Left Auth Column */}
        <div className="mx-auto w-full max-w-[440px] text-center lg:col-span-5">
          <div className="mb-3 flex flex-col items-center justify-center">
            <Image
              src="/images/logos/circular/lit-logic-voice-256.png"
              alt="Logic Super Intelligence"
              width={48}
              height={48}
              className="h-12 w-12 rounded-2xl object-cover shadow-sm ring-1 ring-black/10"
              priority
            />
            <p className="mt-2.5 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#52677C]">
              Logic Super Intelligence
            </p>
          </div>
          <h1 className="text-center font-lora text-[clamp(2.2rem,5vw,3.4rem)] font-medium leading-[1.08] tracking-tight text-[#141413]">
            Pushing what&apos;s next
          </h1>
          <p className="mt-3 text-center text-[15px] sm:text-[16.5px] text-[#52677C]">
            Your thinking partner for engineering, research, and technical architecture.
          </p>

          {/* Mobile & Tablet: Claude-matched "Get the app" card w/ separated Beta badge & crisp Download */}
          <div className="mt-6 rounded-3xl border border-[#DFE7EF] bg-white p-5 text-left shadow-sm lg:hidden">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Image
                  src="/images/logos/circular/lit-logic-voice-256.png"
                  alt="Logic Super Intelligence"
                  width={42}
                  height={42}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-2xs ring-1 ring-black/10"
                />
                <h2 className="text-[18px] font-semibold text-[#141413]">Get the app</h2>
              </div>
              <span className="lit-specular-pill inline-flex items-center gap-1 rounded-full border border-[#6D4AFF]/25 bg-[#F1ECFF]/80 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#6D4AFF] backdrop-blur-md">
                Beta
              </span>
            </div>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-[#52677C]">
              Chat hands-free, connect MCP to your tools, and work across devices.
            </p>
            <button
              type="button"
              onClick={() =>
                setBetaTarget({
                  slug: "mobile-app",
                  name: "Logic Super Intelligence Mobile App",
                  description: "iOS & Android native apps are currently in Beta. Request access below and our team will contact you shortly.",
                  platform: "mobile",
                })
              }
              className="mt-4 flex w-full items-center justify-center rounded-xl bg-[#141413] px-4 py-3 text-[14px] font-semibold text-white transition hover:bg-black active:scale-[0.99]"
            >
              Download
            </button>
          </div>

          {/* Auth Card */}
          <div
            id="login-auth-card"
            className="mt-5 rounded-3xl border border-[#DFE7EF] bg-white p-6 text-left shadow-[0_14px_45px_-28px_rgba(11,37,69,0.28)] sm:p-7"
          >
            {serverError ? (
              <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-700">
                {serverError}
              </div>
            ) : null}
            {serverSuccess ? (
              <div role="status" className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] font-medium text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{serverSuccess}</span>
              </div>
            ) : null}

            {mode === "verify" ? (
              <form onSubmit={handleVerify} className="space-y-4">
                <div>
                  <label htmlFor="otp-code" className="mb-1.5 block text-xs font-semibold text-[#141413]">
                    6-digit verification code
                  </label>
                  <input
                    id="otp-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="123456"
                    className={`${inputBase} text-center font-mono text-lg tracking-[0.35em]`}
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-black disabled:opacity-60"
                >
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {isLoading ? "Checking code…" : "Verify & continue"}
                </button>
                <div className="flex items-center justify-between pt-1 text-xs">
                  <button type="button" onClick={handleResendCode} className="font-semibold text-[#1565C0] hover:underline">
                    Send new code
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("signin");
                      setEmailStepExpanded(true);
                      setServerError(null);
                      setServerSuccess(null);
                    }}
                    className="text-[#52677C] hover:text-[#141413]"
                  >
                    Back to sign in
                  </button>
                </div>
              </form>
            ) : mode === "forgot" ? (
              <form onSubmit={handleForgot} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-semibold text-[#141413]">
                    Work or personal email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      id="forgot-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      className={`${inputBase} pl-10`}
                      required
                    />
                  </div>
                  {fieldErrors.email ? <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p> : null}
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-black disabled:opacity-60"
                >
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send reset link"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setServerError(null);
                    setServerSuccess(null);
                  }}
                  className="block w-full text-center text-xs font-semibold text-[#52677C] hover:text-[#141413]"
                >
                  Back to sign in
                </button>
              </form>
            ) : (
              <div className="space-y-3.5">
                {/* Google OAuth button w/ optional Last used pill */}
                <div className="relative">
                  {lastUsed === "google" ? (
                    <span className="absolute -top-2.5 right-3 z-10 rounded-full border border-[#DFE7EF] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#52677C] shadow-2xs">
                      Last used
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void handleOAuthLogin("google")}
                    disabled={busy}
                    className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[#DFE7EF] bg-[#F7F8FA] px-4 py-2.5 text-[14px] font-semibold text-[#141413] transition hover:bg-[#EFF1F5] disabled:opacity-60"
                  >
                    {oauthBusy === "google" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden>
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                    )}
                    <span>{oauthBusy === "google" ? "Redirecting…" : "Continue with Google"}</span>
                  </button>
                </div>

                {/* GitHub OAuth button (second live OAuth provider; Apple Sign-In intentionally omitted) */}
                <button
                  type="button"
                  onClick={() => void handleOAuthLogin("github")}
                  disabled={busy}
                  className="flex min-h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[#DFE7EF] bg-[#F7F8FA] px-4 py-2.5 text-[14px] font-semibold text-[#141413] transition hover:bg-[#EFF1F5] disabled:opacity-60"
                >
                  {oauthBusy === "github" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                      />
                    </svg>
                  )}
                  <span>{oauthBusy === "github" ? "Redirecting…" : "Continue with GitHub"}</span>
                </button>

                <div className="flex items-center gap-3 py-0.5">
                  <div className="h-px flex-1 bg-[#E5E7EB]" />
                  <span className="text-[11px] font-medium uppercase tracking-widest text-[#64748B]">or</span>
                  <div className="h-px flex-1 bg-[#E5E7EB]" />
                </div>

                <form onSubmit={handleSubmit} className="space-y-3" noValidate>
                  {mode === "signup" ? (
                    <div>
                      <label htmlFor="login-name" className="mb-1 block text-xs font-semibold text-[#141413]">
                        Full name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                        <input
                          id="login-name"
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your full name"
                          autoComplete="name"
                          className={`${inputBase} pl-10`}
                        />
                      </div>
                      {fieldErrors.name ? <p className="mt-1 text-xs text-rose-600">{fieldErrors.name}</p> : null}
                    </div>
                  ) : null}

                  <div>
                    <label htmlFor="login-email" className="sr-only">
                      Email address
                    </label>
                    <input
                      ref={emailInputRef}
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      autoComplete="email"
                      className={inputBase}
                      required
                    />
                    {fieldErrors.email ? <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p> : null}
                  </div>

                  {emailStepExpanded || mode === "signup" ? (
                    <>
                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <label htmlFor="login-password" className="text-xs font-semibold text-[#141413]">
                            Password
                          </label>
                          {mode === "signin" ? (
                            <button
                              type="button"
                              onClick={() => {
                                setMode("forgot");
                                setServerError(null);
                              }}
                              className="text-xs font-semibold text-[#1565C0] hover:underline"
                            >
                              Forgot password?
                            </button>
                          ) : null}
                        </div>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                          <input
                            id="login-password"
                            type={showPass ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"}
                            autoComplete={mode === "signup" ? "new-password" : "current-password"}
                            className={`${inputBase} pl-10 pr-10`}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass((v) => !v)}
                            aria-label={showPass ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#141413]"
                          >
                            {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                        {fieldErrors.password ? <p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p> : null}
                      </div>

                      {mode === "signup" ? (
                        <div>
                          <label htmlFor="login-confirm" className="mb-1 block text-xs font-semibold text-[#141413]">
                            Confirm password
                          </label>
                          <div className="relative">
                            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                            <input
                              id="login-confirm"
                              type={showPass ? "text" : "password"}
                              value={confirm}
                              onChange={(e) => setConfirm(e.target.value)}
                              placeholder="Repeat password"
                              autoComplete="new-password"
                              className={`${inputBase} pl-10`}
                              required
                            />
                          </div>
                          {fieldErrors.confirm ? <p className="mt-1 text-xs text-rose-600">{fieldErrors.confirm}</p> : null}
                        </div>
                      ) : null}
                    </>
                  ) : null}

                  <button
                    type="submit"
                    disabled={busy}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-black disabled:opacity-60"
                  >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    <span>
                      {isLoading
                        ? "Please wait…"
                        : mode === "signup"
                          ? "Create account"
                          : emailStepExpanded
                            ? "Sign in with email"
                            : "Continue with email"}
                    </span>
                    {!isLoading ? <ArrowRight className="h-4 w-4" /> : null}
                  </button>
                </form>

                <div className="pt-1 text-center text-[12.5px] text-[#52677C]">
                  {mode === "signin" ? (
                    <>
                      New to {COMPANY.nameOnOneLine}?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signup");
                          setEmailStepExpanded(true);
                          setServerError(null);
                          setFieldErrors({});
                        }}
                        className="font-semibold text-[#141413] underline underline-offset-2 hover:text-[#1565C0]"
                      >
                        Create account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signin");
                          setServerError(null);
                          setFieldErrors({});
                        }}
                        className="font-semibold text-[#141413] underline underline-offset-2 hover:text-[#1565C0]"
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            <p className="mt-4 text-center text-[11px] leading-relaxed text-[#64748B]">
              By continuing, you acknowledge Logic&nbsp;Intelligence&nbsp;Technologies&apos;{" "}
              <Link href="/terms" className="underline hover:text-[#141413]">
                Terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline hover:text-[#141413]">
                Privacy Policy
              </Link>
              . You must be 18 or older, or a parent or guardian must agree for you.
            </p>
          </div>

          {/* Desktop below-card pill button: Download desktop app (no phone icon) */}
          <div className="mt-4 hidden justify-center lg:flex">
            <Link
              href="/downloads"
              className="inline-flex items-center justify-center rounded-full border border-[#DFE7EF] bg-[#F1F3F5]/80 px-5 py-2 text-[12.5px] font-semibold text-[#141413] transition hover:bg-white hover:shadow-xs"
            >
              Download desktop app
            </Link>
          </div>
        </div>

        {/* Right Portrait Ambient Showcase Column (True 9:16 portrait frame + clean non-overlapping text below) */}
        <div className="flex flex-col items-center lg:col-span-7">
          <div className="relative aspect-[9/16] w-full max-w-[300px] overflow-hidden rounded-[28px] border border-[#DFE7EF] bg-[#0B1220] shadow-[0_24px_60px_-24px_rgba(11,37,69,0.28)] sm:max-w-[330px] lg:max-w-[350px]">
            <video
              key={currentHeroVideo.src}
              src={currentHeroVideo.src}
              poster={currentHeroVideo.poster}
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
            />
          </div>

          {/* Below-video metadata & selector strip — strictly outside video frame so zero overlap/clipping */}
          <div className="relative z-10 mt-5 w-full max-w-lg text-center">
            <p className="font-poppins text-sm font-semibold text-[#141413]">
              Engineered by {COMPANY.nameOnOneLine}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {HERO_VIDEOS.map((v, i) => (
                <button
                  key={v.label}
                  type="button"
                  onClick={() => setHeroVideoIdx(i)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    i === heroVideoIdx
                      ? "border-[#141413] bg-[#141413] text-white shadow-xs"
                      : "border-[#DFE7EF] bg-white text-[#52677C] hover:border-[#141413]/40 hover:text-[#141413]"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Discovery Showcase + Plans + FAQ */}
      <div className="border-t border-[#ECEAE4] bg-white">
        <LoginShowcase />
        <LoginPlans onFocusEmail={focusAuthCard} />
      </div>

      <BetaRequestModal
        target={betaTarget}
        onClose={() => setBetaTarget(null)}
        defaultEmail={email}
        defaultName={name}
      />
    </div>
  );
}

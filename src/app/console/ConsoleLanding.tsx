"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Loader2, Menu, X } from "lucide-react";
import { getClientSupabase } from "@/lib/supabase/client";
import { COMPANY } from "@/config/company";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.56-5.14 3.56-8.84z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.9l-3.87-3.01c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4-3.11z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.61l4 3.11C6.22 6.87 8.87 4.76 12 4.76z" />
    </svg>
  );
}

function GitHubIcon() {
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
 * Unauthenticated entry screen for /console modeled on Claude Console:
 * dotted canvas backdrop, clean right nav bar, centered glass auth card,
 * and an authentic LIT ecosystem compatibility strip (zero third-party fake customer logos).
 */
export function ConsoleLanding() {
  const router = useRouter();
  const [oauthBusy, setOauthBusy] = useState<"google" | "github" | null>(null);
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  async function startOAuth(provider: "google" | "github") {
    setError(null);
    setOauthBusy(provider);
    try {
      const supabase = getClientSupabase();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent("/console")}`;
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo },
      });
      if (err) {
        setError(err.message);
        setOauthBusy(null);
      }
    } catch {
      setError("Could not start sign-in. Please retry.");
      setOauthBusy(null);
    }
  }

  async function sendOtp(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const supabase = getClientSupabase();
      const { error: err } = await supabase.auth.signInWithOtp({
        email: clean,
        options: { shouldCreateUser: true },
      });
      if (err) {
        setError(err.message);
      } else {
        setOtpSent(true);
      }
    } catch {
      setError("Network error sending email code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (otp.trim().length < 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const supabase = getClientSupabase();
      const { error: err } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp.trim(),
        type: "email",
      });
      if (err) {
        setError(err.message);
        setBusy(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Could not verify code.");
      setBusy(false);
    }
  }

  return (
    <div
      className="relative flex min-h-screen flex-col justify-between bg-[var(--lit-bg,#FFFFFF)] text-[var(--lit-ink,#121826)]"
      style={{
        backgroundImage: "radial-gradient(rgba(148, 163, 184, 0.32) 1px, transparent 1px)",
        backgroundSize: "18px 18px",
      }}
    >
      {/* Top Bar matching Claude Console screenshot layout */}
      <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/console" className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-semibold tracking-tight">
          <Image
            src="/images/logos/circular/lit-logic-voice-256.png"
            alt="Logic Console"
            width={28}
            height={28}
            className="h-7 w-7 rounded-full object-cover ring-1 ring-black/10"
          />
          <span className="whitespace-nowrap font-lora text-lg font-medium text-[var(--lit-ink,#121826)]">Logic Console</span>
        </Link>

        <nav aria-label="Console navigation" className="hidden items-center gap-4 text-xs font-medium text-neutral-600 sm:gap-6 sm:text-[13px] md:flex">
          <Link href="/docs" className="hover:text-[var(--lit-ink,#121826)]">
            Developer docs
          </Link>
          <Link href="/docs/api" className="hover:text-[var(--lit-ink,#121826)]">
            API reference
          </Link>
          <Link href="/docs/cookbook" className="hidden sm:inline hover:text-[var(--lit-ink,#121826)]">
            Cookbooks
          </Link>
          <Link href="/docs/quickstart" className="hidden md:inline hover:text-[var(--lit-ink,#121826)]">
            Quickstart
          </Link>
          <Link
            href="/console/contact-sales"
            className="rounded-lg border border-neutral-200/80 bg-white/80 px-3 py-1.5 font-semibold text-[var(--lit-ink,#121826)] shadow-2xs backdrop-blur-sm transition hover:bg-neutral-100"
          >
            Contact sales
          </Link>
        </nav>
        <button
          type="button"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white/80 text-neutral-700 transition hover:bg-neutral-100 md:hidden"
          aria-label={mobileNavOpen ? "Close console navigation" : "Open console navigation"}
          aria-expanded={mobileNavOpen}
          aria-controls="console-mobile-navigation"
          onClick={() => setMobileNavOpen((open) => !open)}
        >
          {mobileNavOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
        <nav
          id="console-mobile-navigation"
          aria-label="Mobile console navigation"
          className={`${mobileNavOpen ? "flex" : "hidden"} absolute inset-x-4 top-[calc(100%-0.5rem)] flex-col gap-1 rounded-2xl border border-neutral-200 bg-white p-2 text-sm font-medium text-neutral-700 shadow-lg sm:inset-x-8 md:hidden`}
        >
          <Link href="/docs" onClick={() => setMobileNavOpen(false)} className="rounded-xl px-3 py-3 hover:bg-neutral-100">
            Developer docs
          </Link>
          <Link href="/docs/api" onClick={() => setMobileNavOpen(false)} className="rounded-xl px-3 py-3 hover:bg-neutral-100">
            API reference
          </Link>
          <Link href="/docs/cookbook" onClick={() => setMobileNavOpen(false)} className="rounded-xl px-3 py-3 hover:bg-neutral-100">
            Cookbooks
          </Link>
          <Link href="/docs/quickstart" onClick={() => setMobileNavOpen(false)} className="rounded-xl px-3 py-3 hover:bg-neutral-100">
            Quickstart
          </Link>
          <Link
            href="/console/contact-sales"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-xl px-3 py-3 font-semibold text-[var(--lit-ink,#121826)] hover:bg-neutral-100"
          >
            Contact sales
          </Link>
        </nav>
      </header>

      {/* Centered "Build on the Logic Platform" Glass Card */}
      <section className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-10 text-center">
        <h1 className="font-lora text-3xl font-medium tracking-tight text-[var(--lit-ink,#121826)] sm:text-4xl">
          Build on the Logic Platform
        </h1>
        <p className="mt-2.5 max-w-md text-xs leading-relaxed text-neutral-600 sm:text-sm">
          Create agents and applications with Logic Swift, Core, Prism, Forge and Apex, and Universal MCP infrastructure.
        </p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="lit-desktop-glass mt-7 w-full max-w-[390px] rounded-2xl border border-neutral-200/90 bg-white/90 p-6 text-left shadow-[0_18px_48px_-20px_rgba(11,37,69,0.2)] backdrop-blur-xl"
        >
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={Boolean(oauthBusy)}
              onClick={() => void startOAuth("google")}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-100 disabled:opacity-60"
            >
              {oauthBusy === "google" ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              disabled={Boolean(oauthBusy)}
              onClick={() => void startOAuth("github")}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-sm font-semibold text-neutral-900 transition hover:bg-neutral-100 disabled:opacity-60"
            >
              {oauthBusy === "github" ? <Loader2 className="h-4 w-4 animate-spin" /> : <GitHubIcon />}
              <span>Continue with GitHub</span>
            </button>

            <div className="flex items-center gap-3 py-1">
              <span className="h-px flex-1 bg-neutral-200" />
              <span className="text-[11px] font-medium uppercase tracking-widest text-neutral-400">or</span>
              <span className="h-px flex-1 bg-neutral-200" />
            </div>

            {!otpSent ? (
              <form onSubmit={sendOtp} className="space-y-2.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 text-sm font-semibold text-white transition hover:bg-black disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  <span>Continue with email</span>
                </button>
              </form>
            ) : (
              <form onSubmit={verifyOtp} className="space-y-2.5">
                <p className="text-center text-xs text-neutral-600">
                  Enter the 6-digit code sent to <strong>{email}</strong>
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D+/g, ""))}
                  placeholder="123456"
                  className="h-11 w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 text-center font-mono text-base tracking-[0.35em] text-neutral-900 outline-none focus:border-neutral-900"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#141413] px-4 text-sm font-semibold text-white transition hover:bg-black disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  <span>Verify &amp; Open Console</span>
                </button>
              </form>
            )}

            {error && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>
            )}
          </div>

          <p className="mt-4 text-center text-[11px] leading-relaxed text-neutral-500">
            By continuing, you agree to {COMPANY.nameOnOneLine}&apos;s{" "}
            <Link href="/terms" className="underline">
              Terms
            </Link>{" "}
            and{" "}
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>
            . You must be 18 or older, or a parent or guardian must agree for you.
          </p>
        </motion.div>
      </section>

      {/* Truthful LIT Ecosystem & Open Standards Compatibility Strip (ZERO fake third-party logos) */}
      <footer className="mx-auto w-full max-w-5xl px-4 pb-8 pt-4 text-center">
        <p className="text-xs font-medium text-neutral-500">
          Built by {COMPANY.nameOnOneLine} · Open Developer Ecosystem &amp; Product Family
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-semibold text-neutral-700">
          <Link href="/docs/mcp" className="hover:text-[#6D4AFF]">Universal MCP</Link>
          <Link href="/docs/cli" className="hover:text-[#6D4AFF]">Logic CLI</Link>
          <Link href="/logicvoice" className="hover:text-[#6D4AFF]">Logic Voice</Link>
          <Link href="/groundline" className="hover:text-[#6D4AFF]">Groundline</Link>
          <Link href="/healthcare" className="hover:text-[#6D4AFF]">Health Care</Link>
          <Link href="/products/campus-drivers" className="hover:text-[#6D4AFF]">Campus Drivers</Link>
        </div>
      </footer>
    </div>
  );
}

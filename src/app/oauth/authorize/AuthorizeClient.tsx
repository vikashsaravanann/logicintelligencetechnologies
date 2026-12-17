"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, Copy, Loader2, RefreshCw, X } from "lucide-react";
import { getClientSupabase } from "@/lib/supabase/client";
import { LandscapeConnectStage } from "@/components/animations/LandscapeConnectStage";
import { triggerSensory } from "@/lib/sensory/useSensory";

type Props = {
  userEmail: string;
  clientName: string;
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  codeChallengeMethod: "S256";
  state?: string;
  scope?: string;
  resource?: string;
  preferCodeScreen?: boolean;
  promptAccountSwitch?: boolean;
};

const SCOPE_LABELS: Record<string, string> = {
  "mcp:read": "Read Logic Super Intelligence models, company specs, pricing digest, and docs",
  "mcp:ask": "Ask Logic Super Intelligence and run verified web research on your quota",
  "mcp:memory:read": "Read your saved Personal Intelligence memories",
  "mcp:memory:write": "Save new preferences and notes to your Personal Intelligence memory",
  messages: "Send API inference requests using your plan",
  files: "Upload and inspect files in your developer workspace",
};

export function AuthorizeClient(props: Props) {
  const [busy, setBusy] = useState(false);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authCode, setAuthCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const scopes = (props.scope || "mcp:read mcp:ask").split(/\s+/).filter(Boolean);
  const isCliClient = /\bcli\b/i.test(props.clientName) || props.redirectUri === "urn:ietf:wg:oauth:2.0:oob";

  async function switchGoogleAccount() {
    try {
      setSwitchingAccount(true);
      setError(null);
      const supabase = getClientSupabase();
      const returnTo = `${window.location.pathname}${window.location.search}`;
      const callback = `${window.location.origin}/auth/callback?next=${encodeURIComponent(returnTo)}`;
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callback,
          queryParams: { access_type: "offline", prompt: "select_account consent" },
        },
      });
      if (oauthErr) throw oauthErr;
    } catch {
      setError("Could not launch Google account picker. Please sign out and sign back in.");
      setSwitchingAccount(false);
    }
  }

  async function approve(forceCodeDisplay = false) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/oauth/authorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: props.clientId,
          redirect_uri: props.redirectUri,
          code_challenge: props.codeChallenge,
          code_challenge_method: props.codeChallengeMethod,
          state: props.state,
          scope: props.scope,
          resource: props.resource,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        redirectTo?: string | null;
        code?: string;
        error_description?: string;
        error?: string;
      };
      if (!res.ok || (!json.redirectTo && !json.code)) {
        setError(json.error_description || json.error || "Could not authorize this application.");
        setBusy(false);
        return;
      }

      if (forceCodeDisplay || props.preferCodeScreen || !json.redirectTo) {
        if (json.code) {
          setAuthCode(json.code);
          setBusy(false);
          return;
        }
      }

      if (json.redirectTo) {
        window.location.href = json.redirectTo;
        return;
      }

      if (json.code) {
        setAuthCode(json.code);
        setBusy(false);
      }
    } catch {
      setError("Network error while authorizing. Please try again.");
      setBusy(false);
    }
  }

  function deny() {
    try {
      if (props.redirectUri === "urn:ietf:wg:oauth:2.0:oob") {
        window.location.href = "/logic";
        return;
      }
      const url = new URL(props.redirectUri);
      url.searchParams.set("error", "access_denied");
      if (props.state) url.searchParams.set("state", props.state);
      window.location.href = url.toString();
    } catch {
      window.location.href = "/logic";
    }
  }

  async function copyCode() {
    if (!authCode) return;
    try {
      await navigator.clipboard.writeText(authCode);
      triggerSensory("copy_success");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* fallback select */
    }
  }

  // Liquid Glass copy-paste verification code screen + landscape authorization confirmation
  if (authCode) {
    return (
      <div className="mx-auto flex w-full max-w-[880px] flex-col items-center gap-5 text-center">
        <LandscapeConnectStage
          mode={isCliClient ? "cli" : "mcp"}
          clientName={props.clientName}
          state="connected"
          subtitle="Authorization code minted via PKCE S256 — paste below to finish connecting."
          badges={scopes}
          className="text-left"
        />

        <div className="lit-liquid-surface w-full max-w-[680px] rounded-[28px] p-5 sm:p-7">
          <div className="mb-2.5 flex items-center justify-center gap-2.5">
            <Image
              src="/images/logos/circular/lit-logic-voice-256.png"
              alt="Logic Super Intelligence"
              width={36}
              height={36}
              className="h-9 w-9 rounded-full object-cover shadow-sm"
            />
            <span className="text-lg font-semibold tracking-tight text-[#121826] sm:text-xl dark:text-white">
              Logic Super Intelligence
            </span>
          </div>

          <p className="mb-4 text-[13px] font-medium text-[#475569] sm:text-[13.5px] dark:text-[#94A3B8]">
            Paste this code into your application to complete authentication:
          </p>

          <div className="mb-5 w-full rounded-2xl border border-[#DFE7EF] bg-[#EEF1F5]/95 px-4 py-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] backdrop-blur-md dark:border-[#27272D] dark:bg-[#16171E]/95">
            <code className="block break-all font-mono text-[12.5px] leading-relaxed text-[#111827] select-all sm:text-[13px] dark:text-[#F8FAFC]">
              {authCode}
            </code>
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#1C1D22] px-6 py-2.5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_rgba(0,0,0,0.2)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-black active:scale-[0.98] sm:w-auto sm:min-w-[190px] dark:bg-white dark:text-[#0B2545] dark:hover:bg-slate-100"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400 dark:text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied to clipboard" : "Copy to clipboard"}</span>
          </button>

          <div className="mt-5 flex items-center justify-center gap-3 text-[12px] font-medium text-[#2563EB] dark:text-[#60A5FA]">
            <Link href="/docs/cli" className="hover:underline">
              Docs
            </Link>
            <span className="text-[#94A3B8]" aria-hidden>
              |
            </span>
            <Link href="/support" className="hover:underline">
              Support
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[880px] flex-col gap-5">
      <LandscapeConnectStage
        mode={isCliClient ? "cli" : "mcp"}
        clientName={props.clientName}
        state={busy ? "authorizing" : "ready"}
        subtitle={`Authorizing ${props.clientName} for ${props.userEmail}`}
        badges={scopes}
      />

      <div className="lit-liquid-surface w-full rounded-[28px] p-5 text-[#121826] sm:p-7 dark:text-[#F8FAFC]">
      <div className="mb-4 flex items-center gap-3">
        <Image
          src="/images/logos/circular/lit-logic-voice-256.png"
          alt="Logic Super Intelligence"
          width={42}
          height={42}
          className="h-[42px] w-[42px] shrink-0 rounded-full object-cover shadow-sm"
        />
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Logic Super Intelligence · {isCliClient ? "CLI OAuth 2.1" : "MCP OAuth 2.1"}
          </p>
          <h1 className="truncate text-lg font-semibold">Connect {props.clientName}</h1>
        </div>
      </div>

      <div className="mb-4 rounded-2xl border border-[#DFE7EF] bg-[#F7F9FC]/90 p-3.5 dark:border-[#27272D] dark:bg-[#181920]">
        <p className="text-xs text-neutral-500 dark:text-neutral-400">Signed in Google / LIT account</p>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold">{props.userEmail}</span>
          <button
            type="button"
            onClick={switchGoogleAccount}
            disabled={switchingAccount || busy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFE7EF] bg-white px-3 py-1 text-xs font-semibold text-[#0B2545] transition hover:bg-neutral-50 disabled:opacity-60 dark:border-[#30323D] dark:bg-[#1E2029] dark:text-white dark:hover:bg-[#272935]"
          >
            <RefreshCw className={`h-3 w-3 ${switchingAccount ? "animate-spin" : ""}`} />
            <span>Switch Google account</span>
          </button>
        </div>
        {props.promptAccountSwitch && (
          <p className="mt-2 text-[11.5px] font-medium text-sky-700 dark:text-sky-300">
            Confirm this is the Google account you want linked to your CLI, or switch accounts above before approving.
          </p>
        )}
      </div>

      <div className="mb-5 rounded-2xl border border-[#DFE7EF] bg-[#F7F9FC]/80 p-4 dark:border-[#27272D] dark:bg-[#181920]">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          Requested permissions
        </p>
        <ul className="space-y-2">
          {scopes.map((sc) => (
            <li key={sc} className="flex items-start gap-2.5 text-sm">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div>
                <div className="font-mono text-xs text-sky-700 dark:text-sky-300">{sc}</div>
                <div className="text-xs text-neutral-600 dark:text-neutral-400">
                  {SCOPE_LABELS[sc] ?? "Authorized developer scope"}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="mb-5 text-xs text-neutral-500 dark:text-neutral-400">
        Destination:{" "}
        <span className="break-all font-mono">
          {props.redirectUri === "urn:ietf:wg:oauth:2.0:oob"
            ? "Copy-paste terminal verification code"
            : props.redirectUri}
        </span>
      </p>

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-col-reverse gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={deny}
          disabled={busy}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#DFE7EF] px-4 py-2.5 text-sm font-medium transition hover:bg-neutral-100 disabled:opacity-60 dark:border-[#27272D] dark:hover:bg-neutral-800"
        >
          <X className="h-4 w-4" />
          Cancel
        </button>
        <button
          type="button"
          onClick={() => approve(false)}
          disabled={busy}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B2545] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-60 dark:bg-white dark:text-[#0B2545]"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          {busy ? "Authorizing..." : "Approve access"}
        </button>
      </div>

      {!props.preferCodeScreen && props.redirectUri !== "urn:ietf:wg:oauth:2.0:oob" && (
        <button
          type="button"
          onClick={() => approve(true)}
          disabled={busy}
          className="mt-3 w-full text-center text-xs font-medium text-sky-700 underline underline-offset-2 hover:opacity-80 dark:text-sky-400"
        >
          Or generate a manual copy-paste code instead
        </button>
      )}
      </div>
    </div>
  );
}

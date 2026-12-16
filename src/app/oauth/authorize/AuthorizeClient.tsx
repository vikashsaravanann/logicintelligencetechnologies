"use client";

import { useState } from "react";
import { Check, Loader2, ShieldCheck, X } from "lucide-react";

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
  const [error, setError] = useState<string | null>(null);
  const scopes = (props.scope || "mcp:read mcp:ask").split(/\s+/).filter(Boolean);

  async function approve() {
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
      const json = (await res.json().catch(() => ({}))) as { redirectTo?: string; error_description?: string; error?: string };
      if (!res.ok || !json.redirectTo) {
        setError(json.error_description || json.error || "Could not authorize this application.");
        setBusy(false);
        return;
      }
      window.location.href = json.redirectTo;
    } catch {
      setError("Network error while authorizing. Please try again.");
      setBusy(false);
    }
  }

  function deny() {
    try {
      const url = new URL(props.redirectUri);
      url.searchParams.set("error", "access_denied");
      if (props.state) url.searchParams.set("state", props.state);
      window.location.href = url.toString();
    } catch {
      window.location.href = "/logic";
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-[var(--lit-border)] bg-[var(--lit-surface)] p-6 shadow-xl">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Logic Super Intelligence · OAuth 2.1
          </p>
          <h1 className="text-lg font-semibold text-[var(--lit-ink)]">
            Authorize {props.clientName}
          </h1>
        </div>
      </div>

      <p className="mb-4 text-sm text-neutral-600 dark:text-neutral-300">
        Signed in as <span className="font-medium text-[var(--lit-ink)]">{props.userEmail}</span>.{" "}
        <strong>{props.clientName}</strong> is requesting access to your Logic Intelligence Technologies MCP &amp; Developer account.
      </p>

      <div className="mb-5 rounded-xl border border-[var(--lit-border)] bg-[var(--lit-field-bg)] p-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          Requested permissions
        </p>
        <ul className="space-y-2">
          {scopes.map((sc) => (
            <li key={sc} className="flex items-start gap-2.5 text-sm text-[var(--lit-ink)]">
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
        Redirect destination: <span className="break-all font-mono">{props.redirectUri}</span>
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
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--lit-border)] px-4 py-2.5 text-sm font-medium text-[var(--lit-ink)] transition hover:bg-neutral-100 disabled:opacity-60 dark:hover:bg-neutral-800"
        >
          <X className="h-4 w-4" />
          Cancel
        </button>
        <button
          type="button"
          onClick={approve}
          disabled={busy}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--lit-btn-solid-bg)] px-4 py-2.5 text-sm font-medium text-[var(--lit-btn-solid-fg)] transition hover:opacity-90 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          {busy ? "Authorizing..." : "Approve access"}
        </button>
      </div>
    </div>
  );
}

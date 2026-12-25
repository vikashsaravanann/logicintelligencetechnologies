"use client";

import { rememberSent, useSentState } from "@/lib/forms/sent-forms";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Loader2, Sparkles, X } from "lucide-react";

export type BetaModalTarget = {
  slug: string;
  name: string;
  description?: string;
  platform?: string;
};

export const BETA_CONFIRM_TEXT = "We have received your beta request. Our team will contact you shortly.";

export function BetaRequestModal({
  target,
  onClose,
  defaultEmail = "",
  defaultName = "",
  theme = "light",
}: {
  target: BetaModalTarget | null;
  onClose: () => void;
  defaultEmail?: string;
  defaultName?: string;
  theme?: "light" | "dark";
}) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [organization, setOrganization] = useState("");
  const [useCase, setUseCase] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const { state: answer } = useSentState(`beta:${target?.slug ?? ""}`);

  useEffect(() => {
    setName(defaultName);
    setEmail(defaultEmail);
    setDoneMsg(null);
    setError(null);
  }, [target, defaultEmail, defaultName]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [target, onClose]);

  if (!target || typeof document === "undefined") return null;

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/beta-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          featureSlug: target.slug,
          featureName: target.name,
          email: email.trim() || undefined,
          name: name.trim() || undefined,
          organization: organization.trim() || undefined,
          useCase: useCase.trim() || undefined,
          platform: target.platform,
          sourcePage: typeof window !== "undefined" ? window.location.pathname : undefined,
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string; id?: string };
      if (!res.ok || !body.ok) {
        setError(body.error || "Could not submit your request right now.");
      } else {
        if (body.id) rememberSent(`beta:${target.slug}`, { id: body.id });
        setDoneMsg(body.message || BETA_CONFIRM_TEXT);
      }
    } catch {
      setError("Network error while sending request. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      data-logic-theme={theme}
      role="dialog"
      aria-modal="true"
      aria-label={`Request beta access for ${target.name}`}
      className="fixed inset-0 z-[130] flex items-end justify-center sm:items-center sm:p-5"
    >
      <button type="button" onClick={onClose} aria-label="Close" tabIndex={-1} className="lit-fade fixed inset-0 bg-black/45 backdrop-blur-[2px]" />
      <div className="lit-popover lit-sheet relative z-10 w-full max-w-md overflow-hidden rounded-t-[28px] sm:rounded-[28px] p-6 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-widest text-amber-800 ring-1 ring-amber-300/60">
              <Sparkles className="h-3 w-3" /> Beta Access
            </span>
            <h2 className="mt-2 text-[20px] font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">
              {target.name}
            </h2>
            {target.description ? (
              <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{target.description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[var(--lit-ink,#121826)] hover:opacity-80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!doneMsg && answer === "waiting" ? (
          <div role="status" className="mt-5 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <CheckCircle2 aria-hidden className="mx-auto h-9 w-9 text-emerald-600" />
            <p className="text-[15px] font-semibold text-emerald-900">You have already asked for this. We write to you as soon as a place is free.</p>
            <button type="button" onClick={onClose} className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-[#0B2545] px-6 text-[13.5px] font-semibold text-white">Done</button>
          </div>
        ) : doneMsg ? (
          <div role="status" className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center space-y-3">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
            <p className="text-[15px] font-semibold text-emerald-900">{doneMsg}</p>
            <p className="text-[12.5px] text-emerald-800">
              We recorded your interest for <strong>{target.name}</strong> ({email}).
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-[var(--lit-btn-solid-bg,#0B2545)] px-6 text-[13.5px] font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] hover:opacity-90"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void submit(e)} className="mt-5 space-y-3.5">
            <div>
              <label htmlFor="beta-email" className="mb-1 block text-[12.5px] font-semibold text-[var(--lit-ink,#121826)]">
                Email address *
              </label>
              <input
                id="beta-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3.5 py-2.5 text-[14px] text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="beta-name" className="mb-1 block text-[12.5px] font-semibold text-[var(--lit-ink,#121826)]">
                  Name
                </label>
                <input
                  id="beta-name"
                  type="text"
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3.5 py-2.5 text-[14px] text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)]"
                />
              </div>
              <div>
                <label htmlFor="beta-org" className="mb-1 block text-[12.5px] font-semibold text-[var(--lit-ink,#121826)]">
                  Team / Company
                </label>
                <input
                  id="beta-org"
                  type="text"
                  maxLength={160}
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3.5 py-2.5 text-[14px] text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="beta-usecase" className="mb-1 block text-[12.5px] font-semibold text-[var(--lit-ink,#121826)]">
                What do you want to build or connect? <span className="font-normal opacity-70">(optional)</span>
              </label>
              <textarea
                id="beta-usecase"
                rows={2}
                maxLength={1000}
                value={useCase}
                onChange={(e) => setUseCase(e.target.value)}
                placeholder="Tell us how you plan to use this feature…"
                className="w-full resize-none rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3.5 py-2.5 text-[13.5px] text-[var(--lit-ink,#121826)] outline-none focus:border-[var(--lit-blue,#1565C0)]"
              />
            </div>

            {error ? (
              <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
                {error}
              </p>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full px-4 py-2 text-[13.5px] font-semibold text-[var(--lit-text-muted,#52677C)] hover:bg-black/[0.05]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-full bg-[#0EA5E9] px-6 py-2.5 text-[14px] font-semibold text-white shadow-sm hover:bg-[#0284C7] disabled:opacity-60"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {busy ? "Requesting…" : "Request for Beta"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}

"use client";

import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, ShieldCheck, Search } from "lucide-react";

interface VerifiedDocument {
  documentType: string;
  reference: string;
  title: string;
  issuedAt: string | null;
  signatory: string | null;
  organisation: string | null;
}

type State =
  | { kind: "idle" }
  | { kind: "checking"; hash: string }
  | { kind: "verified"; hash: string; document: VerifiedDocument }
  | { kind: "not_issued"; hash: string }
  | { kind: "error"; message: string };

const HEX = /^[0-9a-f]{64}$/;
const MIN_SCAN_MS = 900; // long enough to read as a deliberate check, short enough not to annoy

function formatUtc(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : `${d.toLocaleString("en-GB", { timeZone: "UTC", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} UTC`;
}

/** Hash characters flicker left to right while the server lookup runs. */
function ScanTicker({ hash, reduce }: { hash: string; reduce: boolean }) {
  const [revealed, setRevealed] = useState(reduce ? hash.length : 0);
  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setRevealed((n) => (n >= hash.length ? hash.length : n + 3)), 30);
    return () => window.clearInterval(id);
  }, [hash, reduce]);
  return (
    <p className="font-mono text-[11px] sm:text-xs break-all leading-relaxed" aria-hidden>
      <span className="text-[#1565C0]">{hash.slice(0, revealed)}</span>
      <span className="text-slate-300">{hash.slice(revealed)}</span>
    </p>
  );
}

function DrawnCheck({ reduce }: { reduce: boolean }) {
  return (
    <motion.div
      className="relative w-14 h-14 shrink-0"
      initial={reduce ? false : { scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
    >
      {!reduce && (
        <motion.span
          className="absolute inset-0 rounded-full bg-emerald-400/30"
          initial={{ scale: 1, opacity: 0.6 }}
          animate={{ scale: 1.8, opacity: 0 }}
          transition={{ duration: 1.1, ease: "easeOut" }}
          aria-hidden
        />
      )}
      <svg viewBox="0 0 56 56" className="relative w-14 h-14" aria-hidden>
        <circle cx="28" cy="28" r="26" fill="#ECFDF5" stroke="#10B981" strokeWidth="2" />
        <motion.path
          d="M17 29 l7 7 l15 -16"
          fill="none"
          stroke="#047857"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={reduce ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.15, ease: "easeOut" }}
        />
      </svg>
    </motion.div>
  );
}

export default function AgreementHashVerifier() {
  const reduce = useReducedMotion() ?? false;
  const [input, setInput] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const inputRef = useRef<HTMLInputElement>(null);

  const verify = useCallback(async (raw: string) => {
    const hash = raw.trim().toLowerCase();
    if (!HEX.test(hash)) {
      setState({ kind: "error", message: "A SHA-256 digest is exactly 64 characters, using only 0-9 and a-f." });
      return;
    }
    setState({ kind: "checking", hash });
    const started = Date.now();
    try {
      const res = await fetch("/api/agreements/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ hash }),
      });
      const data = (await res.json().catch(() => ({}))) as { verified?: boolean; document?: VerifiedDocument; error?: string };
      const wait = MIN_SCAN_MS - (Date.now() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (!res.ok && res.status !== 200) {
        setState({ kind: "error", message: data.error ?? "Verification is temporarily unavailable. Please try again." });
      } else if (data.verified && data.document) {
        setState({ kind: "verified", hash, document: data.document });
      } else {
        setState({ kind: "not_issued", hash });
      }
    } catch {
      setState({ kind: "error", message: "Could not reach the verification service. Check your connection and try again." });
    }
  }, []);

  // Deep link from emails and PDFs: /verify?hash=<digest>
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("hash");
    if (fromUrl) {
      setInput(fromUrl);
      void verify(fromUrl);
    }
  }, [verify]);

  const busy = state.kind === "checking";

  return (
    <div className="rounded-3xl border border-[#DFE7EF] bg-white p-6 sm:p-8 shadow-xs space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void verify(input);
        }}
        className="space-y-3"
      >
        <label htmlFor="verify-hash" className="block text-xs font-bold uppercase tracking-wider text-[#121826]">
          Paste the SHA-256 code from your document
        </label>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            id="verify-hash"
            ref={inputRef}
            type="text"
            inputMode="text"
            autoComplete="off"
            spellCheck={false}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (state.kind !== "checking") setState({ kind: "idle" });
            }}
            placeholder="64-character code, e.g. 3f7a…c91e"
            className="flex-1 rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-3 text-xs font-mono text-[#121826] outline-none focus:border-[#1565C0] focus:ring-2 focus:ring-[#1565C0]/15"
          />
          <button type="submit" disabled={busy} className="lit-btn lit-btn-primary justify-center disabled:opacity-60" aria-busy={busy}>{busy ? <Loader2 aria-hidden className="inline-block h-4 w-4 shrink-0 animate-spin align-[-2px] mr-1.5" /> : null}
            <Search className="w-4 h-4" aria-hidden />
            <span>{busy ? "Checking…" : "Verify"}</span>
          </button>
        </div>
      </form>

      <div aria-live="polite" className="min-h-[1px]">
        <AnimatePresence mode="wait">
          {state.kind === "checking" && (
            <motion.div
              key="checking"
              initial={{ opacity: 0, y: reduce ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-blue-100 bg-blue-50/50 p-4 space-y-2"
            >
              <p className="text-xs font-semibold text-[#1565C0]">Checking LIT&apos;s record of issued documents…</p>
              <ScanTicker hash={state.hash} reduce={reduce} />
            </motion.div>
          )}

          {state.kind === "verified" && (
            <motion.div
              key="verified"
              initial={{ opacity: 0, y: reduce ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 flex flex-col sm:flex-row gap-4"
            >
              <DrawnCheck reduce={reduce} />
              <div className="flex-1 space-y-3">
                <div>
                  <p className="text-base font-bold text-emerald-900">Verified — issued by Logic&nbsp;Intelligence&nbsp;Technologies</p>
                  <p className="text-xs text-emerald-800 mt-0.5">This code matches a document in our records exactly.</p>
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
                  <div><dt className="text-emerald-700">Document</dt><dd className="font-semibold text-slate-900">{state.document.documentType}</dd></div>
                  <div><dt className="text-emerald-700">Reference</dt><dd className="font-mono font-semibold text-slate-900">{state.document.reference}</dd></div>
                  <div className="sm:col-span-2"><dt className="text-emerald-700">Title</dt><dd className="font-semibold text-slate-900">{state.document.title}</dd></div>
                  <div><dt className="text-emerald-700">Signed / issued</dt><dd className="text-slate-900">{formatUtc(state.document.issuedAt)}</dd></div>
                  {state.document.signatory ? (
                    <div><dt className="text-emerald-700">Signatory</dt><dd className="text-slate-900">{state.document.signatory}</dd></div>
                  ) : null}
                  {state.document.organisation ? (
                    <div><dt className="text-emerald-700">Organisation</dt><dd className="text-slate-900">{state.document.organisation}</dd></div>
                  ) : null}
                </dl>
              </div>
            </motion.div>
          )}

          {(state.kind === "not_issued" || state.kind === "error") && (
            <motion.div
              key={state.kind}
              initial={{ opacity: 0 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, x: [0, -8, 8, -5, 5, 0] }}
              transition={{ duration: 0.45 }}
              exit={{ opacity: 0 }}
              className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900"
            >
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              {state.kind === "not_issued" ? (
                <div>
                  <p className="font-bold text-sm">Not issued by LIT</p>
                  <p className="mt-1 leading-relaxed">
                    This code does not match any signed agreement, quotation, invoice or receipt in our records. If you were sent
                    this document, it may have been altered — contact us before relying on it.
                  </p>
                </div>
              ) : (
                <p className="font-semibold">{state.message}</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="pt-4 border-t border-[#DFE7EF] flex items-center gap-2 text-xs text-[#52677C]">
        <ShieldCheck className="w-4 h-4 text-[#1565C0]" />
        <span>Changing even one character of a document produces a completely different code, so only genuine LIT documents verify.</span>
      </div>
    </div>
  );
}

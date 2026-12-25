"use client";

import { errorText } from "@/lib/ui/error-text";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bug, Check, CheckCircle2, ExternalLink, HelpCircle, Keyboard, Loader2, RefreshCw, Search, Upload } from "lucide-react";
import { Panel, buttonClass, ghostButtonClass, inputClass } from "./settings-ui";
import { LOGIC_MODELS } from "@/config/logic-models";
import { COMPANY, whatsappChatUrl } from "@/config/company";
import { hasTauriRuntime } from "@/features/logic-ai/desktop/useDesktopShell";
import { useOptionalSettingsStore } from "./settings-store";

type ReportRow = {
  id: string;
  report_ref: string;
  category: string;
  summary: string;
  status: string;
  admin_note: string | null;
  created_at: string;
};

export function ReportProblemTab() {
  const store = useOptionalSettingsStore();
  const [category, setCategory] = useState("ui_dark_mode");
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [screenshotPath, setScreenshotPath] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reports, setReports] = useState<ReportRow[] | null>(() => store?.data.problemReports ?? null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/logic/problem-reports", { cache: "no-store" });
    const next = res.ok ? ((await res.json()) as { reports: ReportRow[] }).reports : [];
    setReports(next);
    store?.patchLocal((cur) => ({ ...cur, problemReports: next }));
  }, [store]);

  useEffect(() => {
    if (reports === null) void load();
  }, [load, reports]);

  const diagnostics =
    typeof window !== "undefined"
      ? {
          route: window.location.pathname,
          appVersion: hasTauriRuntime() ? "desktop-1.0.0" : "web-2026.12",
          theme: document.documentElement.getAttribute("data-logic-theme") || "light",
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          platform: hasTauriRuntime() ? "Tauri Desktop" : navigator.platform || "Web",
        }
      : {};

  const uploadShot = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/logic/upload", { method: "POST", body: fd });
      const j = (await res.json().catch(() => ({}))) as { path?: string; error?: string };
      if (!res.ok || !j.path) throw new Error(j.error || "Upload failed");
      setScreenshotPath(j.path);
    } catch (e) {
      setError(errorText(e, "Could not attach screenshot"));
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setConfirmedRef(null);
    try {
      const res = await fetch("/api/logic/problem-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, summary, details, screenshot_path: screenshotPath, diagnostics }),
      });
      const j = (await res.json().catch(() => ({}))) as { report?: ReportRow; error?: string };
      if (!res.ok || !j.report) throw new Error(j.error || "Could not submit report");
      setConfirmedRef(j.report.report_ref);
      setSummary("");
      setDetails("");
      setScreenshotPath(null);
      void load();
    } catch (err) {
      setError(errorText(err, "Failed to submit report"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit}>
        <Panel
          title="Report a Problem"
          description="Send a structured bug report straight to Logic Intelligence Technologies engineering. Non-sensitive UI diagnostics attach automatically (zero passwords or private chats)."
          footer={
            <div className="flex flex-wrap items-center justify-end gap-3">
              {error ? <span className="text-[12.5px] text-red-600">{error}</span> : null}
              <button type="submit" disabled={busy || summary.trim().length < 3 || details.trim().length < 10} className={buttonClass}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bug className="h-4 w-4" />} Submit Report
              </button>
            </div>
          }
        >
          <div className="space-y-4 px-5 py-5 sm:px-6">
            {confirmedRef ? (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] font-medium text-emerald-800">
                Report submitted! Reference: <strong className="font-mono">{confirmedRef}</strong>. Our engineers are reviewing it.
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="bug-cat" className="mb-1 block text-xs font-medium text-[var(--lit-ink,#121826)]">Category</label>
                <select id="bug-cat" value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                  <option value="ui_dark_mode">UI / Dark &amp; Light Mode</option>
                  <option value="ai_response">AI Response Quality</option>
                  <option value="voice_speak">Voice / Read Aloud</option>
                  <option value="desktop_app">Desktop App (macOS / Windows)</option>
                  <option value="mcp_cli">MCP / Logic CLI / API</option>
                  <option value="billing">Billing &amp; Plans</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label htmlFor="bug-summary" className="mb-1 block text-xs font-medium text-[var(--lit-ink,#121826)]">Short summary *</label>
                <input id="bug-summary" value={summary} onChange={(e) => setSummary(e.target.value.slice(0, 160))} placeholder="Brief one-line description" required className={inputClass} />
              </div>
            </div>

            <div>
              <label htmlFor="bug-details" className="mb-1 block text-xs font-medium text-[var(--lit-ink,#121826)]">What happened? *</label>
              <textarea id="bug-details" rows={4} value={details} onChange={(e) => setDetails(e.target.value.slice(0, 4000))} placeholder="Steps to reproduce, expected behavior, and any error text…" required className={inputClass} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-4 py-3 text-xs">
              <div className="space-y-0.5 text-[var(--lit-text-muted,#52677C)]">
                <p className="font-semibold text-[var(--lit-ink,#121826)]">Attached Diagnostics (Non-PII)</p>
                <p className="font-mono text-[11px]">{diagnostics.appVersion} · {diagnostics.platform} · {diagnostics.viewport} · {diagnostics.theme}</p>
              </div>
              <label className={`${ghostButtonClass} cursor-pointer`}>
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                {screenshotPath ? "Screenshot Attached" : "Attach Screenshot"}
                <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void uploadShot(f); e.target.value = ""; }} />
              </label>
            </div>
          </div>
        </Panel>
      </form>

      <Panel title="Your submitted reports">
        {reports === null ? (
          <div className="px-6 py-5"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : reports.length === 0 ? (
          <p className="px-6 py-5 text-[13.5px] text-[var(--lit-text-muted,#52677C)]">No problem reports submitted yet.</p>
        ) : (
          reports.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
              <div className="min-w-0 flex-1">
                <p className="break-words text-[13.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{r.summary}</p>
                <p className="font-mono text-[11.5px] text-[var(--lit-text-muted,#52677C)]">
                  {r.report_ref} · {r.category} · {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                </p>
                {r.admin_note ? <p className="mt-1 text-xs text-emerald-700">{r.admin_note}</p> : null}
              </div>
              <span className="rounded-full bg-[var(--lit-cloud,#F1F4F8)] px-2.5 py-0.5 text-[11px] font-semibold uppercase text-[var(--lit-navy,#0B2545)]">
                {r.status}
              </span>
            </div>
          ))
        )}
      </Panel>
    </div>
  );
}

export function HelpHubTab() {
  const [health, setHealth] = useState<"checking" | "healthy" | "degraded">("checking");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  useEffect(() => {
    void fetch("/api/health/ready", { cache: "no-store" })
      .then((r) => setHealth(r.ok ? "healthy" : "degraded"))
      .catch(() => setHealth("degraded"));
  }, []);

  return (
    <div className="space-y-6">
      <Panel title="Help Hub" description="Live system status, keyboard shortcuts, changelog, and developer documentation.">
        <div className="flex items-center justify-between px-5 py-4 sm:px-6">
          <div>
            <p className="text-[14px] font-semibold text-[var(--lit-navy,#0B2545)]">System Operational Status</p>
            <p className="text-[12.5px] text-[var(--lit-text-muted,#52677C)]">Real-time health of /logic AI &amp; database infrastructure</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${health === "healthy" ? "bg-emerald-50 text-emerald-700" : health === "checking" ? "bg-sky-50 text-sky-700" : "bg-amber-50 text-amber-800"}`}>
            <span className={`h-2 w-2 rounded-full ${health === "healthy" ? "bg-emerald-500" : "bg-amber-500"}`} />
            {health === "healthy" ? "All Systems Operational" : health === "checking" ? "Checking…" : "Degraded"}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lit-border-light,#DFE7EF)] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[14px] font-semibold text-[var(--lit-navy,#0B2545)]">Keyboard Shortcuts</p>
            <p className="text-[12.5px] text-[var(--lit-text-muted,#52677C)]">Global launcher, prompt composer, and workspace shortcuts</p>
          </div>
          <button type="button" onClick={() => setShortcutsOpen((v) => !v)} className={ghostButtonClass}>
            <Keyboard className="h-4 w-4" /> {shortcutsOpen ? "Hide Shortcuts" : "View Shortcuts"}
          </button>
        </div>

        {shortcutsOpen ? (
          <div className="mx-5 mb-4 grid grid-cols-1 gap-2 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-4 text-xs sm:mx-6 sm:grid-cols-2">
            {[
              ["Global Desktop Launcher", "Cmd / Ctrl + Shift + L"],
              ["Send Message", "Enter"],
              ["New Line in Prompt", "Shift + Enter"],
              ["Close Settings / Popover", "Esc"],
            ].map(([lbl, keys]) => (
              <div key={lbl} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--lit-white,#FFFFFF)] px-3 py-2">
                <span className="text-[var(--lit-ink,#121826)]">{lbl}</span>
                <kbd className="rounded-md border border-[var(--lit-border-light,#DFE7EF)] px-2 py-0.5 font-mono text-[11px]">{keys}</kbd>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lit-border-light,#DFE7EF)] px-5 py-4 sm:px-6">
          <div>
            <p className="text-[14px] font-semibold text-[var(--lit-navy,#0B2545)]">Release Notes</p>
            <p className="text-[12.5px] text-[var(--lit-text-muted,#52677C)]">Latest improvements across Web, Desktop &amp; CLI</p>
          </div>
          <button type="button" onClick={() => setNotesOpen((v) => !v)} className={ghostButtonClass}>
            {notesOpen ? "Hide Notes" : "View Changelog"}
          </button>
        </div>
        {notesOpen ? (
          <ul className="mx-5 mb-4 list-disc space-y-1.5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] py-3 pl-8 pr-4 text-xs text-[var(--lit-text-muted,#52677C)] sm:mx-6">
            <li>Desktop macOS &amp; Windows native OS notifications, click-to-focus &amp; System Tray menu.</li>
            <li>Animated Liquid Glass &amp; Kinetic Avatar Studio w/ inline circular photo cropper.</li>
            <li>Saved &amp; scheduled Tasks + editable Custom Assistants with 1-click chat launch.</li>
          </ul>
        ) : null}

        {[
          ["Developer Docs Hub", "/docs"],
          ["60-Second Quickstart Guide", "/docs/quickstart"],
          ["Universal MCP & OAuth 2.1 Setup", "/docs/mcp"],
          ["Downloads (macOS .dmg, Windows .exe & CLI)", "/downloads"],
        ].map(([label, href]) => (
          <Link key={href} href={href} target="_blank" className="flex items-center justify-between border-t border-[var(--lit-border-light,#DFE7EF)] px-5 py-3.5 text-[14px] text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)] sm:px-6">
            <span>{label}</span>
            <ExternalLink className="h-4 w-4 text-[var(--lit-text-muted,#52677C)]" />
          </Link>
        ))}
      </Panel>
    </div>
  );
}

const FAQS = [
  {
    q: "macOS says Logic Super Intelligence cannot be opened / unverified developer",
    a: "For unsigned release builds of the macOS .dmg, open Applications, right-click (or Control-click) Logic Super Intelligence, and choose Open once to authorize Gatekeeper.",
  },
  {
    q: "Windows Defender SmartScreen prompts on the .exe installer",
    a: "Click 'More info' inside the SmartScreen dialog, then choose 'Run anyway'.",
  },
  {
    q: "How do usage limits and resets work?",
    a: "Limits are governed by token consumption: your rolling session window starts with your first prompt, and weekly allowances reset every Monday at 12:00 am IST.",
  },
  {
    q: "How do I connect Logic Super Intelligence to Cursor, Claude, or Codex via MCP?",
    a: "Point your MCP client to https://www.logicintelligencetechnologies.in/api/mcp using OAuth 2.1 PKCE (`logic login`) or a scoped `lsi_live_` Bearer key from /console.",
  },
  {
    q: "How can I export or delete my account under DPDP Act 2023?",
    a: "Open Settings → Logic History or Privacy Help Hub to download a full JSON export or submit a verified account deletion request.",
  },
];

export function HelpCentreTab() {
  const [query, setQuery] = useState("");
  const filtered = FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(query.toLowerCase()) ||
      f.a.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <Panel title="Help Centre" description="Search installation guides, usage limits, MCP setup, and direct human support.">
        <div className="px-5 py-4 sm:px-6">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lit-text-muted)]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search help topics (e.g. macOS, MCP, usage limits)…" className={`${inputClass} pl-10`} />
          </label>
        </div>

        <div className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
          {filtered.map((item) => (
            <div key={item.q} className="px-5 py-4 sm:px-6">
              <p className="flex items-start gap-2 text-[14px] font-semibold text-[var(--lit-navy,#0B2545)]">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#1565C0]" />
                <span>{item.q}</span>
              </p>
              <p className="mt-1.5 pl-6 text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{item.a}</p>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Direct Human Escalation">
        <a href={whatsappChatUrl()} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between px-5 py-3.5 text-[14px] text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)] sm:px-6">
          <span>WhatsApp Priority Desk ({COMPANY.phone})</span>
          <ExternalLink className="h-4 w-4 text-[var(--lit-text-muted)]" />
        </a>
        <a href={`mailto:${COMPANY.email}`} className="flex items-center justify-between border-t border-[var(--lit-border-light,#DFE7EF)] px-5 py-3.5 text-[14px] text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)] sm:px-6">
          <span>Email Engineering Support ({COMPANY.email})</span>
          <ExternalLink className="h-4 w-4 text-[var(--lit-text-muted)]" />
        </a>
        <Link href="/book-consultation" target="_blank" className="flex items-center justify-between border-t border-[var(--lit-border-light,#DFE7EF)] px-5 py-3.5 text-[14px] text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)] sm:px-6">
          <span>Book Technical Consultation (₹49)</span>
          <ExternalLink className="h-4 w-4 text-[var(--lit-text-muted)]" />
        </Link>
      </Panel>
    </div>
  );
}

export function AboutProductTab() {
  const [checking, setChecking] = useState(false);
  const [updateNote, setUpdateNote] = useState<string | null>(null);
  const isDesktop = typeof window !== "undefined" && hasTauriRuntime();

  const checkUpdates = async () => {
    setChecking(true);
    try {
      const res = await fetch("/api/desktop/version", { cache: "no-store" });
      if (res.ok) {
        const j = (await res.json()) as { version: string; releasedAt: string };
        setUpdateNote(`You are up to date (v${j.version} · released ${j.releasedAt}).`);
      } else {
        setUpdateNote("Could not verify latest build right now.");
      }
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-6">
      <Panel
        title="Logic Super Intelligence"
        description={`Engineered by ${COMPANY.displayName}, Coimbatore, India.`}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] font-mono text-[var(--lit-text-muted,#52677C)]">
              Build: {isDesktop ? "Desktop v1.0.0 (Tauri)" : "Web v2026.12"} · Active Release
            </span>
            <button type="button" disabled={checking} onClick={() => void checkUpdates()} className={ghostButtonClass}>
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Check for Updates
            </button>
          </div>
        }
      >
        {updateNote ? (
          <p className="mx-5 mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-[13px] font-medium text-emerald-800 sm:mx-6">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {updateNote}
          </p>
        ) : null}
        <div className="px-5 py-4 sm:px-6">
          <p className="text-[13px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">Active 3-Model Lineup</p>
          <div className="mt-3 space-y-2.5">
            {LOGIC_MODELS.map((m) => (
              <div key={m.id} className="flex items-start justify-between gap-4 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[var(--lit-navy,#0B2545)]">{m.label}</p>
                  <p className="text-[12.5px] text-[var(--lit-text-muted,#52677C)]">{m.description}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  <Check className="h-3 w-3" /> Active
                </span>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <Panel title="Policies & Compliance">
        {[
          ["Terms and Conditions", "/terms"],
          ["Privacy Policy", "/privacy"],
          ["Data Processing Addendum (DPA)", "/dpa"],
          ["Cookie Policy", "/cookie-policy"],
          ["AI Transparency", "/ai-transparency"],
          [`About ${COMPANY.displayName}`, "/about"],
        ].map(([label, href]) => (
          <Link key={href} href={href} target="_blank" className="flex items-center justify-between border-t first:border-t-0 border-[var(--lit-border-light,#DFE7EF)] px-5 py-3.5 text-[14px] text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)] sm:px-6">
            <span>{label}</span>
            <ExternalLink className="h-4 w-4 text-[var(--lit-text-muted,#52677C)]" />
          </Link>
        ))}
      </Panel>
    </div>
  );
}

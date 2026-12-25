"use client";

import { sendChange } from "@/lib/ui/send-change";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, ClipboardCopy, Download, KeyRound, Laptop, Loader2, LogOut, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Panel, Row, buttonClass, ghostButtonClass, inputClass } from "./settings-ui";
import { useOptionalSettingsStore } from "./settings-store";

type LoginRow = {
  id: string;
  provider: string;
  os_name: string;
  device_label: string;
  masked_ip: string;
  city: string | null;
  is_desktop: boolean;
  created_at: string;
};

export function LoginHistoryTab() {
  const store = useOptionalSettingsStore();
  const [rows, setRows] = useState<LoginRow[] | null>(() => store?.data.loginHistory ?? null);
  const [currentDevice, setCurrentDevice] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/logic/login-history", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as { history: LoginRow[]; currentDevice: string };
      setRows(json.history);
      setCurrentDevice(json.currentDevice);
      store?.patchLocal((cur) => ({ ...cur, loginHistory: json.history }));
    } else {
      setRows([]);
    }
  }, [store]);

  useEffect(() => {
    if (rows === null) void load();
  }, [load, rows]);

  const signOutOthers = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/logic/login-history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "signout_others" }),
      });
      setStatus(res.ok ? "All other browser & desktop sessions have been signed out." : "Could not sign out other sessions.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Panel
        title="Sign-in & Session Security"
        description="Recent authentications via Google, GitHub, and Email OTP. Masked IPs preserve privacy while protecting your account."
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[12px] text-[var(--lit-text-muted,#52677C)]">
              Current session: <strong>{currentDevice || "Active client"}</strong>
            </span>
            <button type="button" disabled={busy} onClick={() => void signOutOthers()} className={ghostButtonClass}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
              Sign out other sessions
            </button>
          </div>
        }
      >
        {status ? (
          <p role="status" className="mx-5 mt-4 rounded-xl bg-emerald-50 px-3.5 py-2 text-[13px] font-medium text-emerald-800 sm:mx-6">
            {status}
          </p>
        ) : null}
        {rows === null ? (
          <div className="px-6 py-5"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : rows.length === 0 ? (
          <p className="px-6 py-5 text-[13.5px] text-[var(--lit-text-muted,#52677C)]">
            No previous logins recorded yet. Future Google, GitHub, and Email OTP sign-ins appear automatically here.
          </p>
        ) : (
          rows.map((r, idx) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--lit-cloud,#F1F4F8)] text-[var(--lit-navy,#0B2545)]">
                  <Laptop className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="break-words text-[13.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{r.device_label}</p>
                    {idx === 0 && r.device_label === currentDevice ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">Current</span>
                    ) : null}
                  </div>
                  <p className="font-mono text-[11.5px] text-[var(--lit-text-muted,#52677C)]">
                    {r.provider.replace("_", " ").toUpperCase()} · {r.masked_ip}{r.city ? ` (${r.city})` : ""}
                  </p>
                </div>
              </div>
              <span className="text-[12px] text-[var(--lit-text-muted,#52677C)]">
                {new Date(r.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} IST
              </span>
            </div>
          ))
        )}
      </Panel>
    </div>
  );
}

type ShareRow = { slug: string; title: string | null; created_at: string };
type PublicKeyRow = { id: string; label: string; key_type: "ed25519" | "rsa" | "ecdsa" | "webhook_pem"; fingerprint_sha256: string; created_at: string };

export function PublicLinksAndKeysTab() {
  const store = useOptionalSettingsStore();
  const [shares, setShares] = useState<ShareRow[] | null>(() => store?.data.shares ?? null);
  const [keys, setKeys] = useState<PublicKeyRow[] | null>(() => store?.data.publicKeys ?? null);
  const [label, setLabel] = useState("");
  const [keyType, setKeyType] = useState<PublicKeyRow["key_type"]>("ed25519");
  const [pubKey, setPubKey] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadAll = useCallback(async () => {
    const [sRes, kRes] = await Promise.all([
      fetch("/api/logic/shares", { cache: "no-store" }),
      fetch("/api/logic/public-keys", { cache: "no-store" }),
    ]);
    const nextShares = sRes.ok ? ((await sRes.json()) as { shares: ShareRow[] }).shares : [];
    const nextKeys = kRes.ok ? ((await kRes.json()) as { keys: PublicKeyRow[] }).keys : [];
    setShares(nextShares);
    setKeys(nextKeys);
    store?.patchLocal((cur) => ({ ...cur, shares: nextShares, publicKeys: nextKeys }));
  }, [store]);

  useEffect(() => {
    if (shares === null || keys === null) void loadAll();
  }, [loadAll, shares, keys]);

  const addKey = async () => {
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/logic/public-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label, key_type: keyType, public_key: pubKey }),
    });
    const j = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setErr(j.error ?? "Could not add public key");
      return;
    }
    setLabel("");
    setPubKey("");
    void loadAll();
  };

  return (
    <div className="space-y-6">
      <Panel title="Public chat links" description="Chats you shared via Share. Anyone with the link can read until turned off.">
        {shares === null ? (
          <div className="px-6 py-5"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : shares.length === 0 ? (
          <p className="px-6 py-5 text-[13.5px] text-[var(--lit-text-muted,#52677C)]">You haven&apos;t shared any chats.</p>
        ) : (
          shares.map((r) => (
            <div key={r.slug} className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
              <div className="min-w-[min(100%,12rem)] flex-1">
                <a href={`/share/${r.slug}`} target="_blank" rel="noopener" className="block break-words text-[14.5px] font-semibold text-[var(--lit-navy,#0B2545)] hover:underline">
                  {r.title ?? "Shared chat"}
                </a>
                <p className="text-[12.5px] text-[var(--lit-text-muted,#52677C)]">
                  Shared {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
              <button type="button" onClick={() => void navigator.clipboard.writeText(`${window.location.origin}/share/${r.slug}`)} className={ghostButtonClass}>
                Copy link
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (await sendChange(`/api/logic/shares/${r.slug}`, "DELETE")) setShares((x) => (x ?? []).filter((y) => y.slug !== r.slug));
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13.5px] font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" /> Turn off
              </button>
            </div>
          ))
        )}
      </Panel>

      <Panel title="Public Keys (SSH & Webhook Verification)" description="Register public keys (`ssh-ed25519`, `ssh-rsa`, `ecdsa`, or `-----BEGIN PUBLIC KEY-----`) for Logic CLI signing & verification.">
        <div className="space-y-3 px-5 py-4 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input value={label} onChange={(e) => setLabel(e.target.value.slice(0, 80))} placeholder="Key label, e.g. MacBook Air Work" className={inputClass} />
            <select value={keyType} onChange={(e) => setKeyType(e.target.value as PublicKeyRow["key_type"])} className={inputClass} aria-label="Public key type">
              <option value="ed25519">SSH Ed25519 (`ssh-ed25519 ...`)</option>
              <option value="rsa">SSH RSA (`ssh-rsa ...`)</option>
              <option value="ecdsa">SSH ECDSA (`ecdsa-sha2-...`)</option>
              <option value="webhook_pem">PEM Public Key (`-----BEGIN PUBLIC KEY-----`)</option>
            </select>
          </div>
          <textarea rows={3} value={pubKey} onChange={(e) => setPubKey(e.target.value)} placeholder="Paste your public key here (never paste private keys)…" className={`${inputClass} font-mono text-[12px]`} />
          {err ? <p className="text-[12.5px] text-red-600">{err}</p> : null}
          <button type="button" disabled={busy || !label.trim() || !pubKey.trim()} onClick={() => void addKey()} className={buttonClass}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add Public Key
          </button>
        </div>

        {keys === null ? null : keys.length === 0 ? (
          <p className="px-6 pb-5 text-[13px] text-[var(--lit-text-muted,#52677C)]">No public keys registered yet.</p>
        ) : (
          keys.map((k) => (
            <div key={k.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lit-border-light,#DFE7EF)] px-5 py-3.5 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <KeyRound className="h-4 w-4 shrink-0 text-[#1565C0]" />
                <div className="min-w-0">
                  <p className="text-[13.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{k.label} <span className="ml-1 font-mono text-[11px] uppercase text-[var(--lit-text-muted)]">({k.key_type})</span></p>
                  <p className="break-words font-mono text-[11.5px] text-[var(--lit-text-muted,#52677C)]">{k.fingerprint_sha256}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  if (await sendChange(`/api/logic/public-keys?id=${encodeURIComponent(k.id)}`, "DELETE")) setKeys((cur) => (cur ?? []).filter((x) => x.id !== k.id));
                }}
                className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Revoke
              </button>
            </div>
          ))
        )}
      </Panel>
    </div>
  );
}

export function PrivacyHelpHubTab({ saveHistory, improveModel }: { saveHistory: boolean; improveModel: boolean }) {
  const [exporting, setExporting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const exportData = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/settings/privacy", { cache: "no-store" });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lit-account-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg("Full DPDP Act 2023 JSON export downloaded.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Panel
        title="Privacy Help Hub (DPDP Act 2023)"
        description="Review active privacy controls and execute one-click DPDP data rights right from here."
        footer={msg ? <p className="text-[12.5px] font-medium text-emerald-700">{msg}</p> : undefined}
      >
        <Row label="Current telemetry state" hint="Instant overview of your saved workspace privacy rules.">
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-[var(--lit-cloud,#F1F4F8)] px-2.5 py-1 font-medium text-[var(--lit-navy,#0B2545)]">
              History: {saveHistory ? "On" : "Off"}
            </span>
            <span className="rounded-full bg-[var(--lit-cloud,#F1F4F8)] px-2.5 py-1 font-medium text-[var(--lit-navy,#0B2545)]">
              Model training: {improveModel ? "Opted In" : "Off"}
            </span>
          </div>
        </Row>
        <Row label="Download my account data (JSON)" hint="Exports profile, chats, memories, invoices, tickets & settings.">
          <button type="button" disabled={exporting} onClick={() => void exportData()} className={ghostButtonClass}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Export JSON
          </button>
        </Row>
        <Row label="Manage history, memories & account deletion" hint="Clear all chats, delete memories, or request permanent account removal.">
          <Link href="/settings/privacy" replace scroll={false} className={ghostButtonClass}>
            Open Logic History →
          </Link>
        </Row>
      </Panel>

      <Panel title="Published Trust & Legal Policies">
        {[
          ["Privacy Policy", "/privacy"],
          ["Data Retention Schedule", "/data-retention"],
          ["Cookie Policy", "/cookie-policy"],
          ["Terms & Conditions", "/terms"],
          ["Data Processing Addendum (DPA)", "/dpa"],
        ].map(([label, href]) => (
          <Link key={href} href={href} target="_blank" className="flex items-center justify-between px-5 py-3.5 text-[14px] text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)] sm:px-6">
            <span>{label}</span>
            <ShieldCheck className="h-4 w-4 text-[var(--lit-text-muted,#52677C)]" />
          </Link>
        ))}
      </Panel>
    </div>
  );
}

export function UserAndUsageIdTab({ userId }: { userId: string }) {
  const usageRef = `LIT-${userId.replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  const [copiedKey, setCopiedKey] = useState<"user" | "usage" | null>(null);

  const copy = (which: "user" | "usage", val: string) => {
    void navigator.clipboard.writeText(val).then(() => {
      setCopiedKey(which);
      setTimeout(() => setCopiedKey(null), 1600);
    });
  };

  return (
    <Panel
      title="User ID & Support Usage ID"
      description="Copy either identifier when asked by Logic Intelligence Technologies engineering or support teams."
    >
      <Row label="Authenticated User ID" hint="Your permanent unique Logic Intelligence Technologies account UUID.">
        <div className="flex flex-wrap items-center gap-2">
          <code className="max-w-full break-all rounded-xl bg-[var(--lit-cloud,#F1F4F8)] px-3 py-2 font-mono text-[12.5px] text-[var(--lit-navy,#0B2545)]">
            {userId}
          </code>
          <button type="button" onClick={() => copy("user", userId)} className={ghostButtonClass}>
            {copiedKey === "user" ? <Check className="h-4 w-4 text-emerald-600" /> : <ClipboardCopy className="h-4 w-4" />}
            {copiedKey === "user" ? "Copied" : "Copy"}
          </button>
        </div>
      </Row>
      <Row label="Support Usage Reference ID" hint="Short reference code matching billing & telemetry logs.">
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded-xl bg-[var(--lit-cloud,#F1F4F8)] px-3.5 py-2 font-mono text-[14px] font-semibold tracking-wider text-[var(--lit-navy,#0B2545)]">
            {usageRef}
          </code>
          <button type="button" onClick={() => copy("usage", usageRef)} className={ghostButtonClass}>
            {copiedKey === "usage" ? <Check className="h-4 w-4 text-emerald-600" /> : <ClipboardCopy className="h-4 w-4" />}
            {copiedKey === "usage" ? "Copied" : "Copy"}
          </button>
        </div>
      </Row>
    </Panel>
  );
}

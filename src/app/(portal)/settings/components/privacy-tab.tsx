"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Loader2, Trash2 } from "lucide-react";
import { Panel, Row, SaveStatus, Toggle, buttonClass, ghostButtonClass, inputClass, useSettingsSave } from "./settings-ui";

export function PrivacyTab({ saveHistory, deletionOpen }: { saveHistory: boolean; deletionOpen: boolean }) {
  const [history, setHistory] = useState(saveHistory);
  const { state, error, save } = useSettingsSave();
  const [clearState, setClearState] = useState<"idle" | "confirm" | "busy" | "done">("idle");
  const [deleteText, setDeleteText] = useState("");
  const [deleteState, setDeleteState] = useState<"idle" | "busy" | "sent" | "error">(deletionOpen ? "sent" : "idle");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const exportData = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/settings/privacy", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `lit-account-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* the button stays usable */
    } finally {
      setExporting(false);
    }
  };

  const clearChats = async () => {
    setClearState("busy");
    const res = await fetch("/api/logic/conversations", { method: "DELETE" });
    setClearState(res.ok ? "done" : "idle");
  };

  const requestDeletion = async () => {
    setDeleteState("busy");
    setDeleteError(null);
    const res = await fetch("/api/settings/privacy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "delete_account", confirm: deleteText }) });
    if (res.ok) setDeleteState("sent");
    else {
      setDeleteState("error");
      setDeleteError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not send the request.");
    }
  };

  return (
    <div className="space-y-6">
      <Panel title="Chat history" description="Logic Super Intelligence conversations are private to you. Staff cannot read them." footer={<SaveStatus state={state} error={error} />}>
        <Row label="Save chat history" hint="When off, new chats are not stored. You can still chat; the conversation is lost when you leave the page.">
          <Toggle
            label="Save chat history"
            checked={history}
            onChange={(v) => {
              setHistory(v);
              void save({ save_history: v });
            }}
          />
        </Row>
        <Row label="Delete all chats" hint="Removes every Logic Super Intelligence conversation from your account. This cannot be undone.">
          {clearState === "confirm" ? (
            <div className="flex gap-2">
              <button type="button" onClick={() => void clearChats()} className={`${buttonClass} !bg-red-600`}>Delete all</button>
              <button type="button" onClick={() => setClearState("idle")} className={ghostButtonClass}>Cancel</button>
            </div>
          ) : clearState === "done" ? (
            <span className="text-[13px] font-medium text-emerald-700">All chats deleted</span>
          ) : (
            <button type="button" disabled={clearState === "busy"} onClick={() => setClearState("confirm")} className={ghostButtonClass}>
              {clearState === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete all chats
            </button>
          )}
        </Row>
      </Panel>

      <Panel title="Your data" description={<>Under India&apos;s Digital Personal Data Protection Act, 2023 you can get a copy of your data and ask us to delete it. See <Link href="/data-retention" className="underline">Data Retention</Link> and our <Link href="/privacy" className="underline">Privacy Policy</Link>.</>}>
        <Row label="Export my data" hint="Download your profile, settings, chats, support tickets, payments and bookings as a JSON file.">
          <button type="button" onClick={() => void exportData()} disabled={exporting} className={ghostButtonClass}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Export
          </button>
        </Row>
        <div id="delete-account" className="scroll-mt-4 px-5 py-4 sm:px-6">
          <p className="text-[14px] font-medium text-[var(--lit-ink)]">Delete my account</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-[var(--lit-text-muted)]">
            We delete your account and personal data within 30 days and confirm by email. Invoices we must keep by law are kept only as long as the law requires.
          </p>
          {deleteState === "sent" ? (
            <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-[13px] text-emerald-800">Your deletion request has been received. We have emailed you a confirmation.</p>
          ) : (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input value={deleteText} onChange={(e) => setDeleteText(e.target.value)} placeholder="Type DELETE to confirm" aria-label="Type DELETE to confirm" className={`${inputClass} sm:max-w-[240px]`} />
              <button type="button" onClick={() => void requestDeletion()} disabled={deleteText !== "DELETE" || deleteState === "busy"} className={`${buttonClass} !bg-red-600`}>
                {deleteState === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Request deletion
              </button>
            </div>
          )}
          {deleteError ? <p role="alert" className="mt-2 text-[12.5px] text-red-600">{deleteError}</p> : null}
        </div>
      </Panel>
    </div>
  );
}

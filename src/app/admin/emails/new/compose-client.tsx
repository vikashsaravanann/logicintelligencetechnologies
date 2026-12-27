"use client";

import { Clock, Paperclip, Send, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AdminCard, adminButton, tabButtonClass } from "@/app/admin/components/ui";
import { composeText, sanitizeComposeHtml } from "@/lib/email/compose-html";
import {
  checkFiles,
  checkRecipients,
  checkSendAt,
  COMPOSE_DESIGNS,
  COMPOSE_LIMITS,
  DRAFT_ID,
  type ComposeDesign,
} from "@/lib/email/compose-shared";
import { EmailFrame, useDevice } from "../components/EmailFrame";
import { AddressField } from "./AddressField";
import { RichEditor } from "./RichEditor";

export interface SenderChoice {
  key: string;
  label: string;
  from: string;
  replyTo: string;
}

interface Draft {
  id: string;
  attempt: number;
  from: string;
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  html: string;
  design: ComposeDesign;
  signature: boolean;
}

const STORE = "lit-admin-compose-draft";
const freshDraft = (from: string): Draft => ({ id: crypto.randomUUID(), attempt: 0, from, to: [], cc: [], bcc: [], subject: "", html: "", design: "four", signature: from === "vikash" });
const isEmpty = (d: Draft) => !d.to.length && !d.cc.length && !d.bcc.length && !d.subject && !composeText(d.html);

/** A draft from this device, with anything unknown replaced. */
function readDraft(from: string): Draft {
  const base = freshDraft(from);
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "null") as Partial<Draft> | null;
    if (!saved || !DRAFT_ID.test(saved.id ?? "")) return base;
    const list = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);
    return {
      id: saved.id!,
      attempt: Number.isInteger(saved.attempt) ? saved.attempt! : 0,
      from: typeof saved.from === "string" ? saved.from : from,
      to: list(saved.to),
      cc: list(saved.cc),
      bcc: list(saved.bcc),
      subject: typeof saved.subject === "string" ? saved.subject : "",
      html: typeof saved.html === "string" ? sanitizeComposeHtml(saved.html) : "",
      design: COMPOSE_DESIGNS.some((d) => d.key === saved.design) ? saved.design! : "four",
      signature: saved.signature === true,
    };
  } catch {
    return base;
  }
}

const row = "flex items-center gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] px-4 py-2";
const rowLabel = "w-14 shrink-0 text-sm text-[var(--lit-text-muted,#52677C)]";

export function ComposeClient({ senders, ownEmail, laterNote }: { senders: SenderChoice[]; ownEmail: string | null; laterNote: string }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState<"" | "send" | "test" | "later">("");
  const [notice, setNotice] = useState<{ good: boolean; text: string } | null>(null);
  const [preview, setPreview] = useState("");
  const [previewProblem, setPreviewProblem] = useState("");
  const [device, setDevice] = useDevice();
  const [laterOpen, setLaterOpen] = useState(false);
  const [sendAt, setSendAt] = useState("");
  const working = useRef(false);
  const picker = useRef<HTMLInputElement>(null);

  // The draft lives on this device, so it can only be read after the page is in the browser.
  useEffect(() => setDraft(readDraft(senders[0].key)), [senders]);

  const change = useCallback((part: Partial<Draft>) => {
    setDraft((current) => (current ? { ...current, ...part } : current));
    setSaved("");
  }, []);

  const store = useCallback((value: Draft) => {
    try {
      if (isEmpty(value)) localStorage.removeItem(STORE);
      else localStorage.setItem(STORE, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (!draft) return;
    const timer = setTimeout(() => {
      if (!store(draft)) setSaved("Draft could not be saved");
      else setSaved(isEmpty(draft) ? "" : "Draft saved");
    }, 600);
    return () => clearTimeout(timer);
  }, [draft, store]);

  const subject = draft?.subject;
  const html = draft?.html;
  const design = draft?.design;
  const signature = draft?.signature;
  useEffect(() => {
    if (design === undefined) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/admin/emails/compose/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subject, html, design, signature }), signal: stop.signal });
        const body = await res.json();
        if (!res.ok || !body.ok) throw new Error(body.message);
        setPreview(body.html);
        setPreviewProblem("");
      } catch {
        if (!stop.signal.aborted) setPreviewProblem("The preview could not be made. Your draft is safe.");
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [subject, html, design, signature]);

  if (!draft) return <p className="text-sm text-[var(--lit-text-muted,#52677C)]">Loading your draft…</p>;

  const sender = senders.find((s) => s.key === draft.from) ?? senders[0];

  function problemWith(action: "send" | "test" | "later", d: Draft): string | null {
    if (!d.subject.trim()) return "Write a subject.";
    if (!composeText(sanitizeComposeHtml(d.html))) return "Write your message.";
    if (action !== "test") {
      const people = checkRecipients(d);
      if (!people.ok) return people.message;
    }
    if (action === "later") {
      if (files.length) return "An email with files cannot wait. Remove the files or send it now.";
      return checkSendAt(sendAt ? `${sendAt}:00+05:30` : "", Date.now());
    }
    return checkFiles(files);
  }

  async function send(action: "send" | "test" | "later") {
    if (!draft || working.current) return;
    const problem = problemWith(action, draft);
    if (problem) return setNotice({ good: false, text: problem });
    if (action === "send") {
      const count = draft.to.length + draft.cc.length + draft.bcc.length;
      if (!window.confirm(`Send this email to ${count === 1 ? (draft.to[0] ?? "1 address") : `${count} addresses`} now?`)) return;
    }
    working.current = true;
    setBusy(action);
    setNotice(null);
    try {
      const form = new FormData();
      form.set("payload", JSON.stringify({ ...draft, draftId: draft.id, from: sender.key, action, sendAt: action === "later" ? new Date(`${sendAt}:00+05:30`).toISOString() : undefined }));
      for (const file of files) form.append("files", file);
      // Keep the draft as it is sent, so a lost connection cannot lose it or change its key.
      store(draft);
      const res = await fetch("/api/admin/emails/compose", { method: "POST", body: form });
      const body = await res.json().catch(() => null);
      if (!body) throw new Error("no answer");
      setNotice({ good: Boolean(body.ok), text: action === "test" && body.ok ? `Test: ${body.message}` : body.message });
      if (body.done) {
        const next = freshDraft(draft.from);
        store(next);
        setDraft(next);
        setFiles([]);
        setSaved("");
        setLaterOpen(false);
        setSendAt("");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (body.newKey) {
        change({ attempt: draft.attempt + 1 });
      }
    } catch {
      setNotice({ good: false, text: "No answer from the server. Your draft is kept. Check the Outbox before you send again." });
    } finally {
      working.current = false;
      setBusy("");
    }
  }

  function discard() {
    if (!draft || (!isEmpty(draft) && !window.confirm("Discard this draft? The text will be deleted."))) return;
    const next = freshDraft(draft.from);
    store(next);
    setDraft(next);
    setFiles([]);
    setSaved("");
    setNotice(null);
  }

  function addFiles(list: FileList | null) {
    const next = [...files, ...Array.from(list ?? [])];
    const problem = checkFiles(next);
    if (problem) setNotice({ good: false, text: problem });
    else {
      setFiles(next);
      setNotice(null);
    }
    if (picker.current) picker.current.value = "";
  }

  return (
    <div className="space-y-4">
      {notice ? (
        <p role={notice.good ? "status" : "alert"} className={`rounded-xl border p-4 text-center text-sm font-semibold ${notice.good ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>{notice.text}</p>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <form
          aria-label="New email"
          onSubmit={(e) => e.preventDefault()}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              (document.activeElement as HTMLElement | null)?.blur();
              setTimeout(() => document.getElementById("compose-send")?.click(), 0);
            }
          }}
          className="min-w-0 overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white"
        >
          <div className={row}>
            <label htmlFor="compose-from" className={rowLabel}>From</label>
            <select id="compose-from" value={sender.key} onChange={(e) => change({ from: e.target.value })} className="min-w-0 flex-1 bg-transparent py-1.5 text-sm font-semibold text-[var(--lit-navy,#0B2545)]">
              {senders.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
          <p className="break-words border-b border-[var(--lit-border-light,#DFE7EF)] bg-slate-50/60 px-4 py-1.5 text-xs text-[var(--lit-text-muted,#52677C)]">
            Shows as {sender.from}. Answers go to {sender.replyTo}.
          </p>
          <AddressField key={`to-${draft.id}`} label="To" value={draft.to} onChange={(to) => change({ to })} />
          <AddressField key={`cc-${draft.id}`} label="Cc" value={draft.cc} onChange={(cc) => change({ cc })} />
          <AddressField key={`bcc-${draft.id}`} label="Bcc" value={draft.bcc} onChange={(bcc) => change({ bcc })} />
          <div className={row}>
            <label htmlFor="compose-subject" className={rowLabel}>Subject</label>
            <input id="compose-subject" value={draft.subject} maxLength={COMPOSE_LIMITS.subject} onChange={(e) => change({ subject: e.target.value })} className="min-w-0 flex-1 bg-transparent py-1.5 text-sm font-semibold text-[var(--lit-navy,#0B2545)] focus:outline-none" />
          </div>

          <RichEditor key={draft.id} initial={draft.html} onChange={(next) => change({ html: next })} />

          <div className="space-y-3 border-t border-[var(--lit-border-light,#DFE7EF)] px-4 py-3">
            <label className="flex items-center gap-2 text-sm text-[var(--lit-navy,#0B2545)]">
              <input type="checkbox" checked={draft.signature} onChange={(e) => change({ signature: e.target.checked })} className="h-4 w-4" />
              Add Vikash&apos;s signature
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={adminButton("secondary", "sm")} onClick={() => picker.current?.click()}>
                <Paperclip aria-hidden className="h-4 w-4" />
                Attach PDF
              </button>
              <input ref={picker} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => addFiles(e.target.files)} />
              <span className="text-xs text-[var(--lit-text-muted,#52677C)]">PDF only. 2 MB each, 4 MB together. Files are not saved in the draft.</span>
            </div>
            {files.length ? (
              <ul className="flex flex-wrap gap-2">
                {files.map((file, i) => (
                  <li key={`${file.name}-${i}`} className="inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-slate-50 py-1 pl-3 pr-1 text-xs text-[var(--lit-navy,#0B2545)]">
                    <span className="min-w-0 truncate">{file.name}</span>
                    <span className="shrink-0 text-[var(--lit-text-muted,#52677C)]">{Math.max(1, Math.round(file.size / 1024))} KB</span>
                    <button type="button" aria-label={`Remove ${file.name}`} className="grid h-5 w-5 place-items-center rounded-full hover:bg-slate-200" onClick={() => setFiles(files.filter((_, n) => n !== i))}>
                      <X aria-hidden className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {laterOpen ? (
            <div className="space-y-2 border-t border-[var(--lit-border-light,#DFE7EF)] bg-slate-50 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="compose-at" className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">Date and time (India)</label>
                <input id="compose-at" type="datetime-local" value={sendAt} onChange={(e) => setSendAt(e.target.value)} className="h-9 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white px-2 text-sm" />
                <button type="button" disabled={Boolean(busy)} className={adminButton("primary", "sm")} onClick={() => send("later")}>{busy === "later" ? "Saving…" : "Schedule"}</button>
              </div>
              <p className="text-xs text-[var(--lit-text-muted,#52677C)]">{laterNote}</p>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--lit-border-light,#DFE7EF)] px-4 py-3">
            <button type="button" id="compose-send" disabled={Boolean(busy)} className={adminButton("primary")} onClick={() => send("send")}>
              <Send aria-hidden className="h-4 w-4" />
              {busy === "send" ? "Sending…" : "Send"}
            </button>
            <button type="button" disabled={Boolean(busy) || !ownEmail} title={ownEmail ? `Sends to ${ownEmail}` : undefined} className={adminButton("secondary")} onClick={() => send("test")}>
              {busy === "test" ? "Sending…" : "Test to me"}
            </button>
            <button type="button" disabled={Boolean(busy)} aria-expanded={laterOpen} className={adminButton("secondary")} onClick={() => setLaterOpen(!laterOpen)}>
              <Clock aria-hidden className="h-4 w-4" />
              Send later
            </button>
            <span aria-live="polite" className="ml-auto text-xs text-[var(--lit-text-muted,#52677C)]">{saved}</span>
            <button type="button" disabled={Boolean(busy)} className={adminButton("secondary")} onClick={discard}>
              <Trash2 aria-hidden className="h-4 w-4" />
              Discard
            </button>
          </div>
        </form>

        <AdminCard title="Preview" className="min-w-0">
          <div className="space-y-4">
            <div role="group" aria-label="Design" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {COMPOSE_DESIGNS.map((d) => (
                <button key={d.key} type="button" aria-pressed={draft.design === d.key} onClick={() => change({ design: d.key })} className={`flex h-full flex-col items-center justify-center rounded-xl border px-3 py-2 text-center ${draft.design === d.key ? "border-[#1565C0] bg-[#EFF6FF]" : "border-[var(--lit-border-light,#DFE7EF)] hover:border-[#1565C0]/50"}`}>
                  <span className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{d.label}</span>
                  <span className="text-xs text-[var(--lit-text-muted,#52677C)]">{d.hint}</span>
                </button>
              ))}
            </div>
            <div className="flex justify-center gap-2">
              {(["computer", "phone"] as const).map((d) => (
                <button key={d} type="button" aria-pressed={device === d} className={tabButtonClass(device === d)} onClick={() => setDevice(d)}>{d === "computer" ? "Computer" : "Phone"}</button>
              ))}
            </div>
            {previewProblem ? <p role="alert" className="text-center text-sm text-red-700">{previewProblem}</p> : null}
            {preview ? <EmailFrame html={preview} device={device} title="Preview of your email" /> : <p className="text-center text-sm text-[var(--lit-text-muted,#52677C)]">Making the preview…</p>}
          </div>
        </AdminCard>
      </div>
    </div>
  );
}

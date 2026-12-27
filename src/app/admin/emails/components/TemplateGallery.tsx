"use client";

import { useRef, useState } from "react";
import { AdminEmpty, tabButtonClass } from "@/app/admin/components/ui";
import { EmailFrame, useDevice } from "./EmailFrame";

export interface TemplateMetadata {
  key: string;
  name: string;
  category: string;
  description: string;
  subject: string;
  defaultSender: string;
  replyTo: string;
}

export interface TemplatePreview extends TemplateMetadata {
  html: string;
  plainText: string;
  links: string[];
  htmlBytes?: number;
}

const VIEWS = [["email", "Email"], ["text", "Plain text"], ["links", "Links"]] as const;
const card = "rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-4 sm:p-5";
const muted = "text-[var(--lit-text-muted,#52677C)]";

/** Every system email, one at a time, in a frame of the same width and exactly its own height. */
export function EmailPreviewGallery({ initialTemplates, initialPreview }: { initialTemplates: TemplateMetadata[]; initialPreview: TemplatePreview }) {
  const [preview, setPreview] = useState(initialPreview);
  const [selected, setSelected] = useState(initialPreview.key);
  const [device, setDevice] = useDevice();
  const [view, setView] = useState<(typeof VIEWS)[number][0]>("email");
  const [state, setState] = useState<"" | "loading" | "failed">("");
  const wanted = useRef(initialPreview.key);
  const categories = [...new Set(initialTemplates.map((t) => t.category))];

  async function choose(key: string) {
    setSelected(key);
    wanted.current = key;
    setState("loading");
    const body = await fetch(`/api/admin/emails/preview?key=${encodeURIComponent(key)}`).then((r) => r.json()).catch(() => null);
    // Only the last choice counts, also when an older answer arrives later.
    if (wanted.current !== key) return;
    if (body?.ok) {
      setPreview(body.preview);
      setState("");
    } else setState("failed");
  }

  return (
    <div className="space-y-4">
      <div className={`${card} space-y-4`}>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <label className="block min-w-0 lg:max-w-md lg:flex-1">
            <span className={`mb-1 block text-xs font-semibold ${muted}`}>Email ({initialTemplates.length})</span>
            <select value={selected} onChange={(e) => choose(e.target.value)} className="h-10 w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white px-3 text-sm font-semibold text-[var(--lit-navy,#0B2545)]">
              {categories.map((category) => (
                <optgroup key={category} label={category}>
                  {initialTemplates.filter((t) => t.category === category).map((t) => <option key={t.key} value={t.key}>{t.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-2">
            {(["computer", "phone"] as const).map((d) => (
              <button key={d} type="button" aria-pressed={device === d} className={tabButtonClass(device === d)} onClick={() => setDevice(d)}>{d === "computer" ? "Computer" : "Phone"}</button>
            ))}
            <span aria-hidden className="mx-1 hidden w-px self-stretch bg-[var(--lit-border-light,#DFE7EF)] sm:block" />
            {VIEWS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={view === key} className={tabButtonClass(view === key)} onClick={() => setView(key)}>{label}</button>
            ))}
          </div>
        </div>
        <dl className="grid grid-cols-1 gap-3 border-t border-[var(--lit-border-light,#DFE7EF)] pt-3 text-sm sm:grid-cols-3">
          {[["Subject", preview.subject], ["From", preview.defaultSender], ["Size", preview.htmlBytes ? `${(preview.htmlBytes / 1024).toFixed(1)} KB` : "Not known"]].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className={`text-xs ${muted}`}>{label}</dt>
              <dd className="break-words font-semibold text-[var(--lit-navy,#0B2545)]">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <p aria-live="polite" className={`text-center text-sm ${state === "failed" ? "text-red-700" : muted} ${state ? "" : "sr-only"}`}>
        {state === "loading" ? "Loading…" : state === "failed" ? "This email could not be shown. Choose it again." : ""}
      </p>

      {view === "email" ? (
        <EmailFrame key={preview.key} html={preview.html} device={device} title={preview.name} />
      ) : view === "text" ? (
        <pre className={`${card} mx-auto max-w-3xl whitespace-pre-wrap break-words text-xs text-[var(--lit-navy,#0B2545)]`}>{preview.plainText}</pre>
      ) : preview.links.length ? (
        <ul className={`${card} mx-auto max-w-3xl divide-y divide-[var(--lit-border-light,#DFE7EF)]`}>
          {preview.links.map((link) => (
            <li key={link} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
              <a href={link} target="_blank" rel="noreferrer" className="min-w-0 break-all text-[#1565C0] hover:underline">{link}</a>
              {link.startsWith("https://") || link.startsWith("tel:") ? null : <span className="font-semibold text-red-700">Not secure</span>}
            </li>
          ))}
        </ul>
      ) : (
        <AdminEmpty title="This email has no links" />
      )}
    </div>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { Download, FileText } from "lucide-react";
import { COMPANY_DOCUMENTS, DOCUMENT_FIELDS, type CompanyDocumentKind } from "@/lib/company-documents/types";

/** The documents about the company itself. What is typed in here goes into the PDF only and is never saved. */
export function CompanyDocuments({ founder }: { founder: boolean }) {
  const kinds = (Object.keys(COMPANY_DOCUMENTS) as CompanyDocumentKind[]).filter((kind) => founder || !COMPANY_DOCUMENTS[kind].founderOnly);
  return (
    <section aria-labelledby="company-documents" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 id="company-documents" className="text-lg font-bold text-slate-900">Company documents</h2>
      <p className="mt-1 text-sm text-slate-600">What you type in is printed in the PDF and not saved. An empty field becomes a line to fill in by hand.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        {kinds.map((kind) => <DocumentForm key={kind} kind={kind} />)}
      </div>
    </section>
  );
}

function DocumentForm({ kind }: { kind: CompanyDocumentKind }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const info = COMPANY_DOCUMENTS[kind];
  const input = "mt-1 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900";

  async function make(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(DOCUMENT_FIELDS[kind].map((f) => [f.name, f.type === "choices" ? form.getAll(f.name) : form.get(f.name) ?? ""]));
    try {
      const response = await fetch(`/api/admin/company-documents/${kind}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!response.ok) throw new Error(((await response.json().catch(() => null)) as { error?: string } | null)?.error);
      const url = URL.createObjectURL(await response.blob());
      const link = Object.assign(document.createElement("a"), { href: url, download: `${info.filename}.pdf` });
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (reason) {
      setError((reason instanceof Error && reason.message) || "The document could not be made. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={make} autoComplete="off" className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900"><FileText aria-hidden className="size-4 shrink-0" />{info.title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">{info.use}</p>
      <div className="mt-3 flex-1 space-y-3">
        {DOCUMENT_FIELDS[kind].map((field) =>
          field.options ? (
            <fieldset key={field.name}>
              <legend className="text-xs font-semibold text-slate-700">{field.label}</legend>
              {field.options.map((option) => (
                <label key={option} className="mt-1 flex min-h-8 items-center gap-2 text-sm text-slate-800">
                  <input type={field.type === "choices" ? "checkbox" : "radio"} name={field.name} value={option} className="size-4" />
                  {option}
                </label>
              ))}
            </fieldset>
          ) : (
            <label key={field.name} className="block text-xs font-semibold text-slate-700">
              {field.label}
              <input name={field.name} type={field.type === "date" ? "date" : field.type === "tel" ? "tel" : "text"} maxLength={300} className={input} />
              {field.hint ? <span className="mt-1 block font-normal text-slate-500">{field.hint}</span> : null}
            </label>
          ),
        )}
      </div>
      {error ? <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p> : null}
      <button type="submit" disabled={busy} className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-60">
        <Download aria-hidden className="size-4" />
        {busy ? "Making the PDF…" : "Download PDF"}
      </button>
    </form>
  );
}

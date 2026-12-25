"use client";

import { useState } from "react";
import { Check, Copy, Download, Eye, EyeOff, FileCode2, FileText, Loader2, Sparkles } from "lucide-react";
import { LogicMarkdown } from "./LogicMarkdown";
import { triggerSensory } from "@/lib/sensory/useSensory";

export type ArtifactFormat = "md" | "docx" | "pdf";

function toSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 64) || "logic-document"
  );
}

function estimateBytesLabel(content: string, format: ArtifactFormat): string {
  const raw = new Blob([content]).size;
  const est = format === "md" ? raw : format === "docx" ? Math.max(8192, raw * 2 + 6400) : Math.max(12_288, raw * 3 + 9500);
  if (est >= 1024 * 1024) return `${(est / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(est / 1024))} KB`;
}

export async function triggerServerDocumentDownload(opts: {
  format: ArtifactFormat;
  title?: string;
  content: string;
}): Promise<{ ok: boolean; indicNotice?: boolean; error?: string }> {
  const res = await fetch("/api/logic/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      format: opts.format,
      title: opts.title,
      filename: toSlug(opts.title || "logic-document"),
      content: opts.content,
    }),
  });
  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: false, error: errBody.error || "Download failed" };
  }
  const indicNotice = res.headers.get("X-Logic-Indic-Notice") === "prefer-docx-or-md";
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  // The server names the file: a title in another language gets an English file name.
  a.download = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? `${toSlug(opts.title || "logic-document")}.${opts.format}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
  return { ok: true, indicNotice };
}

const FORMAT_META: Record<ArtifactFormat, { badge: string; label: string; accent: string }> = {
  md: { badge: ".MD", label: "Markdown", accent: "from-sky-400 to-cyan-500" },
  docx: { badge: ".DOCX", label: "Word Document", accent: "from-blue-500 to-indigo-600" },
  pdf: { badge: ".PDF", label: "PDF Document", accent: "from-violet-500 to-pink-500" },
};

export function DocumentArtifactCard({
  title,
  format,
  content,
  status,
}: {
  title: string;
  format: ArtifactFormat;
  content: string;
  status: "creating" | "ready";
}) {
  const [selectedFormat, setSelectedFormat] = useState<ArtifactFormat>(format);
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [preview, setPreview] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [indicWarn, setIndicWarn] = useState(false);

  const meta = FORMAT_META[selectedFormat];
  const filename = `${toSlug(title)}.${selectedFormat}`;

  const handleDownload = async (fmt: ArtifactFormat = selectedFormat) => {
    setDownloading(true);
    setErr(null);
    try {
      const res = await triggerServerDocumentDownload({ format: fmt, title, content });
      if (!res.ok) {
        triggerSensory("error");
        setErr(res.error || "Could not create file. Try again.");
      } else {
        triggerSensory("download_ready");
        setDownloaded(true);
        if (res.indicNotice) setIndicWarn(true);
        setTimeout(() => setDownloaded(false), 2200);
      }
    } catch {
      triggerSensory("error");
      setErr("Network error while exporting file.");
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = () => {
    void navigator.clipboard.writeText(content).then(() => {
      triggerSensory("copy_success");
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  if (status === "creating") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="lit-liquid-inner my-3 overflow-hidden rounded-2xl p-4"
      >
        <div className="flex items-center gap-3.5">
          <div className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${meta.accent} text-white shadow-sm`}>
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 animate-pulse text-[var(--lit-blue,#1565C0)]" />
              <p className="truncate text-[14px] font-semibold text-[var(--lit-navy,#0B2545)]">Creating {meta.label}…</p>
            </div>
            <p className="truncate font-mono text-[12px] text-[var(--lit-text-muted,#52677C)]">{filename}</p>
          </div>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--lit-cloud,#F1F5F9)]">
          <div className="h-full w-2/3 animate-[lit-ws-shimmer_1.6s_linear_infinite] rounded-full bg-[linear-gradient(90deg,transparent,#7DD3FC,#C4B5FD,#F9A8D4,transparent)] bg-[length:200%_100%]" />
        </div>
      </div>
    );
  }

  return (
    <div className="lit-share-reveal lit-liquid-inner my-3 overflow-hidden rounded-2xl transition-all">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${meta.accent} text-white shadow-sm`}>
            {selectedFormat === "md" ? <FileCode2 className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate text-[14.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{title}</p>
              <span className="rounded-md bg-[var(--lit-cloud,#F1F5F9)] px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[var(--lit-blue,#1565C0)]">
                {meta.badge}
              </span>
            </div>
            <p className="truncate font-mono text-[11.5px] text-[var(--lit-text-muted,#52677C)]">
              {filename} · ~{estimateBytesLabel(content, selectedFormat)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="mr-1 inline-flex rounded-full bg-[var(--lit-cloud,#F1F5F9)] p-0.5 text-[11px] font-bold">
            {(["md", "docx", "pdf"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setSelectedFormat(fmt)}
                className={`rounded-full px-2 py-1 uppercase transition ${
                  selectedFormat === fmt
                    ? "bg-[var(--lit-pill-active-bg,#FFFFFF)] text-[var(--lit-pill-active-fg,#0B2545)] shadow-2xs"
                    : "text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)]"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPreview((v) => !v)}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 text-[12px] font-semibold text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)]"
          >
            {preview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            {preview ? "Hide" : "Preview"}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 text-[12px] font-semibold text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F7F9FC)]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownload(selectedFormat)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0EA5E9] px-3.5 text-[12px] font-semibold text-white shadow-xs transition hover:bg-[#0284C7] disabled:opacity-60"
          >
            {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : downloaded ? <Check className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
            {downloading ? "Building…" : downloaded ? "Downloaded" : `Download .${selectedFormat}`}
          </button>
        </div>
      </div>

      {indicWarn ? (
        <p className="border-t border-[var(--lit-border-light,#DFE7EF)] bg-amber-50 px-4 py-2 text-[12px] text-amber-900">
          A PDF cannot show every letter of this language correctly. Please download the <strong>Word</strong> or <strong>Markdown</strong> file instead.
        </p>
      ) : null}

      {err ? (
        <p role="alert" className="border-t border-[var(--lit-border-light,#DFE7EF)] bg-red-50 px-4 py-2 text-[12px] text-red-700">
          {err}
        </p>
      ) : null}

      {preview ? (
        <div className="max-h-96 overflow-y-auto border-t border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-4 text-[13.5px]">
          <LogicMarkdown content={content} nested />
        </div>
      ) : null}
    </div>
  );
}

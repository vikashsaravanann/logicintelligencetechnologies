"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Camera, Loader2, Trash2 } from "lucide-react";

const MAX_BYTES = 2 * 1024 * 1024;
const ACCEPT = "image/jpeg,image/png,image/webp";

interface AvatarUploaderProps {
  /** The custom photo, if the user uploaded one. */
  customUrl: string | null;
  /** The Google account picture, shown when there is no custom photo. */
  providerUrl: string | null;
  initial: string;
  name: string;
}

/**
 * Profile photo at the same 96/112px square as before, with a Change button
 * underneath. Files are checked here for a quick message and again on the server.
 */
export function AvatarUploader({ customUrl, providerUrl, initial, name }: AvatarUploaderProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(customUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const shown = url || providerUrl;

  async function upload(file: File) {
    setError(null);
    if (!ACCEPT.split(",").includes(file.type)) {
      setError("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("The photo must be smaller than 2 MB.");
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/profile/avatar", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { avatarUrl?: string; error?: string };
      if (!res.ok || !json.avatarUrl) {
        setError(json.error || "Upload failed. Please try again.");
        return;
      }
      setUrl(json.avatarUrl);
      router.refresh();
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/profile/avatar", { method: "DELETE" });
      if (!res.ok) {
        setError("Could not remove the photo. Please try again.");
        return;
      }
      setUrl(null);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2 shrink-0 mx-auto sm:mx-0">
      <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-[var(--lit-border-light,#DFE7EF)] bg-white relative shadow-xs">
        {shown ? (
          <Image
            src={shown}
            alt={name || "Profile photo"}
            width={112}
            height={112}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <span className="w-full h-full flex items-center justify-center text-3xl font-bold text-white bg-gradient-to-br from-[var(--lit-navy,#0B2545)] to-[var(--lit-blue,#1565C0)]">
            {initial}
          </span>
        )}
        {busy ? (
          <span className="absolute inset-0 flex items-center justify-center bg-white/70" aria-live="polite">
            <Loader2 className="w-6 h-6 animate-spin text-[var(--lit-blue,#1565C0)]" />
            <span className="sr-only">Saving photo</span>
          </span>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        aria-label="Upload a profile photo"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
        }}
      />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white px-2.5 text-[11px] font-semibold text-[var(--lit-navy,#0B2545)] hover:border-[var(--lit-blue,#1565C0)] disabled:opacity-50 transition-colors"
        >
          <Camera className="w-3.5 h-3.5" />
          {url ? "Change photo" : "Upload photo"}
        </button>
        {url ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void remove()}
            aria-label="Remove custom photo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white text-slate-500 hover:text-red-600 hover:border-red-300 disabled:opacity-50 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="max-w-[200px] text-center text-[11px] text-red-600">
          {error}
        </p>
      ) : (
        <p className="text-[10px] text-slate-500">JPG, PNG or WebP · max 2 MB</p>
      )}
    </div>
  );
}

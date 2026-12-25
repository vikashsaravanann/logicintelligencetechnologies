"use client";

import { errorText } from "@/lib/ui/error-text";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Check, Loader2, Sparkles, Trash2 } from "lucide-react";
import { reloadAccount } from "@/lib/auth/use-account";
import { Panel, Row, Toggle, buttonClass, ghostButtonClass } from "./settings-ui";
import {
  LogicUserAvatar,
  type AvatarAccentId,
  type AvatarConfig,
  type AvatarStyleId,
} from "@/components/shared/LogicUserAvatar";
import { broadcastLogicPrefs } from "@/features/logic-ai/logic-theme";

const STYLES: Array<{ id: AvatarStyleId; label: string; desc: string }> = [
  { id: "kinetic-orb", label: "Kinetic Orb", desc: "Breathing luminous conic mesh orb" },
  { id: "glass-monogram", label: "Liquid Glass Monogram", desc: "Translucent glass w/ crisp initials" },
  { id: "aurora-wave", label: "Aurora Wave", desc: "Smooth executive spectral gradient" },
  { id: "geometric-pulse", label: "Geometric Pulse", desc: "Fine orbital ring vector initials" },
  { id: "logo", label: "Logic Emblem", desc: "Animated Logic Super Intelligence ring" },
  { id: "photo", label: "Profile Photo", desc: "Your cropped JPG/PNG/WebP image" },
];

const ACCENTS: Array<{ id: AvatarAccentId; label: string; swatch: string }> = [
  { id: "cobalt", label: "LIT Cobalt", swatch: "from-[#0B2545] to-[#38BDF8]" },
  { id: "violet", label: "Super Violet", swatch: "from-[#4B2FD6] to-[#A855F7]" },
  { id: "teal", label: "Precision Teal", swatch: "from-[#0F766E] to-[#1FA9A2]" },
  { id: "aurora", label: "Liquid Aurora", swatch: "from-[#1565C0] to-[#1FA9A2]" },
];

export function AvatarStudioTab({
  initialConfig,
  photoUrl: initialPhotoUrl,
  name,
  email,
  tier = "account",
  planId = "free",
}: {
  initialConfig?: AvatarConfig | null;
  photoUrl: string | null;
  name: string;
  email?: string | null;
  tier?: string;
  planId?: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(initialPhotoUrl);
  const [config, setConfig] = useState<Required<AvatarConfig>>({
    style: initialConfig?.style ?? (initialPhotoUrl ? "photo" : "glass-monogram"),
    accent: initialConfig?.accent ?? "cobalt",
    animated: initialConfig?.animated !== false,
    activityHalo: initialConfig?.activityHalo !== false,
  });
  const [previewSpeaking, setPreviewSpeaking] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const saveConfig = async (patch: Partial<AvatarConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    setError(null);
    broadcastLogicPrefs({});
    const res = await fetch("/api/logic/prefs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        avatar: next,
        avatarStyle: next.style,
      }),
    });
    if (res.ok) {
      setStatus("Saved");
      router.refresh();
    } else {
      setError("Could not save avatar settings.");
    }
    setTimeout(() => setStatus(null), 1800);
  };

  function handleSelectFile(file: File) {
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Source image must be under 5 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    setCropSrc(url);
    setZoom(1.1);
    setPanX(0);
    setPanY(0);
  }

  async function uploadCroppedPhoto() {
    if (!cropSrc) return;
    setBusy(true);
    setError(null);
    try {
      const img = new window.Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not read image"));
        img.src = cropSrc;
      });
      const size = 512;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      const minSide = Math.min(img.naturalWidth, img.naturalHeight);
      const drawScale = (size / minSide) * zoom;
      const dw = img.naturalWidth * drawScale;
      const dh = img.naturalHeight * drawScale;
      const dx = (size - dw) / 2 + (panX / 100) * (size * 0.4);
      const dy = (size - dh) / 2 + (panY / 100) * (size * 0.4);
      ctx.drawImage(img, dx, dy, dw, dh);

      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Compression failed"))), "image/webp", 0.9),
      );

      const fd = new FormData();
      fd.append("file", new File([blob], "avatar.webp", { type: "image/webp" }));
      const res = await fetch("/api/profile/avatar", { method: "POST", body: fd });
      const json = (await res.json().catch(() => ({}))) as { avatarUrl?: string; error?: string };
      if (!res.ok || !json.avatarUrl) throw new Error(json.error || "Upload failed");

      setPhotoUrl(json.avatarUrl);
      reloadAccount();
      URL.revokeObjectURL(cropSrc);
      setCropSrc(null);
      await saveConfig({ style: "photo" });
      setStatus("Photo uploaded & synced");
    } catch (err) {
      setError(errorText(err, "Upload failed"));
    } finally {
      setBusy(false);
    }
  }

  async function removePhoto() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/profile/avatar", { method: "DELETE" });
      if (!res.ok) throw new Error("Could not remove photo");
      setPhotoUrl(null);
      reloadAccount();
      await saveConfig({ style: "glass-monogram" });
    } catch (err) {
      setError(errorText(err, "Remove failed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <Panel
        title="Animated Avatar Studio"
        description="Synced live across Sidebar, Chat messages, Account Menu, Mobile drawer, and Portals."
        footer={
          <div className="flex flex-wrap items-center justify-between gap-3">
            {error ? <span className="text-[12.5px] text-red-600">{error}</span> : <span className="text-[12px] text-[var(--lit-text-muted,#52677C)]">60fps GPU-composited · respects Reduce Motion</span>}
            {status ? <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-emerald-700"><Check className="h-3.5 w-3.5" /> {status}</span> : null}
          </div>
        }
      >
        {/* Interactive Live Preview & Controls */}
        <div className="flex flex-col items-center gap-6 px-5 py-6 sm:flex-row sm:px-6">
          <LogicUserAvatar
            photoUrl={photoUrl}
            name={name}
            email={email}
            config={config}
            size={88}
            tier={tier}
            planId={planId}
            active={previewSpeaking}
          />
          <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <button type="button" onClick={() => fileRef.current?.click()} className={buttonClass}>
                <Camera className="h-4 w-4" /> Upload &amp; Crop Photo
              </button>
              {photoUrl ? (
                <button type="button" disabled={busy} onClick={() => void removePhoto()} className={ghostButtonClass}>
                  <Trash2 className="h-4 w-4" /> Remove Photo
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setPreviewSpeaking((v) => !v)}
                className={ghostButtonClass}
              >
                <Sparkles className="h-4 w-4 text-[#6D4AFF]" />
                {previewSpeaking ? "Stop Pulse Preview" : "Preview Thinking / Voice Ring"}
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleSelectFile(f);
                e.target.value = "";
              }}
            />
          </div>
        </div>

        {/* Inline Circular Cropper */}
        {cropSrc ? (
          <div className="mx-5 mb-5 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] p-4 sm:mx-6">
            <p className="mb-3 text-[13px] font-semibold text-[var(--lit-navy,#0B2545)]">Adjust circular crop</p>
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-full ring-2 ring-[#1565C0]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={cropSrc}
                  alt="Crop preview"
                  className="h-full w-full object-cover"
                  style={{ transform: `scale(${zoom}) translate(${panX * 0.25}%, ${panY * 0.25}%)` }}
                />
              </div>
              <div className="w-full flex-1 space-y-2 text-xs">
                <label className="block">
                  <span className="text-[var(--lit-text-muted,#52677C)]">Zoom ({zoom.toFixed(2)}×)</span>
                  <input type="range" min={1} max={2.5} step={0.05} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[var(--lit-text-muted,#52677C)]">Horizontal</span>
                    <input type="range" min={-50} max={50} step={2} value={panX} onChange={(e) => setPanX(Number(e.target.value))} className="w-full" />
                  </label>
                  <label className="block">
                    <span className="text-[var(--lit-text-muted,#52677C)]">Vertical</span>
                    <input type="range" min={-50} max={50} step={2} value={panY} onChange={(e) => setPanY(Number(e.target.value))} className="w-full" />
                  </label>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => { URL.revokeObjectURL(cropSrc); setCropSrc(null); }} className={ghostButtonClass}>
                    Cancel
                  </button>
                  <button type="button" disabled={busy} onClick={() => void uploadCroppedPhoto()} className={buttonClass}>
                    {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save Cropped Photo
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Curated Preset Styles Grid */}
        <div className="grid grid-cols-1 gap-3 px-5 py-4 sm:grid-cols-2 sm:px-6">
          {STYLES.map((preset) => {
            const active = config.style === preset.id;
            const disabled = preset.id === "photo" && !photoUrl;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={disabled}
                onClick={() => void saveConfig({ style: preset.id })}
                className={`flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition disabled:opacity-50 ${
                  active
                    ? "border-[#1565C0] bg-[var(--lit-cloud,#F7F9FC)] ring-1 ring-[#1565C0]"
                    : "border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] hover:bg-[var(--lit-cloud,#F7F9FC)]"
                }`}
              >
                <LogicUserAvatar
                  photoUrl={photoUrl}
                  name={name}
                  email={email}
                  config={{ ...config, style: preset.id }}
                  size={44}
                  tier={tier}
                  planId={planId}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{preset.label}</p>
                  <p className="text-[12px] text-[var(--lit-text-muted,#52677C)]">{disabled ? "Upload a photo above first" : preset.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        <Row label="Liquid Glass accent" hint="Color palette behind Kinetic Orb and Monogram styles.">
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => void saveConfig({ accent: a.id })}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                  config.accent === a.id
                    ? "border-[#1565C0] bg-[var(--lit-cloud,#F7F9FC)] font-semibold text-[var(--lit-navy,#0B2545)]"
                    : "border-[var(--lit-border-light,#DFE7EF)] text-[var(--lit-text-muted,#52677C)]"
                }`}
              >
                <span className={`h-3 w-3 rounded-full bg-gradient-to-tr ${a.swatch}`} />
                {a.label}
              </button>
            ))}
          </div>
        </Row>

        <Row label="Subtle orbital / wave animation" hint="Turn off to keep all presets crisp and static.">
          <Toggle
            label="Subtle animation"
            checked={config.animated}
            onChange={(v) => void saveConfig({ animated: v })}
          />
        </Row>
        <Row label="Speaking & thinking pulse halo" hint="Highlights your avatar ring during Voice playback or active AI streaming.">
          <Toggle
            label="Speaking & thinking halo"
            checked={config.activityHalo}
            onChange={(v) => void saveConfig({ activityHalo: v })}
          />
        </Row>
      </Panel>
    </div>
  );
}

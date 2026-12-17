"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import { BookOpen, Briefcase, Code2, FolderOpen, Layers, Loader2, Sparkles, X } from "lucide-react";
import { SPRING_FLUID } from "@/lib/sensory/motionTokens";
import { triggerSensory } from "@/lib/sensory/useSensory";

export type ProjectIconId = "folder" | "code" | "briefcase" | "book" | "sparkles" | "layers";
export type ProjectColorId = "sky" | "indigo" | "emerald" | "amber" | "rose" | "slate";

export const PROJECT_ICONS: Array<{ id: ProjectIconId; label: string; Icon: typeof FolderOpen }> = [
  { id: "folder", label: "Folder", Icon: FolderOpen },
  { id: "code", label: "Code", Icon: Code2 },
  { id: "briefcase", label: "Business", Icon: Briefcase },
  { id: "book", label: "Study", Icon: BookOpen },
  { id: "sparkles", label: "Research", Icon: Sparkles },
  { id: "layers", label: "Design", Icon: Layers },
];

export const PROJECT_COLORS: Array<{ id: ProjectColorId; label: string; chip: string }> = [
  { id: "sky", label: "Sky", chip: "bg-sky-500/15 text-sky-700 ring-sky-500/25 dark:bg-sky-400/20 dark:text-sky-300" },
  { id: "indigo", label: "Indigo", chip: "bg-indigo-500/15 text-indigo-700 ring-indigo-500/25 dark:bg-indigo-400/20 dark:text-indigo-300" },
  { id: "emerald", label: "Emerald", chip: "bg-emerald-500/15 text-emerald-700 ring-emerald-500/25 dark:bg-emerald-400/20 dark:text-emerald-300" },
  { id: "amber", label: "Amber", chip: "bg-amber-500/15 text-amber-700 ring-amber-500/25 dark:bg-amber-400/20 dark:text-amber-300" },
  { id: "rose", label: "Rose", chip: "bg-rose-500/15 text-rose-700 ring-rose-500/25 dark:bg-rose-400/20 dark:text-rose-300" },
  { id: "slate", label: "Slate", chip: "bg-slate-500/15 text-slate-700 ring-slate-500/25 dark:bg-zinc-400/20 dark:text-zinc-200" },
];

export function projectIconComponent(icon?: string) {
  return PROJECT_ICONS.find((i) => i.id === icon)?.Icon ?? FolderOpen;
}

export function ProjectBadgeIcon({ icon, className }: { icon?: string; className?: string }) {
  switch (icon) {
    case "code":
      return <Code2 className={className} />;
    case "briefcase":
      return <Briefcase className={className} />;
    case "book":
      return <BookOpen className={className} />;
    case "sparkles":
      return <Sparkles className={className} />;
    case "layers":
      return <Layers className={className} />;
    default:
      return <FolderOpen className={className} />;
  }
}

export function projectColorChip(color?: string) {
  return PROJECT_COLORS.find((c) => c.id === color)?.chip ?? PROJECT_COLORS[0].chip;
}

export type CreatedProjectPayload = {
  id: string;
  name: string;
  description: string;
  instructions: string;
  icon: string;
  color: string;
  memory_enabled: boolean;
  updated_at: string;
  chats?: number;
  fileCount?: number;
  recentChats?: Array<{ id: string; title: string; updated_at: string }>;
};

export function ProjectCreateModal({
  open,
  theme = "light",
  onClose,
  onCreated,
}: {
  open: boolean;
  theme?: "light" | "dark";
  onClose: () => void;
  onCreated: (project: CreatedProjectPayload) => void;
}) {
  const reduce = useReducedMotion();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [icon, setIcon] = useState<ProjectIconId>("folder");
  const [color, setColor] = useState<ProjectColorId>("sky");
  const [showInstructions, setShowInstructions] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open || typeof document === "undefined") return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/logic/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          instructions: instructions.trim(),
          icon,
          color,
          memory_enabled: true,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        project?: CreatedProjectPayload;
        error?: string;
      };
      if (!res.ok || !json.project) {
        triggerSensory("error");
        setError(json.error ?? "Could not create the project. Please try again.");
        return;
      }
      triggerSensory("copy_success");
      setName("");
      setDescription("");
      setInstructions("");
      setShowInstructions(false);
      onCreated(json.project);
    } catch {
      triggerSensory("error");
      setError("Network error while creating project. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  return createPortal(
    <div
      data-logic-theme={theme}
      role="dialog"
      aria-modal="true"
      aria-label="Create New Project"
      className={`fixed inset-0 z-[150] flex items-start justify-center overflow-y-auto bg-[#0A0A0C]/45 p-3 backdrop-blur-md sm:items-center sm:p-6 ${
        theme === "dark" ? "dark" : ""
      }`}
    >
      <motion.div
        initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={SPRING_FLUID}
        className="lit-liquid-surface relative my-auto w-full max-w-[540px] rounded-[28px] p-5 text-[#0A0A0C] shadow-2xl sm:p-6 dark:text-white"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className={`grid h-9 w-9 place-items-center rounded-2xl ring-1 ${projectColorChip(color)}`}>
              <ProjectBadgeIcon icon={icon} className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-[17px] font-bold tracking-tight">New project</h2>
              <p className="text-[11.5px] text-[var(--lit-text-muted,#52677C)]">
                Shared instructions, knowledge files, and cross-chat memory
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerSensory("drawer_close");
              onClose();
            }}
            aria-label="Close create project dialog"
            className="lit-liquid-circle grid h-10 w-10 shrink-0 place-items-center rounded-full"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="modal-project-name" className="mb-1.5 block text-xs font-semibold">
              Project name
            </label>
            <input
              id="modal-project-name"
              autoFocus
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Product Launch Q1, Next.js SaaS, Exam Prep"
              className="lit-field w-full rounded-2xl px-3.5 py-2.5 text-[15px] outline-none sm:text-sm"
            />
          </div>

          <div>
            <label htmlFor="modal-project-desc" className="mb-1.5 block text-xs font-semibold">
              Description <span className="font-normal text-[var(--lit-text-muted,#52677C)]">(optional)</span>
            </label>
            <input
              id="modal-project-desc"
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short goal, audience, or scope for this workspace..."
              className="lit-field w-full rounded-2xl px-3.5 py-2.5 text-[15px] outline-none sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-semibold">Folder icon</span>
              <div className="flex flex-wrap gap-1.5">
                {PROJECT_ICONS.map((item) => {
                  const Icon = item.Icon;
                  const active = icon === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        triggerSensory("row_select");
                        setIcon(item.id);
                      }}
                      title={item.label}
                      aria-pressed={active}
                      className={`grid h-9 w-9 place-items-center rounded-xl transition ${
                        active
                          ? "bg-[#0A0A0C] text-white dark:bg-white dark:text-[#0A0A0C]"
                          : "lit-liquid-inner text-[var(--lit-text-muted,#52677C)] hover:text-[#0A0A0C] dark:hover:text-white"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold">Tint accent</span>
              <div className="flex flex-wrap gap-1.5">
                {PROJECT_COLORS.map((c) => {
                  const active = color === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        triggerSensory("row_select");
                        setColor(c.id);
                      }}
                      aria-label={c.label}
                      aria-pressed={active}
                      className={`h-9 rounded-xl px-2.5 text-[11px] font-semibold ring-1 transition ${
                        active ? `${c.chip} ring-2` : "lit-liquid-inner text-[var(--lit-text-muted,#52677C)] ring-transparent"
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowInstructions((v) => !v)}
              className="text-xs font-semibold text-[#1565C0] hover:underline dark:text-sky-300"
            >
              {showInstructions ? "Hide initial instructions" : "+ Add initial project instructions (optional)"}
            </button>
            {showInstructions ? (
              <textarea
                rows={3}
                maxLength={2000}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Custom system rules, coding stack, tone, or constraints applied to every chat in this project..."
                className="lit-field mt-2 w-full resize-y rounded-2xl px-3.5 py-2.5 text-[14px] outline-none"
              />
            ) : null}
          </div>

          {error ? (
            <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-300">
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => onClose()}
              className="lit-liquid-inner min-h-[42px] rounded-full px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || busy}
              className="lit-send-contrast inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-xs font-bold disabled:opacity-45"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              <span>Create project</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>,
    document.body,
  );
}

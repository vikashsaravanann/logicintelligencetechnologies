"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LogicLoader from "@/components/shared/logic-loader";
import { triggerSensory } from "@/lib/sensory/useSensory";
import {
  ArrowLeft,
  Brain,
  ChevronDown,
  ChevronUp,
  FileText,
  FolderOpen,
  FolderMinus,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import {
  ProjectBadgeIcon,
  ProjectCreateModal,
  projectColorChip,
  type CreatedProjectPayload,
} from "./ProjectCreateModal";

export type Project = {
  id: string;
  name: string;
  description: string;
  instructions: string;
  icon?: string;
  color?: string;
  memory_enabled?: boolean;
  updated_at: string;
  chats?: number;
  fileCount?: number;
  recentChats?: Array<{ id: string; title: string; updated_at: string }>;
};

type ChatRow = {
  id: string;
  title: string;
  project_summary?: string | null;
  project_memory_facts?: string[] | null;
  updated_at: string;
};

type ProjectFileRow = {
  id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  summary: string;
  created_at: string;
};

const ago = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? `${d}d ago` : new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const fmtBytes = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/** All projects directory with instant modal creation and search. */
export function ProjectsList({
  theme = "light",
  onOpen,
  onProjectsChanged,
}: {
  theme?: "light" | "dark";
  onOpen: (id: string) => void;
  onProjectsChanged?: () => void;
}) {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState("");

  const fetchAll = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch("/api/logic/projects", { cache: "no-store" });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setProjects([]);
        setLoadError(j.error ?? "Could not load projects right now.");
        return;
      }
      const json = (await res.json()) as { projects?: Project[] };
      setProjects(json.projects ?? []);
    } catch {
      setProjects([]);
      setLoadError("Network error while loading projects.");
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const filtered = useMemo(() => {
    if (!projects) return [];
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    );
  }, [projects, query]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 2xl:max-w-[1100px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">Projects</h1>
          <p className="mt-1 text-[13.5px] text-[var(--lit-text-muted)]">
            Organize chats with shared instructions, knowledge files, and automatic cross-chat project memory.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            triggerSensory("menu_toggle");
            setModalOpen(true);
          }}
          className="lit-send-contrast inline-flex min-h-[42px] items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-xs font-bold shadow-sm transition hover:-translate-y-0.5"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>New project</span>
        </button>
      </div>

      {projects && projects.length > 0 ? (
        <div className="relative mt-5">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--lit-text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
            className="lit-field w-full rounded-full py-2.5 pl-10 pr-4 text-[14px] outline-none"
          />
        </div>
      ) : null}

      {loadError ? (
        <div role="alert" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <span>{loadError}</span>
          <button type="button" onClick={() => void fetchAll()} className="font-semibold underline">
            Retry
          </button>
        </div>
      ) : null}

      <div className="mt-6">
        {projects === null ? (
          <LogicLoader compact label="Loading projects" />
        ) : filtered.length === 0 ? (
          <div className="lit-liquid-inner rounded-[26px] border border-dashed border-[var(--lit-border-light)] px-6 py-14 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[var(--lit-fade-sky,rgba(125,211,252,0.22))] text-[#1565C0] dark:text-sky-300">
              <FolderOpen className="h-6 w-6" />
            </span>
            <p className="mt-3 text-[15px] font-semibold text-[var(--lit-ink)]">
              {query.trim() ? "No matching projects" : "No projects yet"}
            </p>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-[var(--lit-text-muted)]">
              {query.trim()
                ? "Try a different search keyword."
                : "Create your first Project workspace to keep custom rules, PDFs, docs, and sibling chat memory synchronized automatically."}
            </p>
            {!query.trim() ? (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="lit-send-contrast mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-full px-5 text-xs font-bold"
              >
                <Plus className="h-4 w-4" /> Create first project
              </button>
            ) : null}
          </div>
        ) : (
          <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    triggerSensory("row_select");
                    onOpen(p.id);
                  }}
                  className="lit-liquid-surface flex h-full w-full flex-col rounded-[24px] p-5 text-left transition duration-200 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ring-1 ${projectColorChip(p.color)}`}>
                      <ProjectBadgeIcon icon={p.icon} className="h-4.5 w-4.5" />
                    </span>
                      <span className="rounded-full bg-black/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-[var(--lit-text-muted)] dark:bg-white/10">
                        {p.memory_enabled !== false ? "Memory ON" : "Isolated"}
                      </span>
                    </div>
                    <span className="mt-3.5 truncate text-[16px] font-bold text-[var(--lit-navy)]">{p.name}</span>
                    <span className="mt-1 line-clamp-2 min-h-[2.6em] text-[13px] leading-snug text-[var(--lit-text-muted)]">
                      {p.description || "Shared instructions, knowledge files, and cross-chat context"}
                    </span>
                    <span className="mt-4 flex flex-wrap items-center gap-2 text-[11.5px] font-medium text-[var(--lit-text-muted)]">
                      <span>{p.chats ?? 0} chat{p.chats === 1 ? "" : "s"}</span>
                      <span>·</span>
                      <span>{p.fileCount ?? 0} file{p.fileCount === 1 ? "" : "s"}</span>
                      <span>·</span>
                      <span>updated {ago(p.updated_at)}</span>
                    </span>
                  </button>
                </li>
            ))}
          </ul>
        )}
      </div>

      <ProjectCreateModal
        open={modalOpen}
        theme={theme}
        onClose={() => setModalOpen(false)}
        onCreated={(proj: CreatedProjectPayload) => {
          setModalOpen(false);
          onProjectsChanged?.();
          onOpen(proj.id);
        }}
      />
    </div>
  );
}

/**
 * Full Liquid Glass Project Workspace Page (Claude + ChatGPT Projects Parity):
 * - Header with breadcrumb, icon, inline rename, live stats, and delete confirmation
 * - Centered Hero In-Project Composer
 * - Primary Column: Searchable Project Chats Feed with memory snippets & detach action
 * - Knowledge & Context Rail: Instructions Editor, Project Files Drag & Drop, Cross-Chat Memory Toggle + Facts
 */
export function ProjectDetail({
  id,
  composer,
  onBack,
  onOpenChat,
  onDeleted,
  onLoaded,
  onProjectsChanged,
}: {
  id: string;
  composer: React.ReactNode;
  onBack: () => void;
  onOpenChat: (id: string) => void;
  onDeleted: () => void;
  onLoaded: (p: Project | null) => void;
  onProjectsChanged?: () => void;
}) {
  const [project, setProject] = useState<Project | null>(null);
  const [chats, setChats] = useState<ChatRow[]>([]);
  const [files, setFiles] = useState<ProjectFileRow[]>([]);
  const [memoryHighlights, setMemoryHighlights] = useState<string[]>([]);
  const [missing, setMissing] = useState(false);
  const [loadErr, setLoadErr] = useState<string | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [instructions, setInstructions] = useState("");
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [chatFilter, setChatFilter] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoadErr(null);
    setMissing(false);
    try {
      const res = await fetch(`/api/logic/projects/${id}`, { cache: "no-store" });
      if (res.status === 404) {
        setMissing(true);
        onLoaded(null);
        return;
      }
      if (!res.ok) {
        setLoadErr("Could not load this project right now.");
        onLoaded(null);
        return;
      }
      const json = (await res.json()) as {
        project: Project;
        conversations: ChatRow[];
        files?: ProjectFileRow[];
        memoryHighlights?: string[];
      };
      setProject(json.project);
      setInstructions(json.project.instructions);
      setChats(json.conversations ?? []);
      setFiles(json.files ?? []);
      setMemoryHighlights(json.memoryHighlights ?? []);
      onLoaded(json.project);
    } catch {
      setLoadErr("Network error while loading this project.");
      onLoaded(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const patch = async (body: Partial<Project>) => {
    try {
      const res = await fetch(`/api/logic/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const json = (await res.json()) as { project: Project };
        setProject(json.project);
        onLoaded(json.project);
        onProjectsChanged?.();
      }
      return res.ok;
    } catch {
      return false;
    }
  };

  async function uploadKnowledgeFiles(selected: FileList | File[]) {
    const arr = Array.from(selected);
    if (!arr.length || uploadingFile) return;
    setUploadingFile(true);
    setFileError(null);
    try {
      for (const file of arr) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch(`/api/logic/projects/${id}/files`, {
          method: "POST",
          body: form,
        });
        const json = (await res.json().catch(() => ({}))) as { file?: ProjectFileRow; error?: string };
        if (!res.ok || !json.file) {
          triggerSensory("error");
          setFileError(json.error ?? `Could not add ${file.name}.`);
          break;
        }
        triggerSensory("copy_success");
        setFiles((prev) => [json.file!, ...prev]);
        onProjectsChanged?.();
      }
    } catch {
      triggerSensory("error");
      setFileError("Upload failed. Please check your connection and try again.");
    } finally {
      setUploadingFile(false);
    }
  }

  async function deleteKnowledgeFile(fileId: string) {
    triggerSensory("row_select");
    const prev = files;
    setFiles((cur) => cur.filter((f) => f.id !== fileId));
    try {
      const res = await fetch(`/api/logic/projects/${id}/files?fileId=${encodeURIComponent(fileId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setFiles(prev);
        setFileError("Could not delete file.");
      } else {
        onProjectsChanged?.();
      }
    } catch {
      setFiles(prev);
      setFileError("Network error while deleting file.");
    }
  }

  async function detachChatFromProject(chatId: string) {
    triggerSensory("row_select");
    const prev = chats;
    setChats((cur) => cur.filter((c) => c.id !== chatId));
    try {
      const res = await fetch(`/api/logic/conversations/${chatId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project_id: null }),
      });
      if (res.ok) onProjectsChanged?.();
      else setChats(prev);
    } catch {
      setChats(prev);
    }
  }

  const visibleChats = useMemo(() => {
    const q = chatFilter.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.project_summary ?? "").toLowerCase().includes(q),
    );
  }, [chats, chatFilter]);

  if (missing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-[14px] text-[var(--lit-ink)]">This project could not be found.</p>
        <button type="button" onClick={onBack} className="lit-liquid-inner mt-4 rounded-full px-5 py-2.5 text-xs font-semibold">
          Back to projects
        </button>
      </div>
    );
  }

  if (loadErr) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-[14px] text-red-600 dark:text-red-300">{loadErr}</p>
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" onClick={() => void load()} className="lit-send-contrast rounded-full px-5 py-2 text-xs font-bold">
            Retry
          </button>
          <button type="button" onClick={onBack} className="lit-liquid-inner rounded-full px-5 py-2 text-xs font-semibold">
            All projects
          </button>
        </div>
      </div>
    );
  }

  if (!project) return <LogicLoader compact label="Loading project" />;

  const memoryOn = project.memory_enabled !== false;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6 2xl:max-w-[1220px]">
      {/* Breadcrumb + Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="lit-liquid-inner inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--lit-text-muted)] transition hover:text-[var(--lit-navy)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All projects</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[var(--lit-fade-sky,rgba(125,211,252,0.2))] px-3 py-1 text-[11px] font-semibold text-[var(--lit-navy)]">
            {chats.length} chat{chats.length === 1 ? "" : "s"} · {files.length} file{files.length === 1 ? "" : "s"} ·{" "}
            {memoryOn ? "Shared Memory ON" : "Memory Paused"}
          </span>
        </div>
      </div>

      {/* Project Identity Header */}
      <div className="mt-4 flex items-start gap-3">
        <span className={`mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-2xl ring-1 ${projectColorChip(project.color)}`}>
          <ProjectBadgeIcon icon={project.icon} className="h-5 w-5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            {editingName ? (
              <input
                autoFocus
                defaultValue={project.name}
                maxLength={80}
                aria-label="Project name"
                onBlur={(e) => {
                  setEditingName(false);
                  const nextName = e.target.value.trim();
                  if (nextName && nextName !== project.name) void patch({ name: nextName });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  if (e.key === "Escape") setEditingName(false);
                }}
                className="lit-field w-full rounded-2xl px-3.5 py-1.5 text-[20px] font-bold outline-none"
              />
            ) : (
              <h1
                onClick={() => setEditingName(true)}
                className="min-w-0 flex-1 cursor-pointer break-words text-[24px] font-bold tracking-tight text-[var(--lit-navy,#0B2545)] sm:text-[28px]"
                title="Click to rename project"
              >
                {project.name}
              </h1>
            )}
            {!editingName ? (
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="lit-liquid-circle mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--lit-text-muted)]"
                aria-label="Rename project"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          {project.description ? (
            <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--lit-text-muted)]">{project.description}</p>
          ) : null}
        </div>
      </div>

      {/* Centered Hero In-Project Composer */}
      <div className="mt-5">
        <div className="mb-1.5 flex items-center gap-1.5 px-1 text-[11.5px] font-semibold text-[var(--lit-text-muted)]">
          <Sparkles className="h-3.5 w-3.5 text-[#1565C0] dark:text-sky-300" />
          <span>New chat inside {project.name} — uses Project Instructions, Knowledge Files & Cross-Chat Memory</span>
        </div>
        {composer}
      </div>

      {/* Main Claude/ChatGPT Split Layout: Left Chats Feed + Right Knowledge/Instructions/Memory Rail */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Module B — Project Chats Feed */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[var(--lit-text-muted)]">
              Chats in this project ({chats.length})
            </h2>
            {chats.length > 3 ? (
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lit-text-muted)]" />
                <input
                  type="search"
                  value={chatFilter}
                  onChange={(e) => setChatFilter(e.target.value)}
                  placeholder="Filter chats..."
                  className="lit-field w-full rounded-full py-1.5 pl-8 pr-3 text-xs outline-none"
                />
              </div>
            ) : null}
          </div>

          {visibleChats.length === 0 ? (
            <div className="lit-liquid-inner rounded-[24px] border border-dashed border-[var(--lit-border-light)] px-5 py-10 text-center">
              <MessageSquare className="mx-auto h-7 w-7 text-[var(--lit-text-muted)]" />
              <p className="mt-2.5 text-[14px] font-semibold text-[var(--lit-ink)]">
                {chatFilter.trim() ? "No chats match your filter" : "Start a conversation above"}
              </p>
              <p className="mt-1 text-[12.5px] text-[var(--lit-text-muted)]">
                Every chat started in this project automatically shares knowledge files and cross-chat context.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {visibleChats.map((c) => (
                <li
                  key={c.id}
                  className="lit-liquid-surface group flex items-start justify-between gap-3 rounded-[22px] p-3.5 transition hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      triggerSensory("row_select");
                      onOpenChat(c.id);
                    }}
                    className="flex min-w-0 flex-1 items-start gap-3 text-left"
                  >
                    <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#1565C0] dark:text-sky-300" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[14px] font-semibold text-[var(--lit-ink)]">{c.title}</span>
                        <span className="shrink-0 text-[11.5px] text-[var(--lit-text-muted)]">{ago(c.updated_at)}</span>
                      </div>
                      {c.project_summary ? (
                        <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-[var(--lit-text-muted)]">
                          {c.project_summary}
                        </p>
                      ) : null}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void detachChatFromProject(c.id)}
                    title="Remove chat from project (keeps chat in Recents)"
                    aria-label={`Remove ${c.title} from project`}
                    className="lit-liquid-circle grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--lit-text-muted)] opacity-90 hover:text-amber-600 lg:opacity-0 lg:group-hover:opacity-100"
                  >
                    <FolderMinus className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Module A — Knowledge & Context Rail */}
        <aside className="space-y-4 lg:col-span-5">
          {/* 1. Project Instructions */}
          <section className="lit-liquid-surface rounded-[24px] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-bold text-[var(--lit-navy)]">Project instructions</h2>
                <p className="text-[12px] text-[var(--lit-text-muted)]">Applied automatically to every chat here.</p>
              </div>
              <button
                type="button"
                onClick={() => setInstructionsOpen((v) => !v)}
                className="lit-liquid-circle grid h-8 w-8 place-items-center rounded-full text-[var(--lit-text-muted)]"
                aria-label={instructionsOpen ? "Collapse instructions" : "Edit instructions"}
              >
                {instructionsOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
            </div>

            {instructionsOpen || !project.instructions ? (
              <div className="mt-3">
                <textarea
                  value={instructions}
                  maxLength={2000}
                  rows={4}
                  onChange={(e) => {
                    setInstructions(e.target.value);
                    setSaved("idle");
                  }}
                  placeholder="Define tone, tech stack, output rules, currency (INR), language, or constraints..."
                  className="lit-field w-full resize-y rounded-2xl px-3.5 py-2.5 text-[13.5px] outline-none"
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    {saved === "saved" ? "Saved cleanly" : ""}
                  </span>
                  <button
                    type="button"
                    disabled={instructions.trim() === project.instructions.trim() || saved === "saving"}
                    onClick={async () => {
                      setSaved("saving");
                      const ok = await patch({ instructions: instructions.trim() });
                      if (ok) triggerSensory("copy_success");
                      setSaved(ok ? "saved" : "idle");
                    }}
                    className="lit-send-contrast inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 text-xs font-bold disabled:opacity-40"
                  >
                    {saved === "saving" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                    Save
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setInstructionsOpen(true)}
                className="lit-liquid-inner mt-2.5 w-full rounded-2xl p-3 text-left text-[12.5px] leading-relaxed text-[var(--lit-ink)] hover:opacity-90"
              >
                <p className="line-clamp-3">{project.instructions}</p>
                <span className="mt-1 inline-block text-[11px] font-semibold text-[#1565C0] dark:text-sky-300">
                  Edit instructions
                </span>
              </button>
            )}
          </section>

          {/* 2. Project Knowledge Files */}
          <section className="lit-liquid-surface rounded-[24px] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-bold text-[var(--lit-navy)]">Knowledge files ({files.length})</h2>
                <p className="text-[12px] text-[var(--lit-text-muted)]">PDF, DOCX, TXT, MD, CSV, JSON, Code & Images</p>
              </div>
              <button
                type="button"
                disabled={uploadingFile}
                onClick={() => fileInputRef.current?.click()}
                className="lit-liquid-inner inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[var(--lit-navy)] disabled:opacity-50"
              >
                {uploadingFile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <span>Add files</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.txt,.md,.csv,.json,.ts,.tsx,.js,.jsx,.py,.html,.css,.sql,.png,.jpg,.jpeg,.webp"
                onChange={(e) => {
                  if (e.target.files) void uploadKnowledgeFiles(e.target.files);
                  e.target.value = "";
                }}
                className="hidden"
              />
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files?.length) void uploadKnowledgeFiles(e.dataTransfer.files);
              }}
              className={`mt-3 rounded-2xl border border-dashed p-3 text-center text-xs transition ${
                dragOver
                  ? "border-[#1565C0] bg-sky-500/10 text-[var(--lit-navy)]"
                  : "border-[var(--lit-border-light)] text-[var(--lit-text-muted)]"
              }`}
            >
              {uploadingFile ? "Extracting and indexing knowledge file…" : "Drag & drop files here, or click Add files (max 10 MB)"}
            </div>

            {fileError ? (
              <p role="alert" className="mt-2 rounded-xl bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
                {fileError}
              </p>
            ) : null}

            {files.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {files.map((f) => (
                  <li key={f.id} className="lit-liquid-inner flex items-start justify-between gap-2.5 rounded-2xl p-2.5">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#1565C0] dark:text-sky-300" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-[var(--lit-ink)]">{f.file_name}</p>
                      <p className="text-[11px] text-[var(--lit-text-muted)]">{fmtBytes(f.size_bytes)}</p>
                      {f.summary ? (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--lit-text-muted)]">{f.summary}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteKnowledgeFile(f.id)}
                      aria-label={`Remove ${f.file_name}`}
                      className="lit-liquid-circle grid h-7 w-7 shrink-0 place-items-center rounded-full text-[var(--lit-text-muted)] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {/* 3. Cross-Chat Project Memory */}
          <section className="lit-liquid-surface rounded-[24px] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 shrink-0 text-[#1565C0] dark:text-sky-300" />
                <div>
                  <h2 className="text-[14px] font-bold text-[var(--lit-navy)]">Cross-Chat Memory</h2>
                  <p className="text-[11.5px] text-[var(--lit-text-muted)]">
                    {memoryOn
                      ? `Remembering context across ${chats.length} project chat${chats.length === 1 ? "" : "s"}`
                      : "Isolated: sibling chats do not share memory"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={memoryOn}
                onClick={() => {
                  triggerSensory("toggle_flip");
                  void patch({ memory_enabled: !memoryOn });
                }}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  memoryOn ? "bg-[#0A0A0C] dark:bg-sky-400" : "bg-slate-300 dark:bg-zinc-700"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform dark:bg-[#0A0A0C] ${
                    memoryOn ? "left-[22px]" : "left-0.5"
                  }`}
                />
              </button>
            </div>

            {memoryOn && memoryHighlights.length > 0 ? (
              <ul className="mt-3 space-y-1.5 border-t border-black/10 pt-3 dark:border-white/10">
                {memoryHighlights.slice(0, 5).map((fact, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-[11.5px] text-[var(--lit-ink)]">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1565C0] dark:bg-sky-400" />
                    <span className="line-clamp-2">{fact}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {/* Delete Project */}
          <div className="pt-1">
            {confirmDelete ? (
              <div className="lit-liquid-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5">
                <p className="text-xs text-[var(--lit-ink)]">Delete project? Chats move safely to Recents.</p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={async () => {
                      setDeleting(true);
                      try {
                        const res = await fetch(`/api/logic/projects/${id}`, { method: "DELETE" });
                        if (res.ok) {
                          triggerSensory("copy_success");
                          onProjectsChanged?.();
                          onDeleted();
                        }
                      } finally {
                        setDeleting(false);
                      }
                    }}
                    className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {deleting ? "Deleting…" : "Confirm delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="lit-liquid-inner rounded-full px-3.5 py-1.5 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-1 text-xs font-medium text-red-600 hover:underline dark:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete project
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import LogicLoader from "@/components/shared/logic-loader";
import { ArrowLeft, FolderOpen, Loader2, MessageSquare, Pencil, Plus, Trash2 } from "lucide-react";

export type Project = { id: string; name: string; description: string; instructions: string; updated_at: string; chats?: number };
type ChatRow = { id: string; title: string; updated_at: string };

const input =
  "w-full rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3.5 py-2.5 text-[14px] text-[var(--lit-ink)] placeholder:text-[var(--lit-text-muted)] focus:border-[var(--lit-blue,#1565C0)] focus:outline-none focus:ring-2 focus:ring-[var(--lit-blue,#1565C0)]/15";
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--lit-btn-solid-bg,#0B2545)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] hover:opacity-90 disabled:opacity-40";
const ghost = "inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-4 py-2.5 text-[13.5px] font-semibold text-[var(--lit-navy)] hover:bg-[var(--lit-cloud)]";

const ago = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

/** All projects, with a form to create one. */
export function ProjectsList({ onOpen }: { onOpen: (id: string) => void }) {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/logic/projects", { cache: "no-store" });
      setProjects(res.ok ? ((await res.json()) as { projects: Project[] }).projects : []);
    })();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/logic/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description }) });
    const json = (await res.json().catch(() => ({}))) as { project?: Project; error?: string };
    setBusy(false);
    if (!res.ok || !json.project) return setError(json.error ?? "Could not create the project.");
    onOpen(json.project.id);
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 2xl:max-w-[52rem]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-[var(--lit-navy,#0B2545)]">Projects</h1>
          <p className="mt-1 text-[13.5px] text-[var(--lit-text-muted)]">Keep related chats together, with instructions Logic Super Intelligence follows in every chat of the project.</p>
        </div>
        {!creating ? (
          <button type="button" onClick={() => setCreating(true)} className={primary}>
            <Plus className="h-4 w-4" /> New project
          </button>
        ) : null}
      </div>

      {creating ? (
        <form onSubmit={create} className="mt-5 space-y-3 rounded-2xl border border-[var(--lit-border-light)] bg-[var(--lit-cloud,#F7F9FC)] p-4">
          <div>
            <label htmlFor="project-name" className="mb-1.5 block text-[13px] font-medium text-[var(--lit-ink)]">What are you working on?</label>
            <input id="project-name" autoFocus maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Hotel website for Ooty" className={input} />
          </div>
          <div>
            <label htmlFor="project-desc" className="mb-1.5 block text-[13px] font-medium text-[var(--lit-ink)]">What are you trying to achieve? <span className="font-normal text-[var(--lit-text-muted)]">(optional)</span></label>
            <textarea id="project-desc" maxLength={300} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the project, goals, audience…" className={`${input} resize-none`} />
          </div>
          {error ? <p role="alert" className="text-[13px] text-red-600">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreating(false)} className={ghost}>Cancel</button>
            <button type="submit" disabled={!name.trim() || busy} className={primary}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Create project</button>
          </div>
        </form>
      ) : null}

      <div className="mt-6">
        {projects === null ? (
          <LogicLoader compact label="Loading projects" />
        ) : projects.length === 0 && !creating ? (
          <div className="rounded-2xl border border-dashed border-[var(--lit-border-light)] px-6 py-12 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-[var(--lit-text-muted)]" />
            <p className="mt-3 text-[14px] font-medium text-[var(--lit-ink)]">No projects yet</p>
            <p className="mt-1 text-[13px] text-[var(--lit-text-muted)]">Create one to group chats about the same website, app or idea.</p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {projects.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => onOpen(p.id)} className="flex h-full w-full flex-col rounded-2xl border border-[var(--lit-border-light)] bg-white p-4 text-left transition-colors hover:border-[var(--lit-blue)]/40 hover:bg-[var(--lit-cloud,#F7F9FC)]">
                  <span className="truncate text-[15px] font-semibold text-[var(--lit-navy)]">{p.name}</span>
                  <span className="mt-1 line-clamp-2 min-h-[2.5em] text-[13px] leading-snug text-[var(--lit-text-muted)]">{p.description || "No description"}</span>
                  <span className="mt-3 text-[12px] text-[var(--lit-text-muted)]">{p.chats ?? 0} chat{p.chats === 1 ? "" : "s"} · updated {ago(p.updated_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** One project: name, description, instructions, its chats and a composer that starts a chat inside it. */
export function ProjectDetail({
  id,
  composer,
  onBack,
  onOpenChat,
  onDeleted,
  onLoaded,
}: {
  id: string;
  composer: React.ReactNode;
  onBack: () => void;
  onOpenChat: (id: string) => void;
  onDeleted: () => void;
  onLoaded: (p: Project | null) => void;
}) {
  const [project, setProject] = useState<Project | null>(null);
  const [chats, setChats] = useState<ChatRow[]>([]);
  const [missing, setMissing] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [instructions, setInstructions] = useState("");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/logic/projects/${id}`, { cache: "no-store" });
    if (!res.ok) {
      setMissing(true);
      onLoaded(null);
      return;
    }
    const json = (await res.json()) as { project: Project; conversations: ChatRow[] };
    setProject(json.project);
    setInstructions(json.project.instructions);
    setChats(json.conversations);
    onLoaded(json.project);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const patch = async (body: Partial<Project>) => {
    const res = await fetch(`/api/logic/projects/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) {
      const json = (await res.json()) as { project: Project };
      setProject(json.project);
      onLoaded(json.project);
    }
    return res.ok;
  };

  if (missing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center">
        <p className="text-[14px] text-[var(--lit-ink)]">This project could not be found.</p>
        <button type="button" onClick={onBack} className={`${ghost} mt-4`}>Back to projects</button>
      </div>
    );
  }
  if (!project) return <LogicLoader compact label="Loading project" />;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-5 2xl:max-w-[52rem]">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[13px] font-medium text-[var(--lit-text-muted)] hover:text-[var(--lit-navy)]">
        <ArrowLeft className="h-4 w-4" /> All projects
      </button>
      <div className="mt-2 flex items-start gap-2">
        {editingName ? (
          <input
            autoFocus
            defaultValue={project.name}
            maxLength={80}
            aria-label="Project name"
            onBlur={(e) => { setEditingName(false); if (e.target.value.trim() && e.target.value.trim() !== project.name) void patch({ name: e.target.value.trim() }); }}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setEditingName(false); }}
            className={`${input} text-[20px] font-semibold`}
          />
        ) : (
          <h1 className="min-w-0 flex-1 break-words text-[24px] font-semibold tracking-tight text-[var(--lit-navy,#0B2545)]">{project.name}</h1>
        )}
        {!editingName ? (
          <button type="button" onClick={() => setEditingName(true)} className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[var(--lit-text-muted)] hover:bg-[var(--lit-cloud)]" aria-label="Rename project">
            <Pencil className="h-4 w-4" />
          </button>
        ) : null}
      </div>
      {project.description ? <p className="mt-1 text-[14px] leading-relaxed text-[var(--lit-text-muted)]">{project.description}</p> : null}

      <div className="mt-5">{composer}</div>

      <section className="mt-6 rounded-2xl border border-[var(--lit-border-light)] bg-[var(--lit-cloud,#F7F9FC)] p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[var(--lit-navy)]">Project instructions</h2>
          {saved === "saved" ? <span className="text-[12px] text-emerald-700">Saved</span> : null}
        </div>
        <p className="mt-0.5 text-[12.5px] text-[var(--lit-text-muted)]">Logic Super Intelligence follows these in every chat in this project.</p>
        <textarea
          value={instructions}
          maxLength={2000}
          rows={3}
          onChange={(e) => { setInstructions(e.target.value); setSaved("idle"); }}
          placeholder="e.g. My business is a 20-room hotel in Ooty. Keep answers short and give prices in INR."
          className={`${input} mt-2 resize-y`}
        />
        <div className="mt-2 flex justify-end">
          <button
            type="button"
            disabled={instructions.trim() === project.instructions.trim() || saved === "saving"}
            onClick={async () => { setSaved("saving"); setSaved((await patch({ instructions: instructions.trim() })) ? "saved" : "idle"); }}
            className={`${primary} !py-2`}
          >
            {saved === "saving" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save instructions
          </button>
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-wider text-[var(--lit-text-muted)]">Chats in this project ({chats.length})</h2>
        {chats.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[var(--lit-border-light)] px-4 py-6 text-center text-[13px] text-[var(--lit-text-muted)]">Start a chat above. It will be saved here.</p>
        ) : (
          <ul className="divide-y divide-[var(--lit-border-light)] rounded-2xl border border-[var(--lit-border-light)] bg-white">
            {chats.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => onOpenChat(c.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-[var(--lit-cloud,#F7F9FC)]">
                  <MessageSquare className="h-4 w-4 shrink-0 text-[var(--lit-text-muted)]" />
                  <span className="min-w-0 flex-1 truncate text-[14px] text-[var(--lit-ink)]">{c.title}</span>
                  <span className="shrink-0 text-[12px] text-[var(--lit-text-muted)]">{ago(c.updated_at)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 border-t border-[var(--lit-border-light)] pt-4">
        {confirmDelete ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[13px] text-[var(--lit-ink)]">Delete this project? Its chats are kept and move to Recents.</p>
            <button type="button" onClick={async () => { await fetch(`/api/logic/projects/${id}`, { method: "DELETE" }); onDeleted(); }} className="rounded-lg bg-red-600 px-3 py-1.5 text-[13px] font-semibold text-white hover:bg-red-700">Delete</button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg border border-[var(--lit-border-light)] px-3 py-1.5 text-[13px] font-semibold">Cancel</button>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-red-600 hover:underline">
            <Trash2 className="h-4 w-4" /> Delete project
          </button>
        )}
      </div>
    </div>
  );
}

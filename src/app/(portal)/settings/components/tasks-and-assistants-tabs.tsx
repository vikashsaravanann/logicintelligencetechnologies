"use client";

import { sendChange } from "@/lib/ui/send-change";
import { toast } from "sonner";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bot, Check, Edit3, Loader2, Pause, Play, Plus, Rocket, Trash2 } from "lucide-react";
import { Panel, Row, Toggle, buttonClass, ghostButtonClass, inputClass } from "./settings-ui";
import { LockedBanner, type LogicPrefs } from "./logic-tabs";
import { useOptionalSettingsStore } from "./settings-store";

export type UserTaskRow = {
  id: string;
  title: string;
  prompt: string;
  model_id: "swift" | "core" | "prism" | "forge" | "apex";
  schedule: "manual" | "daily" | "weekly";
  allow_network: boolean;
  status: "active" | "paused";
  last_run_at: string | null;
};

export function TasksManagerTab({ pro, prefs: initial }: { pro: boolean; prefs: LogicPrefs }) {
  const store = useOptionalSettingsStore();
  const [tasks, setTasks] = useState<UserTaskRow[] | null>(() => store?.data.tasks ?? null);
  const [enabled, setEnabled] = useState(pro && initial.task?.enabled !== false);
  const [network, setNetwork] = useState(pro && !!initial.task?.network);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<{
    title: string;
    prompt: string;
    model_id: "swift" | "core" | "prism" | "forge" | "apex";
    schedule: "manual" | "daily" | "weekly";
    allow_network: boolean;
  }>({ title: "", prompt: "", model_id: "swift", schedule: "manual", allow_network: false });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/logic/tasks", { cache: "no-store" });
    const next = res.ok ? ((await res.json()) as { tasks: UserTaskRow[] }).tasks : [];
    setTasks(next);
    store?.patchLocal((cur) => ({ ...cur, tasks: next }));
  }, [store]);

  useEffect(() => {
    if (tasks === null) void load();
  }, [load, tasks]);

  const saveGlobal = async (patch: { enabled?: boolean; network?: boolean }) => {
    const res = await fetch("/api/logic/prefs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ task: patch }),
    });
    if (res.ok) {
      setMsg("Saved");
      setTimeout(() => setMsg(null), 1600);
    }
  };

  const submitForm = async () => {
    if (!form.title.trim() || !form.prompt.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/logic/tasks", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
      });
      if (res.ok) {
        setEditingId(null);
        setForm({ title: "", prompt: "", model_id: "swift", schedule: "manual", allow_network: false });
        setMsg(editingId ? "Task updated" : "Task created");
        void load();
      } else {
        const answer = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(answer?.error ?? "The task could not be saved. Please try again.");
      }
    } catch {
      toast.error("There is no connection. The task was not saved.");
    } finally {
      setBusy(false);
      setTimeout(() => setMsg(null), 1800);
    }
  };

  const togglePause = async (t: UserTaskRow) => {
    const next = t.status === "active" ? "paused" : "active";
    if (await sendChange("/api/logic/tasks", "PATCH", { id: t.id, status: next })) setTasks((cur) => (cur ?? []).map((x) => (x.id === t.id ? { ...x, status: next } : x)));
  };

  const deleteTask = async (id: string) => {
    if (await sendChange(`/api/logic/tasks?id=${encodeURIComponent(id)}`, "DELETE")) setTasks((cur) => (cur ?? []).filter((x) => x.id !== id));
  };

  return (
    <div className="space-y-6">
      <LockedBanner pro={pro} />

      <Panel
        title="Task automation settings"
        description="Tasks run saved multi-step prompts or recurring briefings in Logic Super Intelligence (distinct from Custom Assistants, which set reusable system personas)."
        footer={msg ? <p className="flex items-center gap-1.5 text-[12.5px] text-emerald-700"><Check className="h-4 w-4" /> {msg}</p> : undefined}
      >
        <Row label="Enable Task mode" hint="Break multi-step objectives into visible steps inside chat.">
          <Toggle
            label="Enable Task mode"
            checked={enabled}
            disabled={!pro}
            onChange={(v) => {
              setEnabled(v);
              void saveGlobal({ enabled: v });
            }}
          />
        </Row>
        <Row label="Allow Live Web Lookup inside Tasks" hint="Lets recurring and multi-step tasks query verified live sources.">
          <Toggle
            label="Allow web lookup in tasks"
            checked={network}
            disabled={!pro}
            onChange={(v) => {
              setNetwork(v);
              void saveGlobal({ network: v });
            }}
          />
        </Row>
      </Panel>

      <Panel
        title={editingId ? "Edit task" : "Create saved or scheduled task"}
        description="Save repeatable prompts you can launch with 1 click inside /logic or schedule daily/weekly."
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value.slice(0, 80) })}
            placeholder="Task title, e.g. Weekly AI Industry Brief"
            className={inputClass}
          />
          <textarea
            rows={4}
            value={form.prompt}
            onChange={(e) => setForm({ ...form, prompt: e.target.value.slice(0, 4000) })}
            placeholder="Exact steps or prompt to execute when running this task…"
            className={inputClass}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={form.model_id}
              onChange={(e) => setForm({ ...form, model_id: e.target.value as "swift" | "core" | "prism" | "forge" | "apex" })}
              className={inputClass}
              aria-label="Default task model"
            >
              <option value="swift">Logic Swift 1.0</option>
              <option value="core">Logic Core 1.0</option>
              <option value="prism">Logic Prism 1.0</option>
              <option value="forge">Logic Forge 1.0</option>
              <option value="apex">Logic Apex 1.0</option>
            </select>
            <select
              value={form.schedule}
              onChange={(e) => setForm({ ...form, schedule: e.target.value as "manual" | "daily" | "weekly" })}
              className={inputClass}
              aria-label="Task schedule"
            >
              <option value="manual">Manual (On Demand)</option>
              <option value="daily">Daily Brief Reminder</option>
              <option value="weekly">Weekly Summary</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs text-[var(--lit-text-muted,#52677C)]">
            <input
              type="checkbox"
              checked={form.allow_network}
              onChange={(e) => setForm({ ...form, allow_network: e.target.checked })}
            />
            Allow live web research when this task runs
          </label>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" disabled={busy || !form.title.trim() || !form.prompt.trim()} onClick={() => void submitForm()} className={buttonClass}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {editingId ? "Update task" : "Save task"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm({ title: "", prompt: "", model_id: "swift", schedule: "manual", allow_network: false });
                }}
                className={ghostButtonClass}
              >
                Cancel
              </button>
            ) : null}
          </div>
        </div>
      </Panel>

      <Panel title="Your saved tasks">
        {tasks === null ? (
          <div className="px-6 py-5"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : tasks.length === 0 ? (
          <p className="px-6 py-5 text-[13.5px] text-[var(--lit-text-muted,#52677C)]">No tasks saved yet.</p>
        ) : (
          tasks.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Rocket className="h-4 w-4 shrink-0 text-[#1565C0]" />
                  <p className="truncate text-[14.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{t.title}</p>
                  <span className="rounded-full bg-[var(--lit-cloud,#F1F4F8)] px-2 py-0.5 text-[10.5px] font-semibold uppercase text-[var(--lit-text-muted,#52677C)]">
                    {t.schedule} · {t.status}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[12.5px] text-[var(--lit-text-muted,#52677C)]">{t.prompt}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  href={`/logic/new?taskPrompt=${encodeURIComponent(t.prompt)}&model=${t.model_id}`}
                  onClick={() => {
                    void fetch("/api/logic/tasks", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ id: t.id, mark_run: true }),
                    });
                  }}
                  className={buttonClass}
                >
                  <Play className="h-3.5 w-3.5" /> Run now
                </Link>
                <button
                  type="button"
                  onClick={() => void togglePause(t)}
                  className={ghostButtonClass}
                  title={t.status === "active" ? "Pause task" : "Resume task"}
                >
                  {t.status === "active" ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(t.id);
                    setForm({
                      title: t.title,
                      prompt: t.prompt,
                      model_id: t.model_id,
                      schedule: t.schedule,
                      allow_network: t.allow_network,
                    });
                  }}
                  className={ghostButtonClass}
                  aria-label={`Edit ${t.title}`}
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void deleteTask(t.id)}
                  className="grid h-9 w-9 place-items-center rounded-xl text-red-600 hover:bg-red-50"
                  aria-label={`Delete ${t.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </Panel>
    </div>
  );
}

type AssistantRow = {
  id: string;
  name: string;
  description: string | null;
  instructions: string;
  starter: string | null;
  default_model?: "swift" | "core" | "prism" | "forge" | "apex";
};

export function CustomAssistantsStudioTab({ limit }: { limit: number }) {
  const store = useOptionalSettingsStore();
  const [list, setList] = useState<AssistantRow[] | null>(() => store?.data.assistants ?? null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<{
    name: string;
    description: string;
    instructions: string;
    starter: string;
    default_model: "swift" | "core" | "prism" | "forge" | "apex";
  }>({ name: "", description: "", instructions: "", starter: "", default_model: "swift" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/logic/assistants", { cache: "no-store" });
    const next = res.ok ? ((await res.json()) as { assistants: AssistantRow[] }).assistants : [];
    setList(next);
    store?.patchLocal((cur) => ({ ...cur, assistants: next }));
  }, [store]);

  useEffect(() => {
    if (list === null) void load();
  }, [load, list]);

  const submit = async () => {
    setBusy(true);
    setErr(null);
    const res = await fetch(editingId ? `/api/logic/assistants/${editingId}` : "/api/logic/assistants", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    if (!res.ok) {
      setErr(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not save");
      return;
    }
    setEditingId(null);
    setForm({ name: "", description: "", instructions: "", starter: "", default_model: "swift" });
    void load();
  };

  return (
    <div className="space-y-6">
      <Panel
        title={editingId ? "Edit custom assistant" : "Create custom assistant"}
        description={`Custom Assistants give Logic SI a persistent specialist persona, instructions, and default model. Your plan includes ${limit >= 100 ? "unlimited" : limit} assistant${limit === 1 ? "" : "s"}.`}
      >
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value.slice(0, 60) })}
              placeholder="Name, e.g. Proposal Writer"
              className={inputClass}
              aria-label="Assistant name"
            />
            <select
              value={form.default_model}
              onChange={(e) => setForm({ ...form, default_model: e.target.value as "swift" | "core" | "prism" | "forge" | "apex" })}
              className={inputClass}
              aria-label="Default model"
            >
              <option value="swift">Default: Logic Swift 1.0</option>
              <option value="core">Default: Logic Core 1.0</option>
              <option value="prism">Default: Logic Prism 1.0</option>
              <option value="forge">Default: Logic Forge 1.0</option>
              <option value="apex">Default: Logic Apex 1.0</option>
            </select>
          </div>
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value.slice(0, 300) })}
            placeholder="Short 1-line description (optional)"
            className={inputClass}
            aria-label="Description"
          />
          <textarea
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value.slice(0, 4000) })}
            rows={5}
            placeholder="System instructions: role, tone, formatting rules, domain context…"
            className={inputClass}
            aria-label="Instructions"
          />
          <input
            value={form.starter}
            onChange={(e) => setForm({ ...form, starter: e.target.value.slice(0, 300) })}
            placeholder="Starter prompt (optional)"
            className={inputClass}
            aria-label="Starter prompt"
          />
          {err ? (
            <p className="text-[13px] text-red-600">
              {err} {err.includes("Upgrade") ? <Link href="/logic/plans" className="underline">See plans</Link> : null}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || !form.name.trim() || !form.instructions.trim()} onClick={() => void submit()} className={buttonClass}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {editingId ? "Update assistant" : "Save assistant"}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm({ name: "", description: "", instructions: "", starter: "", default_model: "swift" });
                }}
                className={ghostButtonClass}
              >
                Cancel
              </button>
            ) : null}
          </div>
        </div>
      </Panel>

      <Panel title="Your custom assistants">
        {list === null ? (
          <div className="px-6 py-5"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : list.length === 0 ? (
          <p className="px-6 py-5 text-[13.5px] text-[var(--lit-text-muted,#52677C)]">No custom assistants yet.</p>
        ) : (
          list.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-700"><Bot className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-semibold text-[var(--lit-navy,#0B2545)]">{a.name}</p>
                <p className="line-clamp-2 text-[13px] text-[var(--lit-text-muted,#52677C)]">{a.description || a.instructions}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <Link href={`/logic/new?assistantId=${a.id}`} className={buttonClass}>
                  <Play className="h-3.5 w-3.5" /> Launch
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(a.id);
                    setForm({
                      name: a.name,
                      description: a.description ?? "",
                      instructions: a.instructions,
                      starter: a.starter ?? "",
                      default_model: a.default_model ?? "swift",
                    });
                  }}
                  className={ghostButtonClass}
                  aria-label={`Edit ${a.name}`}
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (await sendChange(`/api/logic/assistants/${a.id}`, "DELETE")) setList((x) => (x ?? []).filter((y) => y.id !== a.id));
                  }}
                  className="grid h-9 w-9 place-items-center rounded-xl text-red-600 hover:bg-red-50"
                  aria-label={`Delete ${a.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </Panel>
    </div>
  );
}

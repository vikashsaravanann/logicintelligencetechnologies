"use client";

import { sendChange } from "@/lib/ui/send-change";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { isDesktopReplayViewport, replayWelcomeForViewport } from "./desktop-replay-helper";
import {
  Bot,
  Check,
  ChevronRight,
  ClipboardCopy,
  Clock3,
  Edit3,
  Globe,
  Hand,
  Loader2,
  Lock,
  Mic,
  NotebookPen,
  Plus,
  Power,
  Puzzle,
  ScanEye,
  Search,
  Trash2,
  UserRoundCog,
  AudioLines,
} from "lucide-react";
import { Panel, Row, Segmented, Toggle, buttonClass, ghostButtonClass, inputClass } from "./settings-ui";
import { loadVoices, rankVoices, speak, speechSupported } from "@/features/logic-ai/speech";
import { broadcastLogicPrefs, type ContextWindowMode, type LogicThemeMode } from "@/features/logic-ai/logic-theme";
import { useOptionalSettingsStore } from "./settings-store";
import type { AvatarConfig } from "@/components/shared/LogicUserAvatar";
import { openOsPermissionSettings, hasTauriRuntime } from "@/features/logic-ai/desktop/useDesktopShell";

export type LogicPrefs = {
  theme?: LogicThemeMode;
  contextWindow?: ContextWindowMode;
  memoryEnabled?: boolean;
  voice?: {
    voiceName?: string;
    rate?: number;
    autoRead?: boolean;
    inputDeviceId?: string;
    preferredLang?: "en" | "ta" | "tanglish";
    interrupt?: boolean;
    guidedVision?: boolean;
  };
  browser?: {
    mode?: "auto" | "chrome" | "remote";
    permissions?: "ask" | "allow";
    webSearchDefault?: boolean;
    autoExpandSources?: boolean;
    citationStyle?: "inline" | "compact";
  };
  task?: { enabled?: boolean; network?: boolean };
  avatarStyle?: string;
  avatar?: AvatarConfig;
  desktop?: {
    keepInTray?: boolean;
    globalShortcut?: string;
    soundEffects?: "subtle" | "crisp" | "off";
    hapticFeedback?: boolean;
    streamHaptic?: boolean;
  };
  improveModel?: boolean;
  improveAskedAt?: string;
};

/* ───────────────────────────── shared bits ───────────────────────────── */

async function patchPrefs(patch: Record<string, unknown>): Promise<string | null> {
  const res = await fetch("/api/logic/prefs", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) }).catch(() => null);
  if (!res) return "There is no connection. Nothing was changed.";
  if (res.ok) return null;
  return ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not save";
}

function usePrefs(initial: LogicPrefs) {
  const [prefs, setPrefs] = useState<LogicPrefs>(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const update = useCallback(async (patch: LogicPrefs) => {
    let before: LogicPrefs | null = null;
    setPrefs((p) => {
      before ??= p;
      const next: LogicPrefs = { ...p };
      for (const [k, v] of Object.entries(patch)) (next as Record<string, unknown>)[k] = v && typeof v === "object" ? { ...((p as Record<string, object>)[k] ?? {}), ...v } : v;
      return next;
    });
    const err = await patchPrefs(patch as Record<string, unknown>);
    if (err && before) setPrefs(before);
    setMsg(err ?? "Saved");
    setTimeout(() => setMsg(null), err ? 6000 : 1800);
  }, []);
  return { prefs, update, msg };
}

/** Shown on Pro/Max screens for other plans: everything stays visible but disabled. */
export function LockedBanner({ pro }: { pro: boolean }) {
  if (pro) return null;
  return (
    <div className="mb-4 flex flex-col items-start gap-3 rounded-[22px] border border-violet-200 bg-gradient-to-r from-violet-50 to-sky-50 p-4 sm:flex-row sm:items-center">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-violet-600 shadow-sm"><Lock className="h-5 w-5" /></span>
      <p className="min-w-0 flex-1 text-[14px] text-[var(--lit-ink,#121826)]">
        <strong className="font-semibold">Upgrade to Pro or Max to unlock.</strong> You can look around; changes are switched on with a Pro or Max plan.
      </p>
      <Link href="/logic/plans" className="shrink-0 rounded-full bg-violet-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-violet-700">See plans</Link>
    </div>
  );
}

function Card({ icon, title, children, action }: { icon: React.ReactNode; title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-[26px] bg-[var(--lit-cloud,#F1F4F8)] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <span className="text-[var(--lit-ink,#121826)]">{icon}</span>
        {action}
      </div>
      <h3 className="mt-4 text-[18px] font-medium text-[var(--lit-ink,#121826)]">{title}</h3>
      <div className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{children}</div>
    </div>
  );
}

const Saved = ({ msg }: { msg: string | null }) =>
  msg ? <p role="status" className={`text-[12.5px] ${msg === "Saved" ? "text-emerald-700" : "text-red-600"}`}>{msg}</p> : null;

/* ───────────────────────── Personal Intelligence ───────────────────────── */

type Memory = { id: string; content: string; source: string; memory_type?: "semantic" | "episodic" | "procedural"; created_at: string };

const MEMORY_BADGE: Record<string, string> = {
  procedural: "bg-violet-50 text-violet-700 border-violet-200",
  episodic: "bg-sky-50 text-sky-700 border-sky-200",
  semantic: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export function PersonalIntelligenceTab({ pro, prefs: initial, children }: { pro: boolean; prefs: LogicPrefs; children: React.ReactNode }) {
  const store = useOptionalSettingsStore();
  const { prefs, update, msg } = usePrefs(initial);
  const [memories, setMemories] = useState<Memory[] | null>(() => (store ? (store.data.memories as Memory[]) : null));
  const [manage, setManage] = useState(false);
  const [searchQ, setSearchQ] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "semantic" | "episodic" | "procedural">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editVal, setEditVal] = useState("");
  const load = useCallback(async () => {
    const res = await fetch("/api/logic/memories", { cache: "no-store" });
    const next = res.ok ? ((await res.json()) as { memories: Memory[] }).memories : [];
    setMemories(next);
  }, []);
  useEffect(() => {
    if (manage && memories === null) void load();
  }, [manage, memories, load]);

  const filteredMemories = (memories ?? []).filter((m) => {
    if (typeFilter !== "all" && (m.memory_type ?? "semantic") !== typeFilter) return false;
    if (searchQ.trim() && !m.content.toLowerCase().includes(searchQ.trim().toLowerCase())) return false;
    return true;
  });

  const saveMemoryEdit = async (id: string) => {
    if (!editVal.trim()) return;
    const content = editVal.trim();
    if (!(await sendChange(`/api/logic/memories/${id}`, "PATCH", { content }))) return;
    setMemories((x) => (x ?? []).map((y) => (y.id === id ? { ...y, content } : y)));
    setEditingId(null);
  };

  return (
    <div className="space-y-4">
      <p className="text-[15px] text-[var(--lit-text-muted,#52677C)]">Get more helpful responses and recommendations based on info about you and your work.</p>
      <LockedBanner pro={pro} />
      <h3 className="pt-1 text-[16px] font-semibold text-[var(--lit-ink,#121826)]">Your data and preferences</h3>
      <Card icon={<Clock3 className="h-8 w-8" />} title="Memory" action={<Toggle label="Memory" checked={pro && prefs.memoryEnabled !== false} disabled={!pro} onChange={(v) => void update({ memoryEnabled: v })} />}>
        Logic Super Intelligence remembers what you tell it and what you import, so you don&apos;t have to repeat yourself.
        <button type="button" onClick={() => setManage((v) => !v)} className="mt-3 block font-medium text-[var(--lit-ink,#121826)] underline decoration-dotted underline-offset-4">
          {manage ? "Hide memories" : "Manage, search & edit"}
        </button>
        {manage ? (
          <div className="mt-3 space-y-2.5">
            {memories === null ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : memories.length === 0 ? (
              <p className="text-[13.5px]">Nothing saved yet. Add memories in Settings › Import memory.</p>
            ) : (
              <>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <label className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--lit-text-muted)]" />
                    <input value={searchQ} onChange={(e) => setSearchQ(e.target.value)} placeholder="Search saved memories…" className={`${inputClass} py-1.5 pl-8 text-[13px]`} />
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {(["all", "semantic", "episodic", "procedural"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTypeFilter(t)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition ${typeFilter === t ? "bg-[#0B2545] text-white" : "bg-white text-[var(--lit-text-muted)]"}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                {filteredMemories.map((m) => (
                  <div key={m.id} className="flex items-start gap-2 rounded-2xl bg-[var(--lit-white,#FFFFFF)] p-3 text-[13.5px] text-[var(--lit-ink,#121826)]">
                    <div className="min-w-0 flex-1">
                      <span className={`mb-1 inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-semibold capitalize ${MEMORY_BADGE[m.memory_type ?? "semantic"] ?? MEMORY_BADGE.semantic}`}>
                        {m.memory_type ?? "semantic"}
                      </span>
                      {editingId === m.id ? (
                        <div className="mt-1 space-y-2">
                          <textarea rows={2} value={editVal} onChange={(e) => setEditVal(e.target.value)} className={inputClass} />
                          <div className="flex gap-2">
                            <button type="button" onClick={() => void saveMemoryEdit(m.id)} className={buttonClass}>Save</button>
                            <button type="button" onClick={() => setEditingId(null)} className={ghostButtonClass}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap break-words">{m.content}</p>
                      )}
                    </div>
                    <button type="button" onClick={() => { setEditingId(m.id); setEditVal(m.content); }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--lit-text-muted)] hover:bg-[var(--lit-cloud)]" aria-label="Edit memory">
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={async () => { if (await sendChange(`/api/logic/memories/${m.id}`, "DELETE")) setMemories((x) => (x ?? []).filter((y) => y.id !== m.id)); }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-red-600 hover:bg-red-50" aria-label="Delete memory">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button type="button" onClick={async () => { if (await sendChange("/api/logic/memories", "DELETE")) setMemories([]); }} className="text-[13px] font-semibold text-red-600">Delete all memories</button>
              </>
            )}
          </div>
        ) : null}
      </Card>
      {store ? (
        <button type="button" onClick={() => store.selectTab("connectors")} className="block w-full text-left">
          <Card icon={<Puzzle className="h-8 w-8" />} title="Connectors &amp; Plugins" action={<ChevronRight className="h-6 w-6 text-[var(--lit-ink,#121826)]" />}>
            Choose which apps Logic Super Intelligence can connect with across your workflow. Request early access via Beta.
          </Card>
        </button>
      ) : (
        <Link href="/settings/connectors" replace scroll={false} className="block">
          <Card icon={<Puzzle className="h-8 w-8" />} title="Connectors &amp; Plugins" action={<ChevronRight className="h-6 w-6 text-[var(--lit-ink,#121826)]" />}>
            Choose which apps Logic Super Intelligence can connect with across your workflow. Request early access via Beta.
          </Card>
        </Link>
      )}
      <div className="rounded-[26px] bg-[var(--lit-cloud,#F1F4F8)] p-2 sm:p-3">
        <div className="flex items-center gap-3 px-3 pb-2 pt-3">
          <NotebookPen className="h-7 w-7" />
          <div>
            <h3 className="text-[18px] font-medium text-[var(--lit-ink,#121826)]">Instructions for Logic</h3>
            <p className="text-[13.5px] text-[var(--lit-text-muted,#52677C)]">Customise how it answers, like &lsquo;Use bullet points for long paragraphs&rsquo;.</p>
          </div>
        </div>
        {children}
      </div>
      <Saved msg={msg} />
    </div>
  );
}

/* ───────────────────────────────── Task ───────────────────────────────── */

export function TaskTab({ pro, prefs: initial }: { pro: boolean; prefs: LogicPrefs }) {
  const store = useOptionalSettingsStore();
  const { prefs, update, msg } = usePrefs(initial);
  const on = pro && prefs.task?.enabled !== false;
  return (
    <div className="space-y-4">
      <LockedBanner pro={pro} />
      <h3 className="text-[26px] font-normal tracking-tight text-[var(--lit-ink,#121826)]">Task settings</h3>
      <Card icon={<Power className="h-8 w-8" />} title="Use task mode to hand over work">
        Let Logic Super Intelligence break bigger jobs into steps and work through them one by one in your chat: planning, research, drafting and checking. Turning this off clears your saved task preferences.
        <div className="mt-4 flex justify-end">
          <button type="button" disabled={!pro} onClick={() => void update({ task: { enabled: !on } })} className="rounded-full bg-white px-6 py-2.5 text-[14.5px] font-medium text-[var(--lit-ink,#121826)] shadow-sm disabled:opacity-50">
            {on ? "Turn off" : "Turn on"}
          </button>
        </div>
      </Card>
      <Card icon={<UserRoundCog className="h-8 w-8" />} title="Task memory">
        View and update what Logic Super Intelligence remembers from your past tasks and chats. Turn memory off in{" "}
        {store ? (
          <button type="button" onClick={() => store.selectTab("personal-intelligence")} className="text-[var(--lit-ink,#121826)] underline decoration-dotted underline-offset-4">Personal Intelligence</button>
        ) : (
          <Link href="/settings/personal-intelligence" replace scroll={false} className="text-[var(--lit-ink,#121826)] underline decoration-dotted underline-offset-4">Personal Intelligence</Link>
        )}.
        <div className="mt-4 flex justify-end">
          {store ? (
            <button type="button" onClick={() => store.selectTab("personal-intelligence")} className="rounded-full bg-white px-6 py-2.5 text-[14.5px] font-medium text-[var(--lit-ink,#121826)] shadow-sm">Manage</button>
          ) : (
            <Link href="/settings/personal-intelligence" replace scroll={false} className="rounded-full bg-white px-6 py-2.5 text-[14.5px] font-medium text-[var(--lit-ink,#121826)] shadow-sm">Manage</Link>
          )}
        </div>
      </Card>
      <div className="rounded-[26px] bg-[var(--lit-cloud,#F1F4F8)] p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="text-[18px] font-medium text-[var(--lit-ink,#121826)]">Network access for tasks?</h3>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
              Lets tasks use live web lookups across all of your tasks. Do not share files with sensitive or personal information, passwords, secrets, API keys or private credentials in a task while this is on.
            </p>
          </div>
          <Toggle label="Network access" checked={pro && !!prefs.task?.network} disabled={!pro} onChange={(v) => void update({ task: { network: v } })} />
        </div>
        <div className="my-5 h-px bg-black/10" />
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="text-[18px] font-medium text-[var(--lit-ink,#121826)]">Delete task data</h3>
            <p className="mt-1.5 text-[14.5px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">Clears the saved task settings for your account.</p>
          </div>
          <button type="button" disabled={!pro} onClick={async () => { if (await sendChange("/api/logic/task-data", "DELETE")) await update({ task: { enabled: false, network: false } }); }} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[14.5px] font-medium shadow-sm disabled:opacity-50">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </div>
      </div>
      <Saved msg={msg} />
    </div>
  );
}

/* ───────────────────────────────── Voice ───────────────────────────────── */

export function VoiceTab({ pro, prefs: initial }: { pro: boolean; prefs: LogicPrefs }) {
  const { prefs, update, msg } = usePrefs(initial);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [mics, setMics] = useState<MediaDeviceInfo[]>([]);
  const [micPerm, setMicPerm] = useState<"granted" | "denied" | "prompt">("prompt");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (speechSupported()) void loadVoices().then((v) => setVoices(rankVoices(v).slice(0, 24)));
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.enumerateDevices) {
      void navigator.mediaDevices.enumerateDevices().then((devs) => {
        setMics(devs.filter((d) => d.kind === "audioinput"));
      }).catch(() => undefined);
    }
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      void navigator.permissions.query({ name: "microphone" as PermissionName }).then((st) => {
        setMicPerm(st.state === "granted" ? "granted" : st.state === "denied" ? "denied" : "prompt");
      }).catch(() => undefined);
    }
  }, []);

  const current = prefs.voice?.voiceName || voices[0]?.name || "Device default (Natural Female)";
  const rate = prefs.voice?.rate ?? 1.0;
  const preferredLang = prefs.voice?.preferredLang ?? "en";

  return (
    <div className="space-y-4">
      <LockedBanner pro={pro} />
      <div className="overflow-hidden rounded-[26px] bg-[var(--lit-white,#FFFFFF)] ring-1 ring-[var(--lit-border-light,#DFE7EF)]">
        <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-4 px-5 py-4 text-left">
          <AudioLines className="h-6 w-6 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] text-[var(--lit-ink,#121826)]">Logic&apos;s voice</span>
            <span className="block truncate text-[14px] text-[var(--lit-text-muted,#52677C)]">{current}</span>
          </span>
          <ChevronRight className={`h-5 w-5 transition-transform ${open ? "rotate-90" : ""}`} />
        </button>
        {open ? (
          <div className="border-t border-[var(--lit-border-light)] px-3 py-2">
            {voices.length === 0 ? <p className="px-2 py-2 text-[13.5px] text-[var(--lit-text-muted)]">Neural cloud voice (Natural Female) will be used automatically.</p> : null}
            {voices.map((v) => (
              <div key={v.name} className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-[var(--lit-cloud)]">
                <button type="button" disabled={!pro} onClick={() => void update({ voice: { voiceName: v.name } })} className="flex min-w-0 flex-1 items-center gap-2 text-left text-[14px] disabled:opacity-60">
                  {current === v.name ? <Check className="h-4 w-4 text-sky-600" /> : <span className="w-4" />}
                  <span className="truncate">{v.name}</span>
                  <span className="text-[12px] text-[var(--lit-text-muted)]">{v.lang}</span>
                </button>
                <button type="button" onClick={() => void speak("Hello! I'm Logic Super Intelligence. How can I help you today?", { voiceName: v.name })} className="rounded-full px-3 py-1 text-[12.5px] font-semibold text-sky-700 hover:bg-sky-50">Play</button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="ml-[60px] mr-5 h-px bg-[var(--lit-border-light)]" />
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="min-w-0 flex-1">
            <span className="block text-[16px]">Speech speed ({rate.toFixed(2)}×)</span>
            <span className="block text-[13.5px] text-[var(--lit-text-muted)]">Adjust natural read-aloud cadence (0.80× – 1.30×)</span>
          </div>
          <div className="flex items-center gap-3">
            <input type="range" min={0.8} max={1.3} step={0.05} disabled={!pro} value={rate} onChange={(e) => void update({ voice: { rate: Number(e.target.value) } })} className="w-32" aria-label="Speech speed" />
            <button type="button" onClick={() => void speak("Speech rate preview from Logic Super Intelligence.", { voiceName: prefs.voice?.voiceName })} className={ghostButtonClass}>Preview Voice</button>
          </div>
        </div>

        <div className="ml-[60px] mr-5 h-px bg-[var(--lit-border-light)]" />
        <div className="flex items-center gap-4 px-5 py-4">
          <AudioLines className="h-6 w-6 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px]">Auto-read new AI replies aloud</span>
            <span className="block text-[14px] text-[var(--lit-text-muted)]">Automatically speak each finished answer when Voice is active</span>
          </span>
          <Toggle label="Auto-read replies" checked={pro && !!prefs.voice?.autoRead} disabled={!pro} onChange={(v) => void update({ voice: { autoRead: v } })} />
        </div>

        <div className="ml-[60px] mr-5 h-px bg-[var(--lit-border-light)]" />
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <Mic className="h-5 w-5 shrink-0" />
            <div>
              <span className="block text-[15px]">Voice language &amp; microphone</span>
              <span className="block text-[12.5px] text-[var(--lit-text-muted)]">Mic status: {micPerm === "granted" ? "Allowed" : micPerm === "denied" ? "Blocked by OS/Browser" : "Requested on tap"}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              disabled={!pro}
              value={preferredLang}
              onChange={(e) => void update({ voice: { preferredLang: e.target.value as "en" | "ta" | "tanglish" } })}
              aria-label="Preferred voice language"
              className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 py-1.5 text-[13.5px] text-[var(--lit-ink,#121826)] outline-none"
            >
              <option value="en">English (India)</option>
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="tanglish">Tanglish (Mixed)</option>
            </select>
            {mics.length > 0 ? (
              <select
                disabled={!pro}
                value={prefs.voice?.inputDeviceId ?? ""}
                onChange={(e) => void update({ voice: { inputDeviceId: e.target.value } })}
                aria-label="Microphone device"
                className="max-w-[200px] rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 py-1.5 text-[13.5px] text-[var(--lit-ink,#121826)] outline-none"
              >
                <option value="">System Default Mic</option>
                {mics.map((m, idx) => (
                  <option key={m.deviceId || idx} value={m.deviceId}>{m.label || `Microphone ${idx + 1}`}</option>
                ))}
              </select>
            ) : null}
            {micPerm === "denied" && hasTauriRuntime() ? (
              <button type="button" onClick={() => void openOsPermissionSettings("microphone")} className={ghostButtonClass}>Open OS Mic Settings</button>
            ) : null}
          </div>
        </div>

        <div className="ml-[60px] mr-5 h-px bg-[var(--lit-border-light)]" />
        <div className="flex items-center gap-4 px-5 py-4">
          <Hand className="h-6 w-6 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px]">Interrupt responses</span>
            <span className="block text-[14px] text-[var(--lit-text-muted)]">Start talking to stop a reply being read aloud</span>
          </span>
          <Toggle label="Interrupt responses" checked={pro && prefs.voice?.interrupt !== false} disabled={!pro} onChange={(v) => void update({ voice: { interrupt: v } })} />
        </div>
        <div className="ml-[60px] mr-5 h-px bg-[var(--lit-border-light)]" />
        <div className="flex items-center gap-4 px-5 py-4">
          <ScanEye className="h-6 w-6 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-[16px]">Guided vision</span>
            <span className="block text-[14px] text-[var(--lit-text-muted)]">Detailed descriptions when you share a camera photo</span>
          </span>
          <Toggle label="Guided vision" checked={pro && !!prefs.voice?.guidedVision} disabled={!pro} onChange={(v) => void update({ voice: { guidedVision: v } })} />
        </div>
      </div>
      <p className="text-[12.5px] text-[var(--lit-text-muted)]">Microphone permission is requested only when you tap Voice.</p>
      <Saved msg={msg} />
    </div>
  );
}

/* ──────────────────────────────── Browser ──────────────────────────────── */

export function BrowserTab({ pro, prefs: initial }: { pro: boolean; prefs: LogicPrefs }) {
  const { prefs, update, msg } = usePrefs(initial);
  const mode = prefs.browser?.mode ?? "auto";
  const opts: { v: "auto" | "chrome" | "remote"; t: string; d: string }[] = [
    { v: "auto", t: "Let Logic decide", d: "Uses the best option for each task, either your own browser or Logic's live web lookups" },
    { v: "chrome", t: "Chrome if available", d: "Opens pages in Chrome on your device when a task needs a website" },
    { v: "remote", t: "Remote browser only", d: "Uses Logic's live web lookups only, so it works while you're away" },
  ];
  return (
    <div className="space-y-4">
      <LockedBanner pro={pro} />
      <p className="px-1 text-[14px] text-[var(--lit-text-muted)]">Live Web Research &amp; Browsing Mode</p>
      <div role="radiogroup" aria-label="Browser" className="overflow-hidden rounded-[26px] bg-[var(--lit-white,#FFFFFF)] ring-1 ring-[var(--lit-border-light,#DFE7EF)]">
        {opts.map((o, i) => (
          <button key={o.v} type="button" role="radio" aria-checked={mode === o.v} disabled={!pro} onClick={() => void update({ browser: { mode: o.v } })} className={`flex w-full items-center gap-4 px-5 py-4 text-left disabled:cursor-not-allowed ${i ? "border-t border-[var(--lit-border-light)]" : ""}`}>
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${mode === o.v ? "border-[var(--lit-ink,#121826)]" : "border-[var(--lit-ink,#121826)]/70"}`}>
              {mode === o.v ? <span className="h-3 w-3 rounded-full bg-[var(--lit-ink,#121826)]" /> : null}
            </span>
            <span className="min-w-0">
              <span className="block text-[16px] text-[var(--lit-ink,#121826)]">{o.t}</span>
              <span className="block text-[14px] text-[var(--lit-text-muted)]">{o.d}</span>
            </span>
          </button>
        ))}
      </div>

      <Panel title="Search & Source Citation Preferences">
        <Row label="Enable Live Web Research by default" hint="Automatically enrich current events, prices, weather, and verification queries from live web sources.">
          <Toggle label="Default live search" checked={prefs.browser?.webSearchDefault !== false} disabled={!pro} onChange={(v) => void update({ browser: { webSearchDefault: v } })} />
        </Row>
        <Row label="Auto-expand View Sources" hint="Expand source cards automatically below AI answers instead of collapsed chip view.">
          <Toggle label="Auto-expand View Sources" checked={!!prefs.browser?.autoExpandSources} disabled={!pro} onChange={(v) => void update({ browser: { autoExpandSources: v } })} />
        </Row>
        <Row label="Citation display style" hint="Choose how verified references render inline.">
          <Segmented
            label="Citation display style"
            value={prefs.browser?.citationStyle ?? "inline"}
            onChange={(v) => { if (pro) void update({ browser: { citationStyle: v } }); }}
            options={[{ value: "inline", label: "Inline chips" }, { value: "compact", label: "Compact footer" }]}
          />
        </Row>
        <Row label="Navigation permissions" hint="Ask before opening external sites or allow trusted URLs.">
          <select disabled={!pro} value={prefs.browser?.permissions ?? "ask"} onChange={(e) => void update({ browser: { permissions: e.target.value as "ask" | "allow" } })} className="rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-field-bg,#FFFFFF)] px-3 py-1.5 text-[14px] text-[var(--lit-ink,#121826)] outline-none disabled:opacity-60" aria-label="Permissions">
            <option value="ask">Always ask</option>
            <option value="allow">Allow for trusted sites</option>
          </select>
        </Row>
      </Panel>

      <div className="flex items-center gap-3 rounded-[22px] bg-emerald-50 px-4 py-3 text-[13px] text-emerald-900">
        <Globe className="h-4 w-4 shrink-0" /> SSRF &amp; Safe-Browsing Guard active — private/local endpoints and unsafe redirects are blocked automatically.
      </div>
      <Saved msg={msg} />
    </div>
  );
}

/* ─────────────────────────────── Avatar ─────────────────────────────── */

export function AvatarTab({ prefs: initial, photoUrl, name }: { prefs: LogicPrefs; photoUrl: string | null; name: string }) {
  const store = useOptionalSettingsStore();
  const { prefs, update, msg } = usePrefs(initial);
  const style = prefs.avatarStyle ?? (photoUrl ? "photo" : "initials");
  const initials = name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "Y";
  return (
    <Panel title="Your avatar" description="How you appear in Logic Super Intelligence and your account menu." footer={<Saved msg={msg} />}>
      <div className="flex flex-wrap items-center gap-6 px-5 py-6 sm:px-6">
        <span className="grid h-20 w-20 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-sky-400 to-indigo-500 text-2xl font-bold text-white ring-4 ring-sky-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {style === "photo" && photoUrl ? <img src={photoUrl} alt="" className="h-full w-full object-cover" /> : style === "logo" ? <img src="/images/logos/products/logic-voice.webp" alt="" className="h-full w-full object-cover" /> : initials}
        </span>
        <Segmented label="Avatar style" value={style} onChange={(v) => void update({ avatarStyle: v })} options={[{ value: "photo", label: "Photo" }, { value: "initials", label: "Initials" }, { value: "logo", label: "Logic logo" }]} />
      </div>
      <Row label="Profile photo" hint="Upload or change your photo in Manage account.">
        {store ? (
          <button type="button" onClick={() => store.selectTab("account")} className={ghostButtonClass}>Change photo</button>
        ) : (
          <Link href="/settings/account" replace scroll={false} className={ghostButtonClass}>Change photo</Link>
        )}
      </Row>
    </Panel>
  );
}

/* ──────────────────────────── Custom assistants ──────────────────────────── */

type Assistant = { id: string; name: string; instructions: string; starter: string | null };

export function AssistantsTab({ limit }: { limit: number }) {
  const [list, setList] = useState<Assistant[] | null>(null);
  const [form, setForm] = useState({ name: "", instructions: "", starter: "" });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const res = await fetch("/api/logic/assistants", { cache: "no-store" });
    setList(res.ok ? ((await res.json()) as { assistants: Assistant[] }).assistants : []);
  }, []);
  useEffect(() => void load(), [load]);
  const add = async () => {
    setBusy(true);
    setErr(null);
    const res = await fetch("/api/logic/assistants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setBusy(false);
    if (!res.ok) return setErr(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not save");
    setForm({ name: "", instructions: "", starter: "" });
    void load();
  };
  return (
    <div className="space-y-6">
      <Panel title="Create an assistant" description={`Save instructions you use often, like a "Proposal writer" or "Tamil tutor". Your plan includes ${limit >= 100 ? "unlimited" : limit} custom assistant${limit === 1 ? "" : "s"}.`}>
        <div className="space-y-3 px-5 py-5 sm:px-6">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value.slice(0, 60) })} placeholder="Name, e.g. Proposal writer" className={inputClass} aria-label="Assistant name" />
          <textarea value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value.slice(0, 4000) })} rows={5} placeholder="Instructions: who it is, how it should answer, what to always include" className={inputClass} aria-label="Instructions" />
          <input value={form.starter} onChange={(e) => setForm({ ...form, starter: e.target.value.slice(0, 300) })} placeholder="Starter prompt (optional)" className={inputClass} aria-label="Starter prompt" />
          {err ? <p className="text-[13px] text-red-600">{err} {err.includes("Upgrade") ? <Link href="/logic/plans" className="underline">See plans</Link> : null}</p> : null}
          <button type="button" disabled={busy || !form.name.trim() || !form.instructions.trim()} onClick={() => void add()} className={buttonClass}>
            <Plus className="h-4 w-4" /> Save assistant
          </button>
        </div>
      </Panel>
      <Panel title="Your assistants">
        {list === null ? (
          <div className="px-6 py-5"><Loader2 className="h-4 w-4 animate-spin" /></div>
        ) : list.length === 0 ? (
          <p className="px-6 py-5 text-[13.5px] text-[var(--lit-text-muted)]">No assistants yet.</p>
        ) : (
          list.map((a) => (
            <div key={a.id} className="flex items-start gap-3 px-5 py-4 sm:px-6">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-700"><Bot className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-semibold text-[var(--lit-navy)]">{a.name}</p>
                <p className="line-clamp-2 text-[13px] text-[var(--lit-text-muted)]">{a.instructions}</p>
              </div>
              <button type="button" onClick={async () => { if (await sendChange(`/api/logic/assistants/${a.id}`, "DELETE")) setList((x) => (x ?? []).filter((y) => y.id !== a.id)); }} className="grid h-9 w-9 place-items-center rounded-full text-red-600 hover:bg-red-50" aria-label={`Delete ${a.name}`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))
        )}
      </Panel>
    </div>
  );
}

/* ─────────────────────────────── Import memory ─────────────────────────────── */

const MEMORY_PROMPT = `You are helping me import context from one AI assistant to another. Your job is to go through our past conversations and sum up what you know about me. Write it as a list of short, clear facts in plain sentences: my name, where I live, my work and role, my company and products, my goals and projects, my skills and tools, how I like answers written (tone, length, format, language), and any other preferences that would help a new assistant help me. Do not include passwords, bank details or other secrets.`;

export function ImportMemoryTab({ pro }: { pro: boolean }) {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [state, setState] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [candidates, setCandidates] = useState<{ id: number; text: string; checked: boolean }[]>([]);

  const parseCandidates = (raw: string) => {
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*•\d.)\s]+/, "").trim())
      .filter((l) => l.length >= 6 && l.length <= 1200)
      .slice(0, 60);
    setCandidates(lines.map((t, i) => ({ id: i, text: t, checked: true })));
  };

  const addMemory = async () => {
    const chosen = candidates.length
      ? candidates.filter((c) => c.checked).map((c) => c.text).join("\n\n")
      : text;
    if (!chosen.trim()) return;
    setBusy(true);
    const res = await fetch("/api/logic/memories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: chosen, source: "import" }),
    });
    setBusy(false);
    const body = (await res.json().catch(() => ({}))) as { added?: number; error?: string };
    if (res.ok) {
      setText("");
      setCandidates([]);
      setState(`Added ${body.added ?? 1} memor${(body.added ?? 1) === 1 ? "y" : "ies"}. Manage them in Personal Intelligence.`);
    } else setState(body.error ?? "Could not add the memory.");
  };

  const importFactFile = async (file: File) => {
    setState(null);
    if (file.size > 2 * 1024 * 1024) return setState("Text/Markdown file must be under 2 MB.");
    const raw = await file.text();
    setText(raw.slice(0, 8000));
    parseCandidates(raw.slice(0, 8000));
  };

  const importChats = async (file: File) => {
    setState(null);
    if (file.size > 20 * 1024 * 1024) return setState("That file is larger than 20 MB.");
    try {
      let raw = "";
      if (/\.zip$/i.test(file.name)) {
        const JSZip = (await import("jszip")).default;
        const zip = await JSZip.loadAsync(file);
        const entry = zip.file(/conversations\.json$/i)[0] ?? zip.file(/\.json$/i)[0];
        if (!entry) return setState("No conversations .json file was found inside the .zip.");
        raw = await entry.async("string");
      } else raw = await file.text();
      const conversations = parseExport(JSON.parse(raw)).slice(0, 200);
      if (!conversations.length) return setState("We couldn't find any chats in that file.");
      setBusy(true);
      const res = await fetch("/api/logic/import-chats", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ conversations }) });
      setBusy(false);
      const body = (await res.json().catch(() => ({}))) as { imported?: number; error?: string };
      setState(res.ok ? `Imported ${body.imported} chat${body.imported === 1 ? "" : "s"}. They're in your chat list.` : body.error ?? "Import failed.");
    } catch {
      setBusy(false);
      setState("We couldn't read that file. Use the .json or .zip export from your AI provider.");
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-[clamp(1.6rem,4vw,2.2rem)] font-normal tracking-tight text-[var(--lit-ink,#121826)]">Import memory to Logic</h3>
      <LockedBanner pro={pro} />
      <div>
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--lit-cloud)] text-[15px] text-[var(--lit-text-muted)]">1</span>
          <p className="pt-1 text-[16px] font-semibold text-[var(--lit-ink)]">Copy this prompt into a chat with your other AI provider</p>
        </div>
        <div className="relative mt-3 rounded-[24px] border border-[var(--lit-border-light)] bg-[var(--lit-cloud,#F1F4F8)] p-4 pb-16 text-[14.5px] leading-relaxed text-[var(--lit-ink)]">
          <p className="line-clamp-4">{MEMORY_PROMPT}</p>
          <button type="button" onClick={() => void navigator.clipboard.writeText(MEMORY_PROMPT).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })} className="absolute bottom-3 right-3 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-medium shadow-sm">
            {copied ? <Check className="h-4 w-4" /> : <ClipboardCopy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--lit-cloud)] text-[15px] text-[var(--lit-text-muted)]">2</span>
            <p className="pt-1 text-[16px] font-semibold text-[var(--lit-ink)]">Paste text or upload `.txt` / `.md` facts to review</p>
          </div>
          <label className={`${ghostButtonClass} cursor-pointer`}>
            <Plus className="h-4 w-4" /> Upload .txt / .md
            <input type="file" accept=".txt,.md,text/plain,text/markdown" hidden disabled={!pro} onChange={(e) => { const f = e.target.files?.[0]; if (f) void importFactFile(f); e.target.value = ""; }} />
          </label>
        </div>
        <div className="relative mt-3 rounded-[24px] border border-[var(--lit-border-light)] bg-[var(--lit-field-bg,#FFFFFF)]">
          <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, 8000))} rows={6} placeholder="Paste facts or upload a .txt / .md export here…" disabled={!pro} className="lit-composer-input block w-full resize-none rounded-[24px] bg-transparent p-4 pb-16 text-[15px] text-[var(--lit-ink,#121826)] outline-none disabled:opacity-60" aria-label="Paste the response" />
          <div className="absolute bottom-3 right-3 flex flex-wrap gap-2">
            <button type="button" disabled={!pro || !text.trim()} onClick={() => parseCandidates(text)} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lit-border-light)] bg-[var(--lit-white)] px-3.5 py-2 text-[13px] font-medium disabled:opacity-50">
              Preview Facts
            </button>
            <button type="button" disabled={!pro || busy || !text.trim()} onClick={() => void addMemory()} className="inline-flex items-center gap-2 rounded-full bg-[var(--lit-cloud)] px-4 py-2 text-[14px] font-medium disabled:opacity-50">
              <Plus className="h-4 w-4" /> {candidates.length ? `Save (${candidates.filter((c) => c.checked).length})` : "Add memory"}
            </button>
          </div>
        </div>
        {candidates.length > 0 ? (
          <div className="mt-3 space-y-1.5 rounded-2xl border border-[var(--lit-border-light)] bg-[var(--lit-cloud)] p-3 text-xs">
            <p className="font-semibold text-[var(--lit-navy)]">Review extracted facts before saving ({candidates.filter((c) => c.checked).length}/{candidates.length} selected)</p>
            {candidates.map((c) => (
              <label key={c.id} className="flex items-start gap-2 rounded-lg bg-[var(--lit-white)] px-2.5 py-1.5">
                <input
                  type="checkbox"
                  checked={c.checked}
                  onChange={(e) => setCandidates((cur) => cur.map((x) => (x.id === c.id ? { ...x, checked: e.target.checked } : x)))}
                  className="mt-0.5"
                />
                <span className="text-[var(--lit-ink)]">{c.text}</span>
              </label>
            ))}
          </div>
        ) : null}
      </div>
      <div>
        <h3 className="text-[22px] font-normal text-[var(--lit-ink)]">Import chats</h3>
        <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--lit-text-muted)]">
          Export your data from your AI provider and upload the <strong>.zip</strong> or <strong>conversations.json</strong> file (up to 20 MB). Chats are copied into your Logic Super Intelligence history.
        </p>
        <label className={`mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--lit-cloud)] px-5 py-2.5 text-[15px] font-medium ${busy ? "opacity-60" : ""}`}>
          <Plus className="h-5 w-5" /> Add
          <input type="file" accept=".zip,.json,application/json,application/zip" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) void importChats(f); e.target.value = ""; }} />
        </label>
        <p className="mt-4 text-[12.5px] leading-relaxed text-[var(--lit-text-muted)]">
          Imported memories and chats are saved to your account only. Under India&apos;s DPDP Act 2023 you can review or delete them at any time in Personal Intelligence and Logic history.
        </p>
      </div>
      {state ? <p role="status" className="rounded-2xl bg-sky-50 px-4 py-3 text-[14px] text-sky-900">{state}</p> : null}
    </div>
  );
}

type ImportedConvo = { title: string; messages: { role: "user" | "assistant"; content: string }[] };

/** Reads ChatGPT (mapping tree), Claude (chat_messages) and simple {title, messages} exports. */
function parseExport(data: unknown): ImportedConvo[] {
  const list = Array.isArray(data) ? data : (data as { conversations?: unknown[] })?.conversations ?? [];
  const out: ImportedConvo[] = [];
  for (const c of list as Record<string, unknown>[]) {
    const title = String(c.title ?? c.name ?? "Imported chat").slice(0, 200);
    const msgs: ImportedConvo["messages"] = [];
    if (Array.isArray(c.messages)) {
      for (const m of c.messages as { role?: string; content?: unknown }[]) {
        const text = typeof m.content === "string" ? m.content : "";
        if ((m.role === "user" || m.role === "assistant") && text.trim()) msgs.push({ role: m.role, content: text.slice(0, 40_000) });
      }
    } else if (Array.isArray(c.chat_messages)) {
      for (const m of c.chat_messages as { sender?: string; text?: string }[]) {
        if (m.text?.trim()) msgs.push({ role: m.sender === "human" ? "user" : "assistant", content: m.text.slice(0, 40_000) });
      }
    } else if (c.mapping && typeof c.mapping === "object") {
      const nodes = Object.values(c.mapping as Record<string, { message?: { author?: { role?: string }; content?: { parts?: unknown[] }; create_time?: number } }>)
        .map((n) => n.message)
        .filter((m): m is NonNullable<typeof m> => !!m)
        .sort((a, b) => (a.create_time ?? 0) - (b.create_time ?? 0));
      for (const m of nodes) {
        const role = m.author?.role;
        const text = (m.content?.parts ?? []).filter((p): p is string => typeof p === "string").join("\n").trim();
        if ((role === "user" || role === "assistant") && text) msgs.push({ role, content: text.slice(0, 40_000) });
      }
    }
    if (msgs.length) out.push({ title, messages: msgs.slice(0, 400) });
  }
  return out;
}

/* ─────────────────────────────── Public links ─────────────────────────────── */

type ShareRow = { slug: string; title: string | null; created_at: string };

export function PublicLinksTab() {
  const [rows, setRows] = useState<ShareRow[] | null>(null);
  useEffect(() => {
    void fetch("/api/logic/shares", { cache: "no-store" }).then(async (r) => setRows(r.ok ? ((await r.json()) as { shares: ShareRow[] }).shares : []));
  }, []);
  return (
    <Panel title="Public links" description="Chats you shared with Share in one tap. Anyone with a link can read that chat until you turn the link off.">
      {rows === null ? (
        <div className="px-6 py-5"><Loader2 className="h-4 w-4 animate-spin" /></div>
      ) : rows.length === 0 ? (
        <p className="px-6 py-5 text-[13.5px] text-[var(--lit-text-muted)]">You haven&apos;t shared any chats.</p>
      ) : (
        rows.map((r) => (
          <div key={r.slug} className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
            <div className="min-w-0 flex-1">
              <a href={`/share/${r.slug}`} target="_blank" rel="noopener" className="block truncate text-[14.5px] font-semibold text-[var(--lit-navy)] hover:underline">{r.title ?? "Shared chat"}</a>
              <p className="text-[12.5px] text-[var(--lit-text-muted)]">Shared {new Date(r.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
            </div>
            <button type="button" onClick={() => void navigator.clipboard.writeText(`${window.location.origin}/share/${r.slug}`)} className={ghostButtonClass}>Copy link</button>
            <button type="button" onClick={async () => { if (await sendChange(`/api/logic/shares/${r.slug}`, "DELETE")) setRows((x) => (x ?? []).filter((y) => y.slug !== r.slug)); }} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13.5px] font-semibold text-red-600 hover:bg-red-50">
              <Trash2 className="h-4 w-4" /> Turn off
            </button>
          </div>
        ))
      )}
    </Panel>
  );
}

/* ─────────────────────────────── Theme ─────────────────────────────── */

export function ThemeRow({ initial }: { initial: "system" | "light" | "dark" }) {
  const [v, setV] = useState<LogicThemeMode>(initial);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <Row label="Theme" hint="Choose how Logic Super Intelligence and Settings look. System default follows your device.">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Theme"
          value={v}
          onChange={(next) => {
            setV(next);
            broadcastLogicPrefs({ theme: next });
            void patchPrefs({ theme: next }).then((e) => {
              setMsg(e ?? "Saved");
              setTimeout(() => setMsg(null), 1800);
            });
          }}
          options={[
            { value: "system", label: "System" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
          ]}
        />
        <Saved msg={msg} />
      </div>
    </Row>
  );
}

export function WelcomeTourRow() {
  const [isDesktop, setIsDesktop] = useState(true);

  useEffect(() => {
    const sync = () => setIsDesktop(isDesktopReplayViewport());
    queueMicrotask(sync);
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  return (
    <Row
      label="Welcome tour"
      hint="Replay the Liquid Glass opening and onboarding experience tailored to your device."
    >
      <button
        type="button"
        onClick={() => replayWelcomeForViewport()}
        className={ghostButtonClass}
      >
        {isDesktop ? "Replay Desktop Welcome" : "Replay Mobile Welcome"}
      </button>
    </Row>
  );
}

/* ─────────────────────────────── Usage ID ─────────────────────────────── */

export function UsageIdTab({ id }: { id: string }) {
  const ref = `LIT-${id.replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  const [copied, setCopied] = useState(false);
  return (
    <Panel title="Usage ID" description="Share this reference with our support team so they can find your account quickly. It doesn't give anyone access to your account.">
      <div className="flex flex-wrap items-center gap-3 px-5 py-5 sm:px-6">
        <code className="rounded-xl bg-[var(--lit-cloud)] px-4 py-2.5 font-mono text-[16px] tracking-wider text-[var(--lit-navy)]">{ref}</code>
        <button type="button" onClick={() => void navigator.clipboard.writeText(ref).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })} className={ghostButtonClass}>
          {copied ? <Check className="h-4 w-4" /> : <ClipboardCopy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </Panel>
  );
}

/* ─────────────────────────────── Logic API keys ─────────────────────────────── */

type ApiKeyRow = { id: string; name: string; prefix: string; last4: string; requests: number; created_at: string; last_used_at: string | null };

export function LogicApiKeysPanel() {
  const store = useOptionalSettingsStore();
  const [rows, setRows] = useState<ApiKeyRow[] | null>(() => store?.data.logicApiKeys ?? null);
  const [limit, setLimit] = useState(() => store?.data.apiKeyMax ?? 1);
  const [name, setName] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const r = await fetch("/api/logic/api-keys", { cache: "no-store" });
    if (!r.ok) return setRows([]);
    const j = (await r.json()) as { keys: ApiKeyRow[]; limit: number };
    setRows(j.keys);
    setLimit(j.limit);
    store?.patchLocal((cur) => ({ ...cur, logicApiKeys: j.keys, apiKeyMax: j.limit }));
  }, [store]);
  useEffect(() => {
    if (rows === null) void load();
  }, [load, rows]);
  const create = async () => {
    setBusy(true);
    setErr(null);
    const r = await fetch("/api/logic/api-keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    const j = (await r.json().catch(() => ({}))) as { key?: string; error?: string };
    setBusy(false);
    if (!r.ok || !j.key) return setErr(j.error ?? "Could not create the key.");
    setCreated(j.key);
    setName("");
    void load();
  };
  const base = typeof window !== "undefined" ? window.location.origin : "https://www.logicintelligencetechnologies.in";
  const sample = `curl ${base}/api/v1/chat \\
  -H "Authorization: Bearer $LOGIC_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"logic-swift-1.0","messages":[{"role":"user","content":"Hello"}]}'`;
  return (
    <Panel
      title="Logic API keys"
      description="Use Logic Super Intelligence from your own apps, Universal MCP clients, or the Logic CLI across /api/v1/messages and /api/v1/chat. Key limits follow your plan (2 on Account/Plus, 10 on Pro, 25 on Max/Enterprise). API requests are never used to train Logic models."
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-[var(--lit-border-light,#DFE7EF)] px-5 py-3 text-xs sm:px-6">
        <Link href="/console" className="font-semibold text-[#1565C0] hover:underline">
          Open Full Developer Console →
        </Link>
        <span className="text-neutral-300">·</span>
        <Link href="/docs/mcp" className="font-medium text-[var(--lit-text-muted)] hover:underline">
          MCP Setup Guide
        </Link>
        <span className="text-neutral-300">·</span>
        <Link href="/downloads" className="font-medium text-[var(--lit-text-muted)] hover:underline">
          Get CLI &amp; Desktop App
        </Link>
      </div>
      {rows !== null && limit === 0 ? (
        <div className="flex flex-col items-start gap-3 bg-gradient-to-r from-violet-50 to-sky-50 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
          <Lock className="h-5 w-5 shrink-0 text-violet-600" />
          <p className="min-w-0 flex-1 text-[14px] text-[var(--lit-ink)]"><strong>Upgrade to Max to create API keys.</strong> You can read the quick start below to see how it works.</p>
          <Link href="/logic/plans" className="shrink-0 rounded-full bg-violet-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-violet-700">See Max</Link>
        </div>
      ) : null}
      {created ? (
        <div className="space-y-2 bg-emerald-50 px-5 py-4 sm:px-6">
          <p className="text-[13.5px] font-semibold text-emerald-900">Copy your new key now. For your security it won&apos;t be shown again.</p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-xl bg-white px-3 py-2 font-mono text-[13px] text-[var(--lit-navy)] ring-1 ring-emerald-200">{created}</code>
            <button type="button" onClick={() => void navigator.clipboard.writeText(created).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })} className={ghostButtonClass}>
              {copied ? <Check className="h-4 w-4" /> : <ClipboardCopy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
            </button>
            <button type="button" onClick={() => setCreated(null)} className="text-[13px] font-semibold text-emerald-900 underline">Done</button>
          </div>
        </div>
      ) : null}
      <div className={`flex flex-col gap-2 px-5 py-4 sm:flex-row sm:px-6 ${limit === 0 ? "hidden" : ""}`}>
        <input value={name} onChange={(e) => setName(e.target.value.slice(0, 60))} placeholder="Key name, e.g. My website" className={inputClass} aria-label="Key name" />
        <button type="button" disabled={busy || !name.trim()} onClick={() => void create()} className={`${buttonClass} shrink-0`}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Create key
        </button>
      </div>
      {err ? <p className="px-5 pb-3 text-[13px] text-red-600 sm:px-6">{err} {err.includes("upgrade") ? <Link href="/logic/plans" className="underline">See plans</Link> : null}</p> : null}
      {rows === null ? (
        <div className="px-6 py-4"><Loader2 className="h-4 w-4 animate-spin" /></div>
      ) : (
        rows.map((k) => (
          <div key={k.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 sm:px-6">
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-semibold text-[var(--lit-navy)]">{k.name}</p>
              <p className="font-mono text-[12.5px] text-[var(--lit-text-muted)]">
                {k.prefix}…{k.last4} · {k.requests} request{k.requests === 1 ? "" : "s"}
                {k.last_used_at ? ` · last used ${new Date(k.last_used_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : " · not used yet"}
              </p>
            </div>
            <button type="button" onClick={async () => { if (await sendChange(`/api/logic/api-keys/${k.id}`, "DELETE")) setRows((x) => (x ?? []).filter((y) => y.id !== k.id)); }} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-red-600 hover:bg-red-50">
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        ))
      )}
      <div className="px-5 py-4 sm:px-6">
        <p className="mb-2 text-[13px] font-semibold text-[var(--lit-navy)]">Quick start</p>
        <pre className="overflow-x-auto rounded-xl bg-[#111827] p-3 text-[12px] leading-relaxed text-sky-100">{sample}</pre>
        <p className="mt-2 text-[12.5px] text-[var(--lit-text-muted)]">
          Models: <code>logic-swift-1.0</code>, <code>logic-core-1.0</code> and <code>logic-apex-1.0</code>. The request and reply follow the OpenAI chat format, so most AI libraries work by changing the base URL. Add <code>&quot;stream&quot;: true</code> to stream, <code>&quot;web_search&quot;: true</code> to always search the web, and send files as <code>{"{"}&quot;type&quot;:&quot;file&quot;,&quot;file&quot;:{"{"}&quot;filename&quot;,&quot;file_data&quot;{"}"}{"}"}</code> parts (PDF, DOCX, TXT, MD, CSV, HTML, JSON, XML, YAML or code files, up to 3 MB per request). Limit: 30 requests a minute per key. Keep keys secret: never put them in website or app code that others can see.
        </p>
      </div>
    </Panel>
  );
}

/* ─────────────────────────── Improve Logic Super Intelligence ─────────────────────────── */

export function ImproveModelPanel({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <Panel title="Improve Logic Super Intelligence" description="Help us make Logic Super Intelligence better for everyone.">
      <Row
        label="Use my chats to improve Logic Super Intelligence"
        hint="When this is on, your messages, the replies and the text read from files you attach may be used to train and test future Logic models. Emails, phone numbers and keys are masked first. You can turn this off at any time: your chats are then removed from LIT's training data at the next weekly update, and nothing new is collected. It only covers chats sent while it is on. Under India's DPDP Act 2023 this is your choice and it's off unless you turn it on."
      >
        <Toggle
          label="Use my chats to improve Logic Super Intelligence"
          checked={on}
          onChange={(v) => {
            setOn(v);
            void patchPrefs({ improveModel: v, improveAskedAt: new Date().toISOString() }).then((e) => {
              setMsg(e ?? "Saved");
              setTimeout(() => setMsg(null), 1800);
            });
          }}
        />
      </Row>
      {msg ? <div className="px-5 py-2 sm:px-6"><Saved msg={msg} /></div> : null}
    </Panel>
  );
}

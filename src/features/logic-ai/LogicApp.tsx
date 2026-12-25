"use client";

import { sendChange } from "@/lib/ui/send-change";
import { errorText } from "@/lib/ui/error-text";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FileText,
  FolderInput,
  FolderOpen,
  ImageIcon,
  Loader2,
  Menu,
  MessageSquare,
  Mic,
  MoreHorizontal,
  PanelLeftClose,
  Pencil,
  Plus,
  Sparkles,
  Settings,
  Square,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import { getClientSupabase } from "@/lib/supabase/client";
import { LogicOrbLogo } from "@/components/shared/LogicOrbLogo";
import { SPRING_GENTLE } from "./desktop/motion";
import { isDesktopClient, useOpenWebsitePlans } from "./desktop/useDesktopShell";
import { triggerSensory } from "@/lib/sensory/useSensory";
import { prefetchSettingsBootstrap } from "@/app/(portal)/settings/components/settings-store";
import { ATTACH, attachmentType, checkAttachment, type AttachmentRef } from "@/config/logic-attachments";
import { canUseModel, type LogicModelId } from "@/config/logic-models";
import type { LogicPlanId } from "@/config/logic-plans";
import { readDraft, writeDraft } from "@/lib/logic/draft-db";
import {
  broadcastLogicPrefs,
  readStoredAppearance,
  readStoredContextWindow,
  subscribeLogicPrefs,
  useLogicTheme,
  useSyncDocumentTheme,
  type ContextWindowMode,
  type LogicThemeMode,
} from "./logic-theme";
import { MessageActions, type MsgSource } from "./MessageActions";
import { ModelPicker } from "./ModelPicker";
import { PlusSheet, type ComposeMode } from "./PlusSheet";
import { VoiceInputBar, voiceInputSupported } from "./Waveform";
import { loadVoices } from "./speech";
import { PlanUnlockedCelebration } from "./PlanUnlockedCelebration";
import AuthNavControl from "@/components/layout/auth-nav-control";
import { LOGIC_AI } from "@/config/logic-ai";
import { LogicMarkdown } from "./LogicMarkdown";
import { ThinkingIndicator } from "./ThinkingIndicator";
import { useViewTicket } from "./useViewTicket";
import { useVisualViewportLock } from "./useVisualViewportLock";
import LogicLoader from "@/components/shared/logic-loader";
import { UserMessage } from "./UserMessage";
import { ProjectDetail, ProjectsList, type Project } from "./ProjectsPanel";
import { ProjectBadgeIcon, ProjectCreateModal } from "./ProjectCreateModal";
import { getLogicGreeting } from "@/lib/logic/greeting";
import { useLogicChatPresence, useLogicNotificationDelivery } from "./useLogicClientActivity";
import type { QuotaModalState } from "./billing/UpgradeLimitModal";

const UpgradeLimitModal = dynamic(
  () => import("./billing/UpgradeLimitModal").then((m) => m.UpgradeLimitModal),
  { ssr: false },
);
const InAppPlansCheckout = dynamic(
  () => import("./billing/InAppPlansCheckout").then((m) => m.InAppPlansCheckout),
  { ssr: false },
);

type Msg = {
  id?: string | null;
  role: "user" | "assistant";
  content: string;
  model?: string | null;
  mode?: ComposeMode | null;
  feedback?: number | null;
  error?: string;
  pending?: boolean;
  status?: string;
  sources?: MsgSource[] | null;
  trace?: string[] | null;
  created_at?: string | null;
  attachments?: { name: string; size: number }[] | null;
};
type PendingFile = { key: string; file: File; name: string; size: number; image: boolean; state: "uploading" | "ready" | "error"; ref?: AttachmentRef; error?: string; preview?: string };
type Convo = { id: string; title: string; updated_at: string; project_id?: string | null };
type View = "chat" | "projects" | "project";
type Session = {
  userId?: string;
  email?: string | null;
  name: string;
  neuralTts?: boolean;
  usage: {
    tier: "account" | "client" | "plan";
    planId: string;
    planName: string;
    sessionPercent: number;
    weekPercent: number;
    sessionResetsAt?: string;
    weekResetsAt?: string;
    blocked: { kind: "session" | "week"; resetsAt: string } | null;
    until?: string | null;
  };
  prefs?: { planCelebrated: string | null; defaultModel: string | null; theme: string; memoryEnabled: boolean; improveModel?: boolean; improveAsked?: boolean; contextWindow?: ContextWindowMode; voiceName?: string | null };
  assistants?: { id: string; name: string; starter: string | null; default_model?: string | null }[];
  wellbeing: { dailyLimit: number | null; breakReminderMinutes: number | null; windDownEnabled?: boolean; windDownHour?: number };
  appearance: { textSize: "sm" | "md" | "lg"; density: "comfortable" | "compact"; reduceMotion: boolean };
  saveHistory: boolean;
  providers: { provider: string; models: string[] }[];
  brief: { kind: string; label: string; href: string }[];
};
type Choice = { provider: string; model: string };

const LIT_CHOICE: Choice = { provider: "lit", model: "auto" };
const LEGACY_NAMES = new Set(["Logic AI", "Logic Super Intelligence"]);

/**
 * Normalize mobile camera/photo picks (e.g., iOS HEIC/HEIF or oversized photos)
 * into a standard JPEG under the attachment size limit whenever the browser can decode them.
 */
async function prepareAttachmentFile(file: File): Promise<{ file: File; error?: string }> {
  const isHeic = /\.(heic|heif)$/i.test(file.name) || /^image\/hei[cf]/i.test(file.type);
  const isLargeImage = /^image\//i.test(file.type) && file.size > ATTACH.maxBytes;
  if (!isHeic && !isLargeImage) return { file };

  try {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("decode_failed"));
        el.src = url;
      });
      const maxDim = 2048;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no_ctx");
      ctx.drawImage(img, 0, 0, w, h);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
      if (!blob) throw new Error("encode_failed");
      const base = file.name.replace(/\.[^.]+$/, "") || "photo";
      return { file: new File([blob], `${base}.jpg`, { type: "image/jpeg" }) };
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    if (isHeic) {
      return {
        file,
        error: `"${file.name}" is in HEIC format. Please convert it to JPG/PNG or switch iPhone Camera format to Most Compatible.`,
      };
    }
    return { file };
  }
}

async function* readEvents(res: Response): AsyncGenerator<Record<string, unknown>> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 2);
      if (chunk.startsWith("data:")) {
        try {
          yield JSON.parse(chunk.slice(5).trim());
        } catch {
          /* ignore partial */
        }
      }
    }
  }
}

export default function LogicApp({
  initialConversationId = null,
  initialView = "chat",
  initialProjectId = null,
  desktopShell = false,
}: {
  initialConversationId?: string | null;
  initialView?: View;
  initialProjectId?: string | null;
  desktopShell?: boolean;
}) {
  const openWebsitePlans = useOpenWebsitePlans();
  const [inDesktop, setInDesktop] = useState(desktopShell);
  useEffect(() => {
    if (!desktopShell && isDesktopClient()) {
      queueMicrotask(() => setInDesktop(true));
    }
  }, [desktopShell]);
  const [view, setView] = useState<View>(initialView);
  const [projectId, setProjectId] = useState<string | null>(initialProjectId);
  const [project, setProject] = useState<Project | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [convos, setConvos] = useState<Convo[]>([]);
  const [sidebarProjects, setSidebarProjects] = useState<Project[]>([]);
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [projectCreateOpen, setProjectCreateOpen] = useState(false);
  const [moveMenuFor, setMoveMenuFor] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadingChat, setLoadingChat] = useState(!!initialConversationId);
  const [dragFilesOver, setDragFilesOver] = useState(false);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const choice = LIT_CHOICE;
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [breakNote, setBreakNote] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const osReducedMotion = useReducedMotion();
  const skipWorkspaceMotion = Boolean(osReducedMotion || session?.appearance.reduceMotion);
  const [modelId, setModelId] = useState<LogicModelId>("swift");
  const [assistantId, setAssistantId] = useState<string | null>(null);
  const [mode, setMode] = useState<ComposeMode>("default");
  const [files, setFiles] = useState<PendingFile[]>([]);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [plusOpen, setPlusOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceReady, setVoiceReady] = useState(false);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [showDown, setShowDown] = useState(false);
  const [memoryOn, setMemoryOn] = useState(true);
  const [askImprove, setAskImprove] = useState(false);
  const [contextWindow, setContextWindow] = useState<ContextWindowMode>("400k");
  const { resolved: resolvedTheme, setMode: setThemeMode } = useLogicTheme((session?.prefs?.theme as LogicThemeMode | undefined) ?? "system");
  const { height: vvHeight, offsetTop: vvOffsetTop, keyboardOpen } = useVisualViewportLock();
  const [plusAnchor, setPlusAnchor] = useState<HTMLDivElement | null>(null);
  const [hitlPending, setHitlPending] = useState<{
    action: string;
    question: string;
    parametersSummary: string;
    expiresAt: string;
  } | null>(null);
  const [quotaModal, setQuotaModal] = useState<QuotaModalState | null>(null);
  const [inAppPlans, setInAppPlans] = useState<{ open: boolean; preselect?: "plus" | "pro" | "max" | null }>({ open: false, preselect: null });
  const [killSwitchMsg, setKillSwitchMsg] = useState<string | null>(null);
  const lastEscRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef(true);
  const { nextView, currentView } = useViewTicket(abortRef);

  // Keep Safari / mobile browser chrome, safe-area & keyboard backdrop synced with active theme (#000000 pitch black in dark mode).
  useSyncDocumentTheme(resolvedTheme);

  // Lock outer body scroll while /logic fullscreen workspace is mounted so iOS keyboard never pans header off-screen.
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Sync live changes made inside Settings (theme, text size, density, reduceMotion, contextWindow).
  useEffect(() => {
    setVoiceReady(voiceInputSupported());
    return subscribeLogicPrefs((patch) => {
      if (patch.theme) setThemeMode(patch.theme);
      if (patch.contextWindow) setContextWindow(patch.contextWindow);
      if (patch.appearance) {
        setSession((prev) => (prev ? { ...prev, appearance: { ...prev.appearance, ...patch.appearance } } : prev));
      }
    });
  }, [setThemeMode]);

  const loadSidebarProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/logic/projects", { cache: "no-store" });
      if (res.ok) {
        const list = ((await res.json()) as { projects?: Project[] }).projects ?? [];
        setSidebarProjects(list);
      }
    } catch {
      /* ignore transient background refresh error */
    }
  }, []);

  const openChat = useCallback(async (id: string) => {
    const ticket = nextView();
    setHitlPending(null);
    setDrawer(false);
    setView("chat");
    setActiveId(id);
    setLoadingChat(true);
    setBanner(null);
    window.history.pushState(null, "", `/logic/chat/${id}`);
    try {
      const res = await fetch(`/api/logic/conversations/${id}`, { cache: "no-store" });
      if (ticket !== currentView()) return;
      if (!res.ok) {
        setMessages([]);
        setBanner("Could not load this chat. Please try again.");
      } else {
        const json = (await res.json()) as { conversation?: { project_id?: string | null }; messages: Msg[] };
        if (ticket !== currentView()) return;
        setMessages(json.messages ?? []);
        const nextPid = json.conversation?.project_id ?? null;
        setProjectId(nextPid);
        if (!nextPid) setProject(null);
        else {
          setExpandedProjects((prev) => ({ ...prev, [nextPid]: true }));
        }
      }
    } catch {
      if (ticket !== currentView()) return;
      setMessages([]);
      setBanner("Could not load this chat right now. Check your connection and try again.");
    } finally {
      if (ticket === currentView()) setLoadingChat(false);
    }
  }, [nextView, currentView]);

  const navigateFromNotification = useCallback((href: string) => {
    const chatMatch = /^\/logic\/chat\/([0-9a-f-]{36})/.exec(href);
    if (chatMatch) {
      void openChat(chatMatch[1]);
    } else if (href.includes("upgrade=1")) {
      openWebsitePlans("pro");
    } else {
      window.location.href = href;
    }
  }, [openChat]);

  useLogicChatPresence(session?.userId, view === "chat" ? activeId : null);
  useLogicNotificationDelivery({
    userId: session?.userId,
    activeConversationId: activeId,
    onNavigate: navigateFromNotification,
  });

  // ── Load session, saved UI state and the conversation list ──
  const loadConvos = useCallback(async (q = "") => {
    try {
      const res = await fetch(`/api/logic/conversations${q ? `?q=${encodeURIComponent(q)}` : ""}`, { cache: "no-store" });
      if (res.ok) setConvos(((await res.json()) as { conversations: Convo[] }).conversations ?? []);
    } catch {
      /* ignore transient background refresh error */
    }
  }, []);

  const moveChatToProject = useCallback(
    async (chatId: string, targetProjectId: string | null) => {
      triggerSensory("row_select");
      setMoveMenuFor(null);
      setMenuFor(null);
      setConvos((prev) => prev.map((c) => (c.id === chatId ? { ...c, project_id: targetProjectId } : c)));
      if (chatId === activeId) {
        setProjectId(targetProjectId);
        if (!targetProjectId) setProject(null);
      }
      try {
        const res = await fetch(`/api/logic/conversations/${chatId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ project_id: targetProjectId }),
        });
        if (!res.ok) setBanner("Could not move this chat. Please try again.");
        if (targetProjectId) {
          setExpandedProjects((prev) => ({ ...prev, [targetProjectId]: true }));
        }
        await Promise.all([loadConvos(), loadSidebarProjects()]);
      } catch {
        void loadConvos();
      }
    },
    [activeId, loadConvos, loadSidebarProjects],
  );

  useEffect(() => {
    void loadVoices();
    const storedWindow = readStoredContextWindow();
    if (storedWindow) setContextWindow(storedWindow);
    void (async () => {
      try {
        const res = await fetch("/api/logic/session", { cache: "no-store" });
        if (res.ok) {
          const s = (await res.json()) as Session;
          const storedApp = readStoredAppearance();
          if (storedApp) s.appearance = { ...s.appearance, ...storedApp };
          setSession(s);
          const plan = s.usage.planId as LogicPlanId;
          setMemoryOn(s.prefs?.memoryEnabled !== false);
          setAskImprove(!!s.prefs && !s.prefs.improveAsked);
          const serverTheme = s.prefs?.theme as LogicThemeMode | undefined;
          if (serverTheme === "system" || serverTheme === "light" || serverTheme === "dark") {
            setThemeMode(serverTheme);
            broadcastLogicPrefs({ theme: serverTheme });
          }
          const cw = s.prefs?.contextWindow;
          if (cw === "400k" || cw === "1m") {
            setContextWindow(cw);
            broadcastLogicPrefs({ contextWindow: cw });
          }
          try {
            const sp = new URLSearchParams(window.location.search);
            const qpAssistant = sp.get("assistantId");
            const qpTaskPrompt = sp.get("taskPrompt");
            const qpModel = sp.get("model") as LogicModelId | null;
            if (qpAssistant) {
              setAssistantId(qpAssistant);
              const found = s.assistants?.find((a) => a.id === qpAssistant);
              if (found?.starter) setDraft((cur) => cur || found.starter || "");
              if (found?.default_model && canUseModel(plan, found.default_model as LogicModelId)) {
                setModelId(found.default_model as LogicModelId);
              }
            }
            if (qpTaskPrompt) setDraft(qpTaskPrompt.slice(0, LOGIC_AI.maxMessageChars));
            if (qpModel && canUseModel(plan, qpModel)) setModelId(qpModel);
            else {
              const saved = (localStorage.getItem("logic:model") ?? s.prefs?.defaultModel ?? "") as LogicModelId;
              if (saved && canUseModel(plan, saved)) setModelId(saved);
              else if (canUseModel(plan, "apex") && !saved) setModelId("core");
            }
            if (s.wellbeing?.windDownEnabled) {
              const h = new Date().getHours();
              const targetH = s.wellbeing.windDownHour ?? 22;
              if (h >= targetH) {
                setBanner(`It's past ${targetH > 12 ? targetH - 12 : targetH}:00 PM — wrap up cleanly when you're ready.`);
              }
            }
          } catch {
            /* ignore */
          }
          // Celebrate a newly active paid plan once per plan + period.
          if (s.usage.tier === "plan" && plan !== "included") {
            const key = `${plan}:${(s.usage.until ?? "").slice(0, 10)}`;
            if (s.prefs?.planCelebrated !== key) setCelebrate(plan);
          }

          // Founder & QA preview triggers + automatic 80% / 100% quota pop-ups
          const spQuota = new URLSearchParams(window.location.search);
          const pq = spQuota.get("preview_quota");
          const wantUpgrade = spQuota.get("upgrade") === "1";
          if (wantUpgrade) {
            setInAppPlans({ open: true, preselect: "pro" });
          } else if (pq === "80" || pq === "100") {
            setQuotaModal({
              kind: pq,
              usedPct: pq === "100" ? 100 : 84,
              resetsAt: s.usage.sessionResetsAt ?? new Date(Date.now() + 4 * 3600_000).toISOString(),
              currentPlanId: plan,
            });
          } else {
            const pct = Math.max(s.usage.sessionPercent ?? 0, s.usage.weekPercent ?? 0);
            const resetIso = s.usage.blocked?.resetsAt ?? s.usage.sessionResetsAt ?? s.usage.weekResetsAt ?? null;
            if (s.usage.blocked || pct >= 100) {
              setQuotaModal({
                kind: "100",
                usedPct: 100,
                resetsAt: resetIso,
                currentPlanId: plan,
              });
            } else if (pct >= 80 && plan !== "max") {
              const ackKey = `lit_q80_${resetIso ?? "win"}`;
              if (!localStorage.getItem(ackKey)) {
                localStorage.setItem(ackKey, "1");
                setQuotaModal({
                  kind: "80",
                  usedPct: pct,
                  resetsAt: resetIso,
                  currentPlanId: plan,
                });
              }
            }
          }
        }
      } catch {
        setBanner("Could not reach Logic Super Intelligence. Please refresh and try again.");
      }
    })();
    void loadConvos();
    void loadSidebarProjects();
    const cont = new URLSearchParams(window.location.search).get("continue");
    if (cont) {
      void (async () => {
        try {
          const res = await fetch("/api/logic/continue-share", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: cont }) });
          if (res.ok) {
            const { conversationId } = (await res.json()) as { conversationId: string };
            await loadConvos();
            void openChat(conversationId);
          } else setBanner("This shared chat is no longer available.");
        } catch {
          setBanner("Could not open this shared chat.");
        }
      })();
    }
    try {
      const sb = localStorage.getItem("logic:sidebar");
      if (sb === "closed") setSidebarOpen(false);
      if (!initialConversationId) {
        const handed = sessionStorage.getItem("logic:handoff");
        if (handed) {
          sessionStorage.removeItem("logic:handoff");
          setDraft(handed.slice(0, LOGIC_AI.maxMessageChars));
          setHandoff(true);
        } else {
          void readDraft("new").then((d) => {
            if (d) setDraft((cur) => cur || d);
          });
        }
      }
    } catch {
      /* storage blocked */
    }
  }, [initialConversationId, loadConvos, openChat, setThemeMode]);


  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/logic/session", { cache: "no-store" });
      if (res.ok) {
        const s = (await res.json()) as Session;
        setSession(s);
        return s;
      }
    } catch {
      /* ignore transient refresh failure */
    }
    return null;
  }, []);

  // Zero-reload Supabase Realtime plan unlock when payment webhook or return API activates a plan
  useEffect(() => {
    if (!session?.userId) return;
    const supabase = getClientSupabase();
    const channel = supabase
      .channel(`plan-unlock-${session.userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "logic_plan_subscriptions",
          filter: `user_id=eq.${session.userId}`,
        },
        (payload) => {
          const row = (payload.new ?? {}) as { expires_at?: string | null; plan_id?: string };
          const active = row.expires_at ? new Date(row.expires_at).getTime() > Date.now() : false;
          if (active && row.plan_id) {
            void refreshSession().then((s) => {
              if (s) {
                setQuotaModal(null);
                setCelebrate(row.plan_id ?? null);
              }
            });
          }
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [session?.userId, refreshSession]);

  useEffect(() => {
    const draftKey = activeId ?? "new";
    const t = setTimeout(() => {
      void writeDraft(draftKey, draft);
    }, 300);
    return () => clearTimeout(t);
  }, [draft, activeId]);

  // Load an existing conversation.
  useEffect(() => {
    if (!initialConversationId) return;
    let active = true;
    void (async () => {
      try {
        const res = await fetch(`/api/logic/conversations/${initialConversationId}`, { cache: "no-store" });
        if (!active) return;
        if (!res.ok) {
          setBanner("This conversation could not be found.");
          setActiveId(null);
          window.history.replaceState(null, "", "/logic/new");
        } else {
          const json = (await res.json()) as { conversation?: { project_id?: string | null }; messages: Msg[] };
          setMessages(json.messages ?? []);
          const nextPid = json.conversation?.project_id ?? null;
          setProjectId(nextPid);
          if (nextPid) {
            setExpandedProjects((prev) => ({ ...prev, [nextPid]: true }));
          }
        }
      } catch {
        if (active) setBanner("Could not load this conversation right now.");
      } finally {
        if (active) setLoadingChat(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialConversationId]);

  // Well-being break reminder.
  useEffect(() => {
    const mins = session?.wellbeing.breakReminderMinutes;
    if (!mins) return;
    const t = setTimeout(() => setBreakNote(true), mins * 60_000);
    return () => clearTimeout(t);
  }, [session?.wellbeing.breakReminderMinutes]);

  // Keep the newest text in view unless the reader scrolled up.
  useEffect(() => {
    const el = scrollRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  // Auto-size the composer.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [draft]);

  const toggleSidebar = useCallback(() => {
    triggerSensory("menu_toggle");
    setSidebarOpen((v) => {
      try {
        localStorage.setItem("logic:sidebar", v ? "closed" : "open");
      } catch {
        /* ignore */
      }
      return !v;
    });
  }, []);

  const newChat = useCallback(() => {
    triggerSensory("new_chat");
    nextView();
    setLoadingChat(false);
    setHitlPending(null);
    setActiveId(null);
    setMessages([]);
    setBanner(null);
    setDrawer(false);
    setView("chat");
    setProjectId(null);
    setProject(null);
    window.history.pushState(null, "", "/logic/new");
    setTimeout(() => inputRef.current?.focus(), 30);
  }, [nextView]);

  // Desktop & TV keyboard shortcuts: Cmd/Ctrl + B (sidebar), Cmd/Ctrl + N (new chat)
  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const k = e.key.toLowerCase();
      if (k === "b") {
        e.preventDefault();
        toggleSidebar();
      } else if (k === "n") {
        e.preventDefault();
        newChat();
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, [newChat, toggleSidebar]);

  const openProjects = () => {
    nextView();
    setLoadingChat(false);
    setDrawer(false);
    setActiveId(null);
    setMessages([]);
    setView("projects");
    setProjectId(null);
    setProject(null);
    window.history.pushState(null, "", "/logic/projects");
  };

  const openProject = (id: string) => {
    nextView();
    setLoadingChat(false);
    setDrawer(false);
    setActiveId(null);
    setMessages([]);
    setProject(null);
    setView("project");
    setProjectId(id);
    setExpandedProjects((prev) => ({ ...prev, [id]: true }));
    window.history.pushState(null, "", `/logic/project/${id}`);
    setTimeout(() => inputRef.current?.focus(), 140);
  };

  // Browser back/forward between chats and projects.
  useEffect(() => {
    const onPop = () => {
      const path = window.location.pathname;
      const m = /^\/logic\/chat\/([0-9a-f-]{36})/.exec(path);
      const p = /^\/logic\/project\/([0-9a-f-]{36})/.exec(path);
      nextView();
      setLoadingChat(false);
      if (m) void openChat(m[1]);
      else if (p) {
        setActiveId(null);
        setMessages([]);
        setProject(null);
        setView("project");
        setProjectId(p[1]);
      } else if (path.startsWith("/logic/projects")) {
        setActiveId(null);
        setMessages([]);
        setProjectId(null);
        setProject(null);
        setView("projects");
      } else {
        setActiveId(null);
        setMessages([]);
        setView("chat");
        setProjectId(null);
        setProject(null);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [openChat, nextView]);

  const send = async (text: string, opts: { regenerate?: boolean; editIndex?: number } = {}) => {
    const ready = files.filter((f) => f.state === "ready" && f.ref);
    const message = text.trim() || (ready.length ? `Please read the attached file${ready.length > 1 ? "s" : ""}.` : "");
    if (!message || streaming) return;
    const previousMessages = messages;
    if (files.some((f) => f.state === "uploading")) {
      setFileNote("Please wait: your files are still uploading.");
      return;
    }
    if (files.some((f) => f.state === "error")) {
      setFileNote("One of your attached files failed to upload. Remove it or tap retry before sending.");
      return;
    }
    // A question that failed before it was saved is sent again with its files.
    const resend = !!opts.regenerate && !!messages[messages.length - 1]?.error && !messages[messages.length - 2]?.id;
    const attachments = (opts.regenerate && !resend) || typeof opts.editIndex === "number" ? [] : ready.map((f) => f.ref!);
    const attachMeta = ready.map((f) => ({ name: f.name, size: f.size }));
    if (attachments.length) setFiles([]);
    setFileNote(null);
    setPlusOpen(false);
    setBanner(null);
    setHandoff(false);
    setHitlPending(null);
    setKillSwitchMsg(null);
    stickRef.current = true;
    const activeMode = mode;
    // Editing a sent message: keep everything before it and send the new text in its place.
    const editing = typeof opts.editIndex === "number" ? messages[opts.editIndex] : undefined;
    const before = editing ? messages.slice(0, opts.editIndex) : messages;
    const history = before.filter((m) => !m.error && !m.pending).map((m) => ({ role: m.role, content: m.content }));
    const startInProject = !activeId && view === "project" ? projectId : null;
    if (startInProject) setView("chat");
    setMessages((prev) => {
      const base = editing
        ? [...prev.slice(0, opts.editIndex), { role: "user" as const, content: message }]
        : opts.regenerate
          ? prev.slice(0, prev.length - (prev[prev.length - 1]?.role === "assistant" ? 1 : 0))
          : [...prev, { role: "user" as const, content: message, attachments: attachments.length ? attachMeta : null }];
      return [...base, { role: "assistant", content: "", pending: true, mode: activeMode }];
    });
    if (!opts.regenerate) setDraft("");
    setStreaming(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const ticket = currentView();
    const patchLast = (fn: (m: Msg) => Msg) => ticket === currentView() && setMessages((prev) => (prev.length ? [...prev.slice(0, -1), fn(prev[prev.length - 1])] : prev));
    try {
      const res = await fetch("/api/logic/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          conversationId: activeId,
          message,
          provider: choice.provider,
          model: choice.model,
          regenerate: !!opts.regenerate,
          projectId: startInProject,
          editFrom: editing?.id ?? null,
          history: session?.saveHistory === false ? (opts.regenerate ? history.slice(0, -1) : history) : undefined,
          modelId,
          assistantId,
          mode,
          contextWindow,
          attachments,
        }),
      });
      if (!res.ok || !res.body) {
        const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string; resetsAt?: string; killSwitch?: boolean };
        if (ticket !== currentView()) return;
        // Nothing was sent: give the files back so they are not lost.
        if (attachments.length) setFiles(ready);
        if (body.code === "rate_limit") {
          setMessages(previousMessages);
          if (!opts.regenerate) setDraft((current) => current || message);
          return;
        }
        if (body.code === "upgrade") {
          setModelId("swift");
          openWebsitePlans("pro");
        }
        const err = body.error ?? "Something went wrong. Please try again.";
        if (body.killSwitch) setKillSwitchMsg(err);
        if (body.code === "quota") {
          // Preserve drafted prompt in composer on 100% hard limit so nothing typed is lost
          if (!opts.regenerate) setDraft((cur) => cur || message);
          const resetsAt = body.resetsAt ?? session?.usage?.sessionResetsAt ?? null;
          setSession((s) => (s && resetsAt ? { ...s, usage: { ...s.usage, blocked: { kind: /weekly/.test(err) ? "week" : "session", resetsAt } } } : s));
          setQuotaModal({
            kind: "100",
            usedPct: 100,
            resetsAt,
            currentPlanId: (session?.usage?.planId ?? "included") as LogicPlanId,
          });
        }
        patchLast((m) => ({ ...m, pending: false, error: err }));
        return;
      }
      for await (const ev of readEvents(res)) {
        if (ticket !== currentView()) break;
        if (ev.type === "meta") {
          const cid = ev.conversationId as string | null;
          if (cid && cid !== activeId) {
            setActiveId(cid);
            window.history.replaceState(null, "", `/logic/chat/${cid}`);
          }
          if (ev.hitl && typeof ev.hitl === "object") {
            const h = ev.hitl as { action?: string; question?: string; parametersSummary?: string; expiresAt?: string };
            if (h.action && h.question) {
              setHitlPending({
                action: h.action,
                question: h.question,
                parametersSummary: h.parametersSummary ?? "",
                expiresAt: h.expiresAt ?? "",
              });
            }
          }
          if (typeof ev.sessionPercent === "number")
            setSession((s) => (s ? { ...s, usage: { ...s.usage, sessionPercent: ev.sessionPercent as number, weekPercent: typeof ev.weekPercent === "number" ? (ev.weekPercent as number) : s.usage.weekPercent } } : s));
          const uid = ev.userMessageId as string | null | undefined;
          // Remember the id of the message just sent, so it can be edited later.
          if (uid) setMessages((prev) => {
            const i = prev.length - 2;
            return i >= 0 && prev[i].role === "user" ? prev.map((m, j) => (j === i ? { ...m, id: uid } : m)) : prev;
          });
        } else if (ev.type === "status") {
          patchLast((m) => ({ ...m, status: String(ev.text) }));
        } else if (ev.type === "delta") {
          triggerSensory("stream_tick");
          patchLast((m) => ({ ...m, pending: false, content: m.content + String(ev.text) }));
        } else if (ev.type === "done") {
          if (startInProject || projectId) {
            void loadSidebarProjects();
          }
          const evQuota = ev.quota as {
            sessionPercent?: number;
            weekPercent?: number;
            sessionPct?: number;
            weekPct?: number;
            resetsAt?: string | null;
            planId?: string;
          } | undefined;
          const rawSPct = evQuota?.sessionPercent ?? evQuota?.sessionPct;
          const rawWPct = evQuota?.weekPercent ?? evQuota?.weekPct;
          if (evQuota && typeof rawSPct === "number") {
            const sPct = rawSPct;
            const wPct = typeof rawWPct === "number" ? rawWPct : sPct;
            setSession((s) =>
              s
                ? {
                    ...s,
                    usage: {
                      ...s.usage,
                      sessionPercent: sPct,
                      weekPercent: wPct,
                    },
                  }
                : s,
            );
            const topPct = Math.max(sPct, wPct);
            const activePlan = (evQuota.planId ?? session?.usage?.planId ?? "included") as LogicPlanId;
            if (
              activePlan !== "max" &&
              topPct >= 80 &&
              topPct < 100
            ) {
              const ackKey = `lit_q80_${evQuota.resetsAt ?? "win"}`;
              if (!localStorage.getItem(ackKey)) {
                localStorage.setItem(ackKey, "1");
                setQuotaModal({
                  kind: "80",
                  usedPct: topPct,
                  resetsAt: evQuota.resetsAt ?? null,
                  currentPlanId: activePlan,
                });
              }
            }
          }
          patchLast((m) => ({
            ...m,
            pending: false,
            status: "",
            id: (ev.messageId as string | null) ?? null,
            model: (ev.model as string) ?? null,
            sources: (ev.sources as MsgSource[] | undefined) ?? null,
            trace: (ev.trace as string[] | undefined) ?? null,
            created_at: (ev.createdAt as string | undefined) ?? new Date().toISOString(),
          }));
        } else if (ev.type === "error") {
          triggerSensory("error");
          patchLast((m) => ({ ...m, pending: false, error: String(ev.error) }));
        }
      }
    } catch {
      if (ctrl.signal.aborted) patchLast((m) => ({ ...m, pending: false, error: m.content ? undefined : "Stopped." }));
      else
        patchLast((m) => ({
          ...m,
          pending: false,
          error:
            typeof navigator !== "undefined" && !navigator.onLine
              ? "You're offline. Check your internet connection, then press Retry."
              : "Network problem: the connection dropped. Check your internet and press Retry.",
        }));
    } finally {
      if (abortRef.current === ctrl) {
        abortRef.current = null;
        setStreaming(false);
      }
      void loadConvos();
    }
  };

  const retry = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (lastUser) void send(lastUser.content, { regenerate: true });
  };

  const setFeedback = (index: number, value: 1 | -1 | null) => setMessages((prev) => prev.map((m, i) => (i === index ? { ...m, feedback: value } : m)));

  const addFiles = async (list: File[]) => {
    setFileNote(null);
    const room = ATTACH.maxFiles - files.length;
    if (room <= 0) return setFileNote(`You can attach up to ${ATTACH.maxFiles} files per message.`);
    const accepted: PendingFile[] = [];
    for (const rawFile of list.slice(0, room)) {
      const prepared = await prepareAttachmentFile(rawFile);
      if (prepared.error) {
        setFileNote(prepared.error);
        continue;
      }
      const f = prepared.file;
      const bad = checkAttachment(f.name, f.size, f.type);
      if (bad) {
        setFileNote(bad);
        continue;
      }
      const image = /^image\//.test(f.type) || /\.(png|jpe?g|webp)$/i.test(f.name);
      accepted.push({ key: `${Date.now()}-${Math.random()}`, file: f, name: f.name, size: f.size, image, state: "uploading", preview: image ? URL.createObjectURL(f) : undefined });
    }
    if (list.length > room) setFileNote(`Only ${ATTACH.maxFiles} files can be attached per message.`);
    if (!accepted.length) return;
    setFiles((prev) => [...prev, ...accepted]);
    const supabase = getClientSupabase();
    const uploadOne = async (pf: PendingFile) => {
      try {
        const resolvedType = attachmentType(pf.name)?.mime ?? (pf.file.type || "application/octet-stream");
        let uploadedRef: AttachmentRef | null = null;
        try {
          const res = await fetch("/api/logic/upload-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: pf.name, size: pf.size, type: resolvedType }) });
          const body = (await res.json().catch(() => ({}))) as { path?: string; token?: string; error?: string };
          if (res.ok && body.path && body.token) {
            const { error } = await supabase.storage.from(ATTACH.bucket).uploadToSignedUrl(body.path, body.token, pf.file, { contentType: resolvedType });
            if (!error) uploadedRef = { path: body.path, name: pf.name, size: pf.size };
          }
        } catch {
          /* Fall through to direct server proxy upload below */
        }
        // Fallback for corporate networks/proxies blocking signed-URL PUT or when direct upload fails (<= 4 MB).
        if (!uploadedRef && pf.file.size <= 4 * 1024 * 1024) {
          const form = new FormData();
          form.append("file", pf.file);
          const upRes = await fetch("/api/logic/upload", { method: "POST", body: form });
          const upBody = (await upRes.json().catch(() => ({}))) as { path?: string; name?: string; size?: number; error?: string };
          if (!upRes.ok || !upBody.path) throw new Error(upBody.error ?? "Upload failed");
          uploadedRef = { path: upBody.path, name: upBody.name ?? pf.name, size: upBody.size ?? pf.size };
        }
        if (!uploadedRef) throw new Error("Could not upload file. Please check your connection and try again.");
        setFiles((prev) => prev.map((x) => (x.key === pf.key ? { ...x, state: "ready", ref: uploadedRef!, error: undefined } : x)));
      } catch (e) {
        const msg = errorText(e, "Upload failed");
        setFileNote(`Could not upload "${pf.name}": ${msg}`);
        setFiles((prev) => prev.map((x) => (x.key === pf.key ? { ...x, state: "error", error: msg } : x)));
      }
    };
    await Promise.all(accepted.map(uploadOne));
  };

  const removeFile = (key: string) => {
    setFiles((prev) => prev.filter((f) => f.key !== key));
    setFileNote(null);
  };

  const onVoiceText = useCallback((t: string) => setDraft(t.slice(0, LOGIC_AI.maxMessageChars)), []);

  const chooseModel = (m: LogicModelId) => {
    setModelId(m);
    try {
      localStorage.setItem("logic:model", m);
    } catch {
      /* ignore */
    }
  };

  const finishCelebration = () => {
    const plan = celebrate;
    setCelebrate(null);
    if (!plan || !session) return;
    const key = `${plan}:${(session.usage.until ?? "").slice(0, 10)}`;
    void fetch("/api/logic/prefs", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planCelebrated: key }) });
    if (plan !== "plus") chooseModel("apex");
  };

  const answerImprove = (yes: boolean) => {
    setAskImprove(false);
    // The answer is a decision about people's own data. If it was not saved, the question is shown again.
    void sendChange("/api/logic/prefs", "PATCH", { improveModel: yes, improveAskedAt: new Date().toISOString() }).then((saved) => { if (!saved) setAskImprove(true); });
  };

  const toggleMemory = (on: boolean) => {
    setMemoryOn(on);
    void sendChange("/api/logic/prefs", "PATCH", { memoryEnabled: on }).then((saved) => { if (!saved) setMemoryOn(!on); });
  };

  // PlusSheet manages its own portaled outside-click and Escape listeners cleanly.
  // Pressing Escape twice quickly aborts active streaming for instant steering.
  useEffect(() => {
    if (!streaming) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const now = Date.now();
      if (now - lastEscRef.current < 480) {
        lastEscRef.current = 0;
        abortRef.current?.abort();
        requestAnimationFrame(() => inputRef.current?.focus());
      } else {
        lastEscRef.current = now;
      }
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [streaming]);

  const rename = async () => {
    if (!renaming) return;
    const title = renaming.title.trim().slice(0, 120);
    setRenaming(null);
    if (!title) return;
    setConvos((c) => c.map((x) => (x.id === renaming.id ? { ...x, title } : x)));
    const res = await fetch(`/api/logic/conversations/${renaming.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title }) }).catch(() => null);
    if (!res?.ok) {
      setBanner("Could not rename this chat. Please try again.");
      void loadConvos();
    }
  };

  const remove = async (id: string) => {
    setConfirmDelete(null);
    setMenuFor(null);
    setConvos((c) => c.filter((x) => x.id !== id));
    const res = await fetch(`/api/logic/conversations/${id}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      setBanner("Could not delete this chat. Please try again.");
      void loadConvos();
      return;
    }
    if (id === activeId) newChat();
  };

  const usage = session?.usage;
  const usingLit = choice.provider === "lit";
  const blockedUntil = usage?.blocked && new Date(usage.blocked.resetsAt).getTime() > Date.now() ? usage.blocked : null;
  const limitReached = !!blockedUntil && usingLit;
  const resetText = blockedUntil
    ? new Date(blockedUntil.resetsAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", hour: "numeric", minute: "2-digit" })
    : "";
  const textSize = session?.appearance.textSize === "sm" ? "text-[13.5px]" : session?.appearance.textSize === "lg" ? "text-[18px]" : "text-[15.5px]";
  const gap = session?.appearance.density === "compact" ? "gap-5" : "gap-8";
  const empty = !activeId && messages.length === 0;
  const lastAssistant = messages.length - 1;

  const groups = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const out: { label: string; items: Convo[] }[] = [];
    const push = (label: string, c: Convo) => {
      const g = out.find((x) => x.label === label);
      if (g) g.items.push(c);
      else out.push({ label, items: [c] });
    };
    for (const c of convos) {
      const d = new Date(c.updated_at);
      const days = Math.floor((today.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86_400_000);
      push(days <= 0 ? "Today" : days === 1 ? "Yesterday" : days <= 7 ? "Previous 7 days" : days <= 30 ? "Previous 30 days" : "Older", c);
    }
    return out;
  }, [convos]);

  // ── Sidebar (Liquid Glass Interior + Full-Screen on Mobile/Tablet + Collapsible Rail on Desktop/TV) ──
  const sidebar = (
    <div className="lit-liquid-surface flex h-full w-full flex-col rounded-none border-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] lg:rounded-2xl lg:border">
      {inDesktop ? (
        <div
          data-tauri-drag-region=""
          className="flex h-10 shrink-0 items-center justify-end pl-[76px] pr-2.5"
        >
          <button
            type="button"
            onClick={() => {
              if (drawer) {
                triggerSensory("drawer_close");
                setDrawer(false);
              } else toggleSidebar();
            }}
            className="lit-liquid-circle grid h-8 w-8 place-items-center rounded-full text-[var(--lit-navy)]"
            aria-label={drawer ? "Close menu" : "Collapse sidebar"}
          >
            {drawer ? <X className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>
      ) : null}
      <div className={`flex items-center justify-between gap-2 px-3.5 ${inDesktop ? "pt-1 pb-2.5" : "pt-3.5 pb-2.5"}`}>
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-xl px-1 py-1" aria-label="Logic Super Intelligence — Logic Intelligence Technologies home">
          <Image src="/images/logos/products/logic-voice.webp" alt="" width={30} height={30} className="h-7 w-7 shrink-0 rounded-full object-cover" />
          <span className="min-w-0 truncate text-[14.5px] font-bold tracking-tight text-[var(--lit-navy,#0B2545)]">Logic Super Intelligence</span>
        </Link>
        {!inDesktop ? (
          <button
            type="button"
            onClick={() => {
              if (drawer) {
                triggerSensory("drawer_close");
                setDrawer(false);
              } else toggleSidebar();
            }}
            className="lit-liquid-circle grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--lit-navy)] lg:h-9 lg:w-9"
            aria-label={drawer ? "Close menu" : "Collapse sidebar"}
          >
            {drawer ? <X className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[17px] w-[17px]" />}
          </button>
        ) : null}
      </div>
      <div className="lit-liquid-inner mx-3 space-y-1 rounded-2xl p-1.5">
        <button type="button" onClick={newChat} className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-semibold text-[var(--lit-navy)] transition hover:bg-white/60 dark:hover:bg-white/10">
          <SquarePen className="h-[18px] w-[18px] text-[var(--lit-blue)]" /> New chat
        </button>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              triggerSensory("row_select");
              openProjects();
            }}
            aria-current={view !== "chat" ? "page" : undefined}
            className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13.5px] font-medium text-[var(--lit-ink)] transition hover:bg-white/60 dark:hover:bg-white/10 ${view !== "chat" ? "lit-liquid-surface" : ""}`}
          >
            <FolderOpen className="h-[18px] w-[18px] shrink-0 text-[var(--lit-text-muted)]" />
            <span className="truncate">Projects</span>
          </button>
          <button
            type="button"
            onClick={() => {
              triggerSensory("menu_toggle");
              setProjectCreateOpen(true);
            }}
            aria-label="New project"
            title="New project"
            className="lit-liquid-circle grid h-8 w-8 shrink-0 place-items-center rounded-full text-[var(--lit-navy)]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
      <nav aria-label="Projects and chats" className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        {sidebarProjects.length > 0 ? (
          <div className="lit-liquid-inner mb-3 rounded-2xl p-1.5">
            <div className="flex items-center justify-between px-2.5 pb-1 pt-0.5">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--lit-text-muted)]">Projects</p>
              <button
                type="button"
                onClick={() => {
                  triggerSensory("menu_toggle");
                  setProjectCreateOpen(true);
                }}
                className="text-[10.5px] font-semibold text-[#1565C0] hover:underline dark:text-sky-300"
              >
                + New
              </button>
            </div>
            <div className="space-y-0.5">
              {sidebarProjects.map((p) => {
                const nestedChats = convos.filter((c) => c.project_id === p.id);
                const expanded = Boolean(expandedProjects[p.id] || projectId === p.id);
                const activeProj = view === "project" && projectId === p.id;
                return (
                  <div key={p.id}>
                    <div className={`flex items-center gap-1 rounded-xl transition ${activeProj ? "lit-liquid-surface" : "hover:bg-white/50 dark:hover:bg-white/5"}`}>
                      <button
                        type="button"
                        onClick={() => {
                          triggerSensory("row_select");
                          setExpandedProjects((prev) => ({ ...prev, [p.id]: !expanded }));
                        }}
                        aria-label={expanded ? `Collapse ${p.name}` : `Expand ${p.name}`}
                        className="grid h-7 w-6 shrink-0 place-items-center rounded-lg text-[var(--lit-text-muted)] hover:text-[var(--lit-navy)]"
                      >
                        {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          triggerSensory("row_select");
                          openProject(p.id);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pr-2 text-left text-[13px] font-semibold text-[var(--lit-ink)]"
                        title={p.name}
                      >
                        <ProjectBadgeIcon icon={p.icon} className="h-3.5 w-3.5 shrink-0 text-[#1565C0] dark:text-sky-300" />
                        <span className="min-w-0 flex-1 truncate">{p.name}</span>
                        <span className="shrink-0 text-[10.5px] font-medium text-[var(--lit-text-muted)]">
                          {nestedChats.length || p.chats || 0}
                        </span>
                      </button>
                    </div>
                    {expanded && nestedChats.length > 0 ? (
                      <div className="ml-4 mt-0.5 space-y-0.5 border-l border-black/10 pl-2 dark:border-white/15">
                        {nestedChats.map((nc) => (
                          <button
                            key={nc.id}
                            type="button"
                            onClick={() => void openChat(nc.id)}
                            className={`flex w-full items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-[12px] transition ${
                              nc.id === activeId
                                ? "lit-liquid-surface font-semibold text-[var(--lit-navy)]"
                                : "text-[var(--lit-ink)]/85 hover:bg-white/50 dark:hover:bg-white/5"
                            }`}
                            title={nc.title}
                          >
                            <MessageSquare className="h-3 w-3 shrink-0 text-[var(--lit-text-muted)]" />
                            <span className="min-w-0 flex-1 truncate">{nc.title}</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
        {groups.length === 0 ? (
          <p className="px-2.5 py-2 text-[12.5px] text-[var(--lit-text-muted)]">{session?.saveHistory === false ? "Chat history is off in Settings › Privacy." : "Your chats will appear here."}</p>
        ) : (
          groups.map((g) => {
            const recentItems = g.items.filter((c) => !c.project_id || !sidebarProjects.some((p) => p.id === c.project_id));
            if (recentItems.length === 0) return null;
            return (
            <div key={g.label} className="lit-liquid-inner mb-3 rounded-2xl p-1.5">
              <p className="px-2.5 pb-1 pt-0.5 text-[10.5px] font-bold uppercase tracking-wider text-[var(--lit-text-muted)]">{g.label}</p>
              {recentItems.map((c) => (
                <div key={c.id} className={`group relative flex items-center rounded-xl transition ${c.id === activeId ? "lit-liquid-surface" : "hover:bg-white/50 dark:hover:bg-white/5"}`}>
                  {renaming?.id === c.id ? (
                    <input
                      autoFocus
                      value={renaming.title}
                      onChange={(e) => setRenaming({ id: c.id, title: e.target.value })}
                      onBlur={() => void rename()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") void rename();
                        if (e.key === "Escape") setRenaming(null);
                      }}
                      maxLength={120}
                      className="m-1 w-full rounded-md border border-[var(--lit-blue)] bg-white px-2 py-1 text-[13px] outline-none"
                      aria-label="Chat title"
                    />
                  ) : (
                    <button type="button" onClick={() => void openChat(c.id)} className="min-w-0 flex-1 truncate px-2.5 py-2 text-left text-[13px] text-[var(--lit-ink)]" title={c.title}>
                      {c.title}
                    </button>
                  )}
                  {renaming?.id !== c.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuFor(menuFor === c.id ? null : c.id);
                        setMoveMenuFor(null);
                        setConfirmDelete(null);
                      }}
                      className={`mr-1 grid h-7 w-7 shrink-0 place-items-center rounded-md text-[var(--lit-text-muted)] hover:bg-[var(--lit-cloud)] hover:text-[var(--lit-navy)] ${menuFor === c.id || c.id === activeId ? "opacity-100" : "opacity-100 lg:opacity-0 lg:group-hover:opacity-100"}`}
                      aria-label={`Options for ${c.title}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  ) : null}
                  {menuFor === c.id ? (
                    <div className="lit-popover absolute right-1 top-[calc(100%+2px)] z-30 w-48 rounded-xl p-1">
                      {confirmDelete === c.id ? (
                        <div className="p-1.5">
                          <p className="px-1 pb-2 text-[12px] text-[var(--lit-ink)]">Delete this chat?</p>
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => void remove(c.id)} className="flex-1 rounded-md bg-red-600 px-2 py-1.5 text-[12px] font-semibold text-white hover:bg-red-700">Delete</button>
                            <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 rounded-md border border-[var(--lit-border-light)] px-2 py-1.5 text-[12px] font-semibold">Cancel</button>
                          </div>
                        </div>
                      ) : moveMenuFor === c.id ? (
                        <div className="p-1">
                          <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--lit-text-muted)]">Move to project</p>
                          {sidebarProjects.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                setMenuFor(null);
                                setMoveMenuFor(null);
                                setProjectCreateOpen(true);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[12px] font-semibold text-[#1565C0] hover:bg-[var(--lit-cloud)]"
                            >
                              <Plus className="h-3.5 w-3.5" /> New project
                            </button>
                          ) : (
                            <div className="max-h-40 space-y-0.5 overflow-y-auto">
                              {sidebarProjects.map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => void moveChatToProject(c.id, p.id)}
                                  className="flex w-full items-center gap-2 truncate rounded-lg px-2 py-1.5 text-left text-[12.5px] hover:bg-[var(--lit-cloud)]"
                                >
                                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#1565C0] dark:text-sky-300" />
                                  <span className="truncate">{p.name}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <button type="button" onClick={() => { setRenaming({ id: c.id, title: c.title }); setMenuFor(null); }} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] hover:bg-[var(--lit-cloud)]">
                            <Pencil className="h-3.5 w-3.5" /> Rename
                          </button>
                          <button type="button" onClick={() => setMoveMenuFor(c.id)} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] hover:bg-[var(--lit-cloud)]">
                            <FolderInput className="h-3.5 w-3.5" /> Move to project
                          </button>
                          <button type="button" onClick={() => setConfirmDelete(c.id)} className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-[13px] text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10">
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </>
                      )}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            );
          })
        )}
      </nav>
      <div className="border-t border-[var(--lit-border-light)] p-2.5">
        {usage ? (
          usage.tier === "plan" ? (
            <button
              type="button"
              onClick={() => {
                triggerSensory("menu_toggle");
                openWebsitePlans();
              }}
              className="lit-plan-card mb-2 flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left text-[13px] font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.99]"
              title={`${usage.planName} plan — Manage on Website`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <Sparkles className="h-4 w-4 shrink-0 text-sky-300" />
                <span className="truncate">{usage.planName} plan</span>
              </span>
              <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-white/95 backdrop-blur-xs">Manage</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                triggerSensory("menu_toggle");
                openWebsitePlans();
              }}
              className="mb-2 flex w-full items-center justify-between gap-2 rounded-xl border border-[#6D4AFF]/25 bg-[#F4F1FF] px-3 py-2 text-left text-[12.5px] font-semibold text-[#4B2FD6] hover:border-[#6D4AFF]/50 dark:bg-[#6D4AFF]/15 dark:text-violet-200"
              title="Upgrade your plan"
            >
              <span className="truncate">Upgrade to Plus, Pro or Max</span>
              <span className="shrink-0 rounded-full bg-[#6D4AFF] px-2 py-0.5 text-[10.5px] font-bold text-white">Upgrade</span>
            </button>
          )
        ) : null}
        <div className="flex items-center gap-1">
          <div className="relative min-w-0 flex-1">
            <AuthNavControl sidebar />
          </div>
          <Link
            href="/settings"
            scroll={false}
            onPointerEnter={() => void prefetchSettingsBootstrap()}
            onFocus={() => void prefetchSettingsBootstrap()}
            onClick={() => {
              triggerSensory("tab_switch");
              void prefetchSettingsBootstrap();
              if (typeof window !== "undefined") {
                window.sessionStorage.setItem("lit:settings-return", window.location.pathname + window.location.search);
              }
            }}
            className="lit-liquid-circle grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--lit-navy)]"
            aria-label="Settings"
            title="Settings"
          >
            <Settings className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </div>
    </div>
  );

  // ── Upgrade prompts (like Claude): near the limit, and when it is reached ──
  const nextPlan = usage?.planId === "pro" ? { name: "Max", gain: "5× more usage" } : usage?.planId === "max" ? null : { name: "Pro", gain: "10× more usage" };
  const nearPercent = usage ? Math.max(usage.sessionPercent, usage.weekPercent) : 0;
  const upgradeNudge = limitReached ? (
    <div className="mb-3 flex flex-col items-start gap-3 rounded-2xl border border-[#6D4AFF]/25 bg-[#F4F1FF] px-4 py-3 sm:flex-row sm:items-center">
      <p className="min-w-0 flex-1 text-[13.5px] leading-snug text-[var(--lit-ink)]">
        <strong className="font-semibold">You&apos;ve reached your {blockedUntil?.kind === "week" ? "weekly" : "session"} limit.</strong> It resets {resetText} IST.
        {nextPlan ? ` Upgrade to ${nextPlan.name} for ${nextPlan.gain} and keep chatting.` : ""}
      </p>
      {nextPlan ? (
        <button
          type="button"
          onClick={() => {
            triggerSensory("menu_toggle");
            openWebsitePlans(nextPlan.name === "Max" ? "max" : "pro");
          }}
          className="lit-btn-pay !h-9 !min-h-0 shrink-0 whitespace-nowrap !px-4 !text-[13px]"
        >
          Upgrade to {nextPlan.name}
        </button>
      ) : null}
    </div>
  ) : usage && nextPlan && nearPercent >= 80 ? (
    <p className="mb-2 text-center text-[12.5px] text-[var(--lit-text-muted)]">
      You&apos;ve used {nearPercent}% of your {usage.weekPercent >= usage.sessionPercent ? "weekly" : "session"} limit.{" "}
      <button
        type="button"
        onClick={() => {
          triggerSensory("menu_toggle");
          openWebsitePlans(nextPlan.name === "Max" ? "max" : "pro");
        }}
        className="font-semibold text-[#6D4AFF] hover:underline"
      >
        Upgrade to {nextPlan.name}
      </button>{" "}
      for {nextPlan.gain}.
    </p>
  ) : usage && nearPercent >= 50 ? (
    <p className="mb-2 text-center text-[12px] text-[var(--lit-text-muted)]">
      Checkpoint: {nearPercent}% of your {usage.weekPercent >= usage.sessionPercent ? "weekly" : "session"} quota used.
    </p>
  ) : null;

  const planId = (usage?.planId ?? "included") as LogicPlanId;
  const proFeatures = canUseModel(planId, "apex");
  const modeLabel = mode === "deep" ? "Deep Research" : mode === "guided" ? "Guided Learning" : mode === "canvas" ? "Canvas" : null;
  const uploading = files.some((f) => f.state === "uploading");
  const hasFileError = files.some((f) => f.state === "error");
  const canSend = (!!draft.trim() || files.some((f) => f.state === "ready")) && !limitReached && !uploading && !hasFileError;

  // ── Composer: floating frosted pill ──
  const composer = (
    <div className="w-full">
      {killSwitchMsg ? (
        <div role="alert" className="mb-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-950">
          <p className="font-semibold">AI Service Paused — Human Support Active</p>
          <p className="mt-0.5 text-[12.5px]">{killSwitchMsg}</p>
          <div className="mt-2 flex flex-wrap gap-3 text-[12.5px] font-semibold">
            <Link href="/support" className="text-[#1565C0] underline">Open Support Ticket</Link>
            <Link href="/contact" className="text-[#1565C0] underline">Contact Us</Link>
          </div>
        </div>
      ) : null}
      {hitlPending && !streaming ? (
        <div role="region" aria-label="Confirm action" className="mb-3 rounded-2xl border border-[#1565C0]/30 bg-sky-50/90 px-4 py-3 text-[13px] text-[var(--lit-ink)]">
          <p className="font-semibold text-[#0B2545]">Read-Back Approval Required ({hitlPending.action})</p>
          <p className="mt-1 text-[12.5px] text-[var(--lit-text-muted)]">{hitlPending.parametersSummary || hitlPending.question}</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" onClick={() => { setHitlPending(null); void send("Confirm"); }} className="rounded-full bg-[#1565C0] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#0D47A1]">
              Approve &amp; Go
            </button>
            <button type="button" onClick={() => { setHitlPending(null); void send("Cancel"); }} className="rounded-full bg-white px-4 py-1.5 text-[12.5px] font-semibold text-[var(--lit-ink)] ring-1 ring-black/15 hover:bg-black/[0.04]">
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {handoff ? <p className="mb-2 text-center text-[12px] text-[var(--lit-text-muted)]">Your question from the website chat is ready to send.</p> : null}
      {upgradeNudge}
      {askImprove && !messages.length ? (
        <div role="region" aria-label="Help improve Logic Super Intelligence" className="lit-fade mb-3 rounded-[22px] border border-sky-200 bg-sky-50/80 px-4 py-3 text-[13.5px] text-[var(--lit-ink)]">
          <p className="font-semibold">Help improve Logic Super Intelligence?</p>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-[var(--lit-text-muted)]">
            Allow your chats and the text in files you attach to be used to train future Logic models. Emails, phone numbers and keys are masked. You can change this any time in Settings › Logic history.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button type="button" onClick={() => answerImprove(true)} className="rounded-full bg-[#0EA5E9] px-4 py-1.5 text-[13px] font-semibold text-white hover:bg-[#0284C7]">Yes, help improve</button>
            <button type="button" onClick={() => answerImprove(false)} className="rounded-full bg-white px-4 py-1.5 text-[13px] font-semibold text-[var(--lit-ink)] ring-1 ring-black/10 hover:bg-black/[0.03]">Not now</button>
          </div>
        </div>
      ) : null}
      {listening ? (
        <VoiceInputBar
          lang="en-IN"
          onText={onVoiceText}
          onCancel={() => setListening(false)}
          onSend={(t) => {
            setListening(false);
            if (t.trim()) void send(t);
          }}
        />
      ) : (
        <form
          onClick={(e) => {
            const target = e.target as HTMLElement | null;
            if (target && !target.closest("button, a, select, input, label, textarea")) {
              inputRef.current?.focus();
            }
          }}
          onSubmit={(e) => {
            e.preventDefault();
            if (canSend) void send(draft);
          }}
          className="lit-glass rounded-[30px] p-2 transition-shadow focus-within:shadow-[0_0_0_1px_rgba(14,165,233,0.45),0_24px_60px_-24px_rgba(11,37,69,0.35)]"
        >
          {files.length || modeLabel ? (
            <div className="flex flex-wrap gap-2 px-2 pb-1 pt-1.5">
              {modeLabel ? (
                <button type="button" onClick={() => setMode("default")} className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1.5 text-[12.5px] font-semibold text-sky-800" aria-label={`Turn off ${modeLabel}`}>
                  {modeLabel} <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
              {files.map((f) => (
                <span key={f.key} className={`inline-flex max-w-[220px] items-center gap-2 rounded-2xl py-1.5 pl-1.5 pr-2 text-[12.5px] ${f.state === "error" ? "bg-red-50 text-red-700" : "bg-black/[0.05] text-[var(--lit-ink)]"}`} title={f.error ?? f.name}>
                  {f.preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={f.preview} alt="" className="h-8 w-8 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-sky-600">{f.image ? <ImageIcon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}</span>
                  )}
                  <span className="min-w-0 truncate">{f.state === "error" ? f.error : f.name}</span>
                  {f.state === "uploading" ? <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" /> : null}
                  <button type="button" onClick={() => removeFile(f.key)} className="grid h-5 w-5 shrink-0 place-items-center rounded-full hover:bg-black/10" aria-label={`Remove ${f.name}`}>
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}
          {/* Row 1: Clean Full-Width Prompt Input */}
          <div className="px-2 pt-1">
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value.slice(0, LOGIC_AI.maxMessageChars))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if (canSend) {
                    triggerSensory("send");
                    void send(draft);
                  }
                }
              }}
              onPaste={(e) => {
                const pasted = Array.from(e.clipboardData.files ?? []);
                if (pasted.length) {
                  e.preventDefault();
                  triggerSensory("plus_toggle");
                  void addFiles(pasted);
                }
              }}
              rows={1}
              enterKeyHint="send"
              placeholder={
                limitReached
                  ? `Limit reached. It resets ${resetText} IST.`
                  : view === "project" && project
                    ? `Ask inside ${project.name}...`
                    : "Ask Logic Super Intelligence"
              }
              aria-label="Message Logic Super Intelligence"
              className={`lit-composer-input block max-h-60 min-h-[44px] w-full appearance-none resize-none border-0 bg-transparent px-1 py-2 text-[16px] leading-relaxed text-[var(--lit-ink)] outline-none placeholder:text-[14.5px] placeholder:text-[var(--lit-text-muted)] sm:text-[15.5px] ${draft ? "" : "overflow-hidden"}`}
            />
          </div>
          {/* Row 2: Exact Reference Controls — Left (+ & Model Pill) | Right (Mic & Contrast ↑ Send) */}
          <div className="flex items-center justify-between gap-2 px-1 pb-0.5 pt-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <div className="relative shrink-0" ref={setPlusAnchor}>
                <button
                  type="button"
                  onClick={() => {
                    triggerSensory("plus_toggle");
                    setPlusOpen((v) => !v);
                  }}
                  aria-expanded={plusOpen}
                  className="lit-liquid-circle grid h-10 w-10 place-items-center rounded-full text-[var(--lit-ink)]"
                  aria-label="Add files and tools"
                >
                  <Plus className={`h-5 w-5 transition-transform duration-200 ${plusOpen ? "rotate-45" : ""}`} />
                </button>
                {plusOpen ? (
                  <PlusSheet mode={mode} onMode={setMode} onFiles={(l) => void addFiles(l)} onClose={() => setPlusOpen(false)} pro={proFeatures} memoryOn={memoryOn} onMemory={toggleMemory} anchorEl={plusAnchor} theme={resolvedTheme} />
                ) : null}
              </div>
              <ModelPicker
                value={modelId}
                onChange={chooseModel}
                planId={planId}
                theme={resolvedTheme}
                onUpgrade={(suggested) => openWebsitePlans(suggested)}
              />
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {voiceReady && !streaming ? (
                <button
                  type="button"
                  onClick={() => {
                    triggerSensory("voice_start");
                    setListening(true);
                  }}
                  className="lit-liquid-circle grid h-10 w-10 place-items-center rounded-full text-[var(--lit-ink)]"
                  aria-label="Speak your message"
                >
                  <Mic className="h-[18px] w-[18px]" />
                </button>
              ) : null}
              {streaming ? (
                <button
                  type="button"
                  onClick={() => {
                    triggerSensory("stop");
                    abortRef.current?.abort();
                  }}
                  className="lit-send-contrast grid h-10 w-10 place-items-center rounded-full hover:opacity-90"
                  aria-label="Stop"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!canSend}
                  onClick={() => {
                    if (canSend) triggerSensory("send");
                  }}
                  className="lit-send-contrast grid h-10 w-10 place-items-center rounded-full disabled:opacity-35"
                  aria-label="Send"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </form>
      )}
      {fileNote ? <p className="mt-2 text-center text-[12.5px] text-red-700" role="alert">{fileNote}</p> : null}
      {!keyboardOpen ? (
        <p className="mt-2 text-center text-[11.5px] leading-snug text-[var(--lit-text-muted)]">Logic Super Intelligence can make mistakes.</p>
      ) : null}
    </div>
  );

  return (
    <div
      data-logic-theme={resolvedTheme}
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes("Files")) {
          e.preventDefault();
          if (!dragFilesOver) setDragFilesOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setDragFilesOver(false);
      }}
      onDrop={(e) => {
        if (e.dataTransfer?.files?.length) {
          e.preventDefault();
          setDragFilesOver(false);
          void addFiles(Array.from(e.dataTransfer.files));
        }
      }}
      style={
        vvHeight
          ? { height: `${vvHeight}px`, top: `${vvOffsetTop}px`, bottom: "auto" }
          : undefined
      }
      className={`fixed inset-0 flex h-full w-full overflow-hidden bg-[var(--lit-white,#FFFFFF)] text-[var(--lit-ink,#121826)] ${resolvedTheme === "dark" ? "dark" : ""} ${dragFilesOver ? "ring-2 ring-inset ring-sky-400/80" : ""} ${session?.appearance.reduceMotion ? "[&_*]:!transition-none [&_*]:!animate-none" : ""}`}
    >
      {dragFilesOver && (
        <div className="pointer-events-none fixed inset-4 z-[90] flex items-center justify-center rounded-3xl border-2 border-dashed border-sky-400/70 bg-sky-500/10 backdrop-blur-md">
          <div className="lit-desktop-glass rounded-2xl px-6 py-4 text-center shadow-2xl">
            <p className="text-sm font-semibold text-[var(--lit-ink,#121826)]">Drop files to analyze with Logic SI</p>
            <p className="mt-1 text-xs text-[var(--lit-text-muted)]">PDF, DOCX, images, CSV, TXT &amp; code files supported</p>
          </div>
        </div>
      )}
      {/* Desktop / TV Collapsible Floating Liquid Glass Sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width,padding,opacity] duration-200 lg:block ${
          sidebarOpen ? "w-[288px] xl:w-[308px] 2xl:w-[344px] p-2 pr-0" : "w-0 overflow-hidden p-0 opacity-0"
        }`}
      >
        {sidebarOpen ? sidebar : null}
      </aside>

      {/* Mobile & Tablet 100% Full-Screen Liquid Glass Sidebar Overlay */}
      {drawer ? (
        <div
          className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Chats"
        >
          <div className="h-full w-full overflow-x-hidden backdrop-blur-2xl">{sidebar}</div>
        </div>
      ) : null}

      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar: Floating Circular Liquid Glass 3-Dash (Left) & New Chat (Right) */}
        <header
          data-tauri-drag-region={inDesktop ? "" : undefined}
          className="shrink-0 bg-transparent pt-[env(safe-area-inset-top)]"
        >
          <div className={`flex h-14 items-center justify-between gap-2 px-3 sm:px-4 ${inDesktop && !sidebarOpen ? "pl-[76px] sm:pl-[76px]" : ""}`}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerSensory("menu_toggle");
                  setDrawer(true);
                }}
                className="lit-liquid-circle grid h-11 w-11 place-items-center rounded-full text-[var(--lit-navy)] lg:hidden"
                aria-label="Open chats"
              >
                <Menu className="h-5 w-5" />
              </button>
              {!sidebarOpen ? (
                <button
                  type="button"
                  onClick={toggleSidebar}
                  className="lit-liquid-circle hidden h-11 w-11 place-items-center rounded-full text-[var(--lit-navy)] 2xl:h-12 2xl:w-12 lg:grid"
                  aria-label="Open sidebar"
                >
                  <Menu className="h-5 w-5" />
                </button>
              ) : null}
            </div>

            <p className="min-w-0 flex-1 truncate text-center text-[14px] font-semibold text-[var(--lit-navy)]">
              {activeId ? convos.find((c) => c.id === activeId)?.title ?? "" : view === "project" ? project?.name ?? "" : ""}
            </p>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={newChat}
                className="lit-liquid-circle grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--lit-navy)] 2xl:h-12 2xl:w-12"
                aria-label="New chat"
                title="New chat (Cmd/Ctrl+N)"
              >
                <SquarePen className="h-[19px] w-[19px]" />
              </button>
            </div>
          </div>
        </header>

        {view === "chat" && projectId ? (
          <div className="mx-auto mb-1 flex w-full max-w-[760px] items-center justify-center px-4 xl:max-w-[840px] 2xl:max-w-[980px]">
            <button
              type="button"
              onClick={() => openProject(projectId)}
              className="lit-liquid-inner inline-flex max-w-full items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-[#1565C0] transition hover:opacity-85 dark:text-sky-300"
            >
              <FolderOpen className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {project?.name || sidebarProjects.find((p) => p.id === projectId)?.name || "Project Workspace"}
              </span>
            </button>
          </div>
        ) : null}

        {banner || breakNote ? (
          <div className="mx-auto mb-2 flex w-full max-w-[760px] items-start gap-2 px-4 xl:max-w-[840px] 2xl:max-w-[980px]">
            <p role="status" className="flex-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
              {banner ?? `You've been chatting for ${session?.wellbeing.breakReminderMinutes} minutes. A short break might help.`}
            </p>
            <button type="button" onClick={() => { setBanner(null); setBreakNote(false); }} className="lit-liquid-circle grid h-9 w-9 shrink-0 place-items-center rounded-full text-[var(--lit-text-muted)]" aria-label="Dismiss">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {view === "projects" ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ProjectsList theme={resolvedTheme} onOpen={openProject} onProjectsChanged={() => void loadSidebarProjects()} />
          </div>
        ) : view === "project" && projectId ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <ProjectDetail
              key={projectId}
              id={projectId}
              composer={composer}
              onBack={openProjects}
              onOpenChat={(id) => void openChat(id)}
              onDeleted={() => {
                openProjects();
                void Promise.all([loadConvos(), loadSidebarProjects()]);
              }}
              onLoaded={setProject}
              onProjectsChanged={() => void Promise.all([loadConvos(), loadSidebarProjects()])}
            />
          </div>
        ) : empty ? (
          <div
            className={`flex min-h-0 flex-1 flex-col items-center px-4 sm:px-6 lg:px-10 ${
              keyboardOpen ? "justify-between pb-2 pt-2" : "justify-center overflow-y-auto pb-10 pt-6 sm:pb-16"
            }`}
          >
            <motion.div
              initial={skipWorkspaceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={skipWorkspaceMotion ? { duration: 0 } : SPRING_GENTLE}
              className={`flex w-full max-w-[760px] flex-col items-center text-center xl:max-w-[840px] 2xl:max-w-[980px] ${
                keyboardOpen ? "my-auto" : ""
              }`}
            >
              <LogicOrbLogo size={keyboardOpen ? 42 : 54} className={keyboardOpen ? "mb-2.5" : "mb-4"} />
              <h1
                suppressHydrationWarning
                className={`text-center font-semibold tracking-tight text-[var(--lit-navy,#0B2545)] ${
                  keyboardOpen ? "mb-2 text-[1.45rem]" : "mb-7 text-[clamp(1.65rem,3.4vw,2.6rem)]"
                }`}
              >
                {getLogicGreeting()}{session?.name?.trim() ? `, ${session.name.trim()}` : ""}
              </h1>
            </motion.div>

            {/* Keep composer mounted in a stable unwrapped node so focusing never blurs or dismisses mobile keyboard */}
            <div className={`w-full max-w-[760px] xl:max-w-[840px] 2xl:max-w-[980px] ${keyboardOpen ? "shrink-0" : ""}`}>
              {composer}
            </div>

            {!keyboardOpen && session?.brief.length ? (
              <section aria-label="Your brief" className="mx-auto mt-8 w-full max-w-2xl rounded-2xl border border-[var(--lit-border-light)] bg-[var(--lit-cloud,#F7F9FC)] p-4">
                <p className="mb-2 text-[11.5px] font-bold uppercase tracking-wider text-[var(--lit-text-muted)]">Your brief</p>
                <ul className="space-y-1.5">
                  {session.brief.map((b, i) => (
                    <li key={i}>
                      <Link href={b.href} className="flex items-start gap-2 rounded-lg px-1 py-1 text-[13.5px] text-[var(--lit-ink)] hover:text-[var(--lit-blue)]">
                        <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--lit-teal,#1FA9A2)]" />
                        <span>{b.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        ) : (
          <>
            <div
              ref={scrollRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                const fromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
                stickRef.current = fromBottom < 80;
                setShowDown(fromBottom > 200);
              }}
              className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden"
            >
              <div className={`mx-auto flex min-h-full w-full max-w-[760px] flex-col px-4 py-6 xl:max-w-[840px] 2xl:max-w-[980px] ${loadingChat && messages.length === 0 ? "items-center justify-center" : ""} ${gap} ${textSize}`}>
                {loadingChat ? <LogicLoader compact label="Loading your chat" /> : null}
                {messages.map((m, i) =>
                  m.role === "user" ? (
                    <div key={`${i}-${m.content.length}`} className="flex flex-col items-end gap-1.5">
                      {m.attachments?.length ? (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {m.attachments.map((a, k) => (
                            <span key={k} className="inline-flex max-w-[240px] items-center gap-1.5 rounded-xl bg-[var(--lit-cloud,#F7F9FC)] px-2.5 py-1.5 text-[12.5px] text-[var(--lit-ink)] ring-1 ring-black/5">
                              <FileText className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                              <span className="truncate">{a.name}</span>
                            </span>
                          ))}
                        </div>
                      ) : null}
                      <div className="w-full">
                        <UserMessage content={m.content} canEdit={!streaming && (!!m.id || session?.saveHistory === false)} onEdit={(text) => void send(text, { editIndex: i })} />
                      </div>
                    </div>
                  ) : (
                    <div key={i} className="group min-w-0">
                      {m.pending && !m.content ? <ThinkingIndicator status={m.status} /> : null}
                      {m.content ? <LogicMarkdown content={m.content} /> : null}
                      {m.error ? <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-700">{m.error}</p> : null}
                      {!m.pending && !(streaming && i === lastAssistant) && m.content ? (
                        <MessageActions
                          msg={{ ...m, model: m.model && !LEGACY_NAMES.has(m.model) ? m.model : "Logic Swift 1.0" }}
                          conversationId={activeId}
                          isLast={i === lastAssistant}
                          voiceName={session?.prefs?.voiceName ?? undefined}
                          neuralTts={!!session?.neuralTts}
                          theme={resolvedTheme}
                          onRetry={retry}
                          onFeedback={(v) => setFeedback(i, v)}
                          onBranched={(id) => {
                            void openChat(id);
                            void loadConvos();
                          }}
                        />
                      ) : !m.pending && m.error && i === lastAssistant ? (
                        <button type="button" onClick={retry} className="mt-2 rounded-full bg-black/[0.05] px-4 py-1.5 text-[13px] font-semibold text-[var(--lit-ink)] hover:bg-black/[0.08]">Retry</button>
                      ) : null}
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="relative shrink-0 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-1 sm:px-4">
              {showDown ? (
                <button
                  type="button"
                  onClick={() => {
                    const el = scrollRef.current;
                    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
                  }}
                  className="lit-popover lit-pop absolute -top-14 left-1/2 z-10 grid h-11 w-11 -translate-x-1/2 place-items-center rounded-full text-[var(--lit-ink)]"
                  aria-label="Scroll to the latest message"
                >
                  <ArrowDown className="h-5 w-5" />
                </button>
              ) : null}
              <div className="mx-auto w-full max-w-[760px] xl:max-w-[840px] 2xl:max-w-[980px]">{composer}</div>
            </div>
          </>
        )}
      </main>
      {celebrate ? <PlanUnlockedCelebration planId={celebrate} onDone={finishCelebration} /> : null}
      {quotaModal ? (
        <UpgradeLimitModal
          state={quotaModal}
          onClose={() => setQuotaModal(null)}
          onUpgrade={(suggestedPlan) => {
            setQuotaModal(null);
            openWebsitePlans(suggestedPlan);
          }}
        />
      ) : null}
      <ProjectCreateModal
        open={projectCreateOpen}
        theme={resolvedTheme}
        onClose={() => setProjectCreateOpen(false)}
        onCreated={(proj) => {
          setProjectCreateOpen(false);
          setSidebarProjects((prev) => [proj, ...prev]);
          setExpandedProjects((prev) => ({ ...prev, [proj.id]: true }));
          openProject(proj.id);
        }}
      />
      {inAppPlans.open ? (
        <InAppPlansCheckout
          open={inAppPlans.open}
          currentPlanId={planId}
          initialSelectedPlan={inAppPlans.preselect ?? null}
          prefill={{
            name: session?.name ?? "",
            email: session?.email ?? "",
            phone: "",
          }}
          onClose={() => setInAppPlans({ open: false, preselect: null })}
          onActivated={(newPlanId) => {
            setInAppPlans({ open: false, preselect: null });
            setQuotaModal(null);
            void refreshSession();
            setCelebrate(newPlanId);
          }}
        />
      ) : null}
    </div>
  );
}

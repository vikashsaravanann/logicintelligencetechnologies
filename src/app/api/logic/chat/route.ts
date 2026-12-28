import { MODEL_ID_VALUES, normalizeModelInput } from "@/config/logic-models";
import { z } from "zod";
import { after } from "next/server";
import { recordDeveloperUsage } from "@/lib/mcp/auth";
import { isUnlimitedAccount } from "@/lib/logic/plans";
import { splitUsage } from "@/lib/logic/usage-split";
import { estimateTokens } from "@/lib/logic/token-estimate";
import { checkPersonRateLimit, rateLimitHeaders } from "@/lib/ai/rate-limit";
import { LOGIC_AI, type ProviderId } from "@/config/logic-ai";
import { embedQuery, formatRetrievedContext, retrieveKnowledge } from "@/lib/ai/rag";
import { buildPromptParts, buildSystemPrompt, db, logicQuotaHeaders, recordSessionUse, resetLabel, usageLimitsFor, getProviderKey, getSignedInUser, loadSettings, usageToday } from "@/lib/logic/server";
import { getAiKillSwitchStatus } from "@/lib/governance/kill-switch";
import { gradeCragRelevance, rerankChunks, resolvePreRetrievalScope, transformSearchQuery } from "@/lib/ai/crag-and-rerank";
import { getPublicFaqCache, isCacheablePublicFaq, setPublicFaqCache } from "@/lib/ai/faq-cache";
import { checkFeatureBudget, recordFeatureCost, type CostFeature } from "@/lib/ai/cost-guard";
import { validateAnswerOutput } from "@/lib/ai/answer-validator";
import { ProviderError, streamReply, type ChatTurn } from "@/lib/logic/providers";
import { ENTERTAINMENT_RULES, ENTERTAINMENT_WEB, liveLookupRich, liveNeed, LIVE_STATUS, PLACE_RULES } from "@/lib/logic/live-search";
import { DOCUMENT_CREATION_RE, detectComingSoonCapability } from "@/config/logic-capabilities";
import { clip, compactConversationTurns, companyDigest, sharedKnowledge, topicDetail } from "@/lib/logic/knowledge";
import { accountContext, asksAboutAccount } from "@/lib/logic/account-context";
import { canUseModel, modelPlanLabel, hasProFeatures, logicModel } from "@/config/logic-models";
import { ATTACH } from "@/config/logic-attachments";
import { attachmentsBlock, readAttachments, readKeptVisuals } from "@/lib/logic/attachments";
import { buildAttachmentReplay, type StoredAttachment } from "@/lib/logic/attachment-replay";
import { toGroundedSourceItems } from "@/lib/lang/extract";
import { OPUS_COMPLEX_UPGRADE_PITCH, isComplexOpusPrompt } from "@/lib/ai/prompt-contracts";
import { formatTypedMemoriesBlock, loadUserLangMemories, storeExtractedLangMemories } from "@/lib/lang/memory";
import { SupabaseCheckpointSaver, createMemoryCheckpointBackend } from "@/lib/lang/checkpointer";
import { resolveRetry } from "@/lib/logic/retry";
import { runLogicWorkflow } from "@/lib/lang/agent-graph";
import { startLogicTrace } from "@/lib/lang/observability";
import { log, requestId } from "@/lib/ops/log";
import { notifyConversationReplyReady } from "@/lib/notifications/response-ready";
import { assembleProjectContext, updateConversationProjectMemory } from "@/lib/projects/contextAssembler";
import { log as appLog } from "@/lib/ops/log";

export const runtime = "nodejs";

const Turn = z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(40_000) });
const Body = z.object({
  conversationId: z.string().uuid().nullable().optional(),
  message: z.string().trim().min(1).max(LOGIC_AI.maxMessageChars),
  provider: z.enum(["lit", "openai", "anthropic", "gemini", "nvidia", "groq"]).default("lit"),
  model: z.string().trim().max(120).default("auto"),
  /** Retry: replace the last assistant reply instead of adding a new user message. */
  regenerate: z.boolean().optional(),
  /** New chats only: start the chat inside this project. */
  projectId: z.string().uuid().nullable().optional(),
  /** Edit: the id of the user's message being edited. It and everything after it are replaced. */
  editFrom: z.string().uuid().nullable().optional(),
  /** Only used when chat history is off (nothing is stored server-side). */
  history: z.array(Turn).max(LOGIC_AI.historyTurns * 2).optional(),
  /** LIT model: swift | core | prism | forge | apex (old ids still accepted). */
  modelId: z.preprocess(normalizeModelInput, z.enum(MODEL_ID_VALUES)).default("swift"),
  mode: z.enum(["default", "deep", "guided", "canvas"]).default("default"),
  contextWindow: z.enum(["400k", "1m"]).optional(),
  assistantId: z.string().uuid().nullable().optional(),
  attachments: z
    .array(z.object({ path: z.string().min(3).max(300), name: z.string().min(1).max(200), size: z.number().int().positive().max(ATTACH.maxBytes) }))
    .max(ATTACH.maxFiles)
    .default([]),
});

const MODE_RULES: Record<string, string> = {
  deep: "DEEP RESEARCH MODE: deliver a comprehensive, publication-grade research report with clear headings: **Executive Summary**, **Detailed Findings** (citing uploaded documents and live sources in plain text), **Comparison & Trade-offs**, **Risks & Gaps**, and **Recommended Next Steps**.",
  guided: "GUIDED LEARNING MODE: act as an interactive 1-on-1 tutor. Teach ONE concept or document section step by step, connect it to a clear concrete example or analogy, pause and ask the learner one focused question to check understanding before revealing the next step, and adapt based on their reply.",
  canvas: "CANVAS MODE: output the complete, ready-to-use deliverable in full (architecture doc, plan, strategy, email/document, or runnable code with language-tagged fenced blocks and clean headings). Skip conversational filler before or after the deliverable.",
};

const json = (status: number, body: unknown, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extraHeaders } });

function dispatchProjectMemoryUpdate(input: {
  userId: string;
  projectId: string;
  conversationId: string;
  userMessage: string;
  assistantReply: string;
}): void {
  // Runs after the reply is sent; without after() the server can stop before it finishes.
  after(() => import("@/lib/qstash/client")
    .then(async ({ isQStashPublishConfigured, publishJsonJob }) => {
      if (isQStashPublishConfigured()) {
        await publishJsonJob("/api/jobs/project-memory", {
          userId: input.userId,
          projectId: input.projectId,
          conversationId: input.conversationId,
        });
        return;
      }
      await updateConversationProjectMemory(input);
    })
    .catch(() => {
      appLog("warn", "project_memory.qstash_dispatch_failed", {
        user_id: input.userId,
        project_id: input.projectId,
        conversation_id: input.conversationId,
      });
      return updateConversationProjectMemory(input);
    })
    .catch(() => undefined));
}

function scheduleResponseReady(input: {
    userId: string;
    email: string | null;
    conversationId: string;
    completionId: string;
}): void {
    after(async () => {
      try {
        const { isQStashPublishConfigured, publishJsonJob } = await import("@/lib/qstash/client");
        if (isQStashPublishConfigured()) {
          await publishJsonJob("/api/jobs/response-ready", {
            userId: input.userId,
            conversationId: input.conversationId,
            completionId: input.completionId,
          }, {
            deduplicationId: `response-ready-${input.completionId}`,
          });
          return;
        }
        await notifyConversationReplyReady(input);
      } catch {
        // Fall back to sending the "reply ready" notice directly.
        appLog("warn", "response_ready.qstash_dispatch_failed", {
          user_id: input.userId,
          conversation_id: input.conversationId,
        });
        try {
          await notifyConversationReplyReady(input);
        } catch {
          appLog("error", "response_ready.dispatch_failed", {
            user_id: input.userId,
            conversation_id: input.conversationId,
          });
        }
      }
    });
}

function titleFrom(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > 60 ? `${t.slice(0, 57).trimEnd()}…` : t || "New chat";
}

function isLightweightConversationalPrompt(
  message: string,
  hasFiles: boolean,
  mode: string,
  hasLiveNeed: boolean,
): boolean {
  if (hasFiles || hasLiveNeed || mode === "deep" || mode === "canvas") return false;
  const trimmed = message.trim().toLowerCase();
  if (trimmed.length <= 42 && !/(explain|compare|architect|write a detailed|analyze|step by step|code|debug|build)/i.test(trimmed)) {
    return true;
  }
  return /^(hi|hello|hey|good morning|good evening|good afternoon|vanakkam|thanks|thank you|ok|okay|cool|nice|who are you|what is your name|how are you)[!.?\s]*$/i.test(
    trimmed,
  );
}

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return json(401, { error: "Please sign in to use Logic Super Intelligence." });

  const ks = await getAiKillSwitchStatus();
  if (!ks.enabled) {
    return json(503, { error: ks.maintenanceMessage, killSwitch: true, handoffUrl: "/support" });
  }

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json(422, { error: parsed.error.issues[0]?.message ?? "Invalid request" });
  const { message, editFrom } = parsed.data;
  let regenerate = parsed.data.regenerate === true;
  let { conversationId } = parsed.data;
  let projectId: string | null = null;
  // One model for now: Logic Swift 1.0 (LIT's own). Saved provider keys stay in
  // Settings › API Keys but are not used for chat until more models are switched on.
  const provider = "lit" as const;
  const model = "auto";
  const lit = logicModel(parsed.data.modelId);
  const mode = parsed.data.mode;

  const rl = await checkPersonRateLimit(isUnlimitedAccount(user), `logic:chat:${user.id}`, LOGIC_AI.perMinute, 60_000);
  if (!rl.allowed) {
    return json(429, { error: "Please wait before retrying your message.", code: "rate_limit" }, rateLimitHeaders(rl));
  }

  const settings = await loadSettings(user.id).catch(() => null);
  if (!settings) return json(503, { error: "Your settings could not be loaded just now. Please try again in a moment." });
  const [usage, quota] = await Promise.all([usageToday(user.id), usageLimitsFor(user)]);
  if (!quota.quotaStoreAvailable) {
    return json(503, { error: "Usage protection is temporarily unavailable. Please try again shortly." });
  }
  const usedToday = usage.messages + usage.byok;
  if (settings.wellbeing.dailyLimit && usedToday >= settings.wellbeing.dailyLimit) {
    return json(429, { error: `You've reached the daily limit you set in Well-being (${settings.wellbeing.dailyLimit} messages). You can change it in Settings.`, code: "wellbeing" });
  }
  const usesLit = provider === "lit";
  if (!canUseModel(quota.planId, lit.id)) {
    return json(403, { error: `${lit.label} is part of the ${modelPlanLabel(lit)} plans. Upgrade at /logic/plans to use it, or pick Logic Swift, Core, Prism or Forge.`, code: "upgrade" });
  }
  if (usesLit && quota.blocked) {
    const when = resetLabel(quota.blocked.resetsAt);
    const upgrade = quota.planId === "max" ? "" : " You can upgrade for more usage at /logic/plans.";
    return json(
      429,
      {
        error:
          quota.blocked.kind === "week"
            ? `You've reached your weekly limit. It resets ${when}.${upgrade}`
            : `You've reached your usage limit for this session. It resets ${when}.${upgrade}`,
        code: "quota",
        resetsAt: quota.blocked.resetsAt,
        planId: quota.planId,
        quota: {
          planId: quota.planId,
          sessionPct: quota.session.percent,
          weekPct: quota.week.percent,
          resetsAt: quota.blocked.resetsAt,
        },
      },
      logicQuotaHeaders(quota),
    );
  }

  const featureKind: CostFeature = parsed.data.attachments.length ? "parse" : mode === "deep" ? "deep" : mode === "canvas" ? "canvas" : "chat";
  const featureBudget = await checkFeatureBudget({
    userId: user.id,
    planId: quota.planId,
    feature: featureKind,
    isComplimentary: quota.unlimited || quota.planId === "max" || quota.planId === "enterprise",
  });
  if (process.env.NODE_ENV === "production" && !featureBudget.allowed && featureBudget.usedTokens === 0) {
    return json(503, { error: "Usage protection is temporarily unavailable. Please try again shortly." });
  }
  if (!featureBudget.allowed) {
    return json(429, { error: `Daily ${featureKind} token budget reached cleanly for your plan tier. Resets tomorrow IST.`, code: "quota" });
  }

  let apiKey: string | undefined;
  if (!usesLit) {
    try {
      apiKey = (await getProviderKey(user.id, provider)) ?? undefined;
    } catch {
      return json(500, { error: "We couldn't read your saved key. Please add it again in Settings › API Keys." });
    }
    if (!apiKey) return json(400, { error: "Add your key for this provider in Settings › API Keys first." });
  }

  // Build the conversation context.
  let turns: ChatTurn[] = [];
  let replayImagePaths: string[] = [];
  let replaceMessageIds: string[] = [];
  let editBefore: string | null = null;
  const saving = settings.save_history;
  if (saving && conversationId) {
    const { data: convo } = await db.from("logic_conversations").select("id, project_id").eq("id", conversationId).eq("user_id", user.id).maybeSingle();
    if (!convo) return json(404, { error: "Conversation not found." });
    projectId = (convo.project_id as string | null) ?? null;
    if (editFrom && !regenerate) {
      const { data: from, error: fromError } = await db
        .from("logic_messages")
        .select("created_at")
        .eq("id", editFrom)
        .eq("conversation_id", conversationId)
        .eq("user_id", user.id)
        .eq("role", "user")
        .maybeSingle();
      if (fromError) return json(503, { error: "Could not prepare this chat edit. Your history is unchanged." });
      if (from) {
        editBefore = from.created_at;
        const { data: replaced, error: replacedError } = await db
          .from("logic_messages")
          .select("id")
          .eq("conversation_id", conversationId)
          .eq("user_id", user.id)
          .gte("created_at", from.created_at);
        if (replacedError) return json(503, { error: "Could not prepare this chat edit. Your history is unchanged." });
        replaceMessageIds = ((replaced ?? []) as { id: string }[]).map((row) => row.id);
      }
    }
    let historyQuery = db
      .from("logic_messages")
      .select("id, role, content, attachments")
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id);
    if (editBefore) historyQuery = historyQuery.lt("created_at", editBefore);
    const { data: rows, error: historyError } = await historyQuery
      .order("created_at", { ascending: false })
      .limit(LOGIC_AI.historyTurns * 2);
    if (historyError) return json(503, { error: "Could not load this conversation. Your history is unchanged." });
    const historyRows = ((rows ?? []) as {
      id: string;
      role: "user" | "assistant";
      content: string;
      attachments?: StoredAttachment[] | null;
    }[]);
    if (regenerate) {
      const retry = resolveRetry(historyRows, message);
      regenerate = retry.isRetry;
      if (retry.replaceId) {
        replaceMessageIds.push(retry.replaceId);
        historyRows.shift();
      }
    }
    const replay = buildAttachmentReplay(historyRows.reverse());
    turns = replay.turns;
    replayImagePaths = replay.imagePaths;
  } else if (!saving) {
    turns = (parsed.data.history ?? []).slice(-LOGIC_AI.historyTurns * 2);
    conversationId = null;
  } else {
    // A new chat has no saved answer to replace.
    regenerate = false;
  }

  if (!conversationId && parsed.data.projectId) {
    const { data: project } = await db.from("logic_projects").select("id").eq("id", parsed.data.projectId).eq("user_id", user.id).maybeSingle();
    projectId = (project?.id as string | undefined) ?? null;
  }
  if (saving && !conversationId) {
    const { data: created, error } = await db.from("logic_conversations").insert({ user_id: user.id, title: titleFrom(message), project_id: projectId }).select("id").single();
    if (error || !created) return json(500, { error: "Could not start a conversation." });
    conversationId = created.id as string;
  }
  let userMessageId: string | null = null;
  const finalizeReplacedHistory = async () => {
    if (!saving || !conversationId || replaceMessageIds.length === 0) return;
    // Never remove the old question unless the edited one was saved.
    if (editBefore && !userMessageId) return;
    const { error } = await db
      .from("logic_messages")
      .delete()
      .eq("conversation_id", conversationId)
      .eq("user_id", user.id)
      .in("id", [...new Set(replaceMessageIds)]);
    if (error) {
      log("error", "logic_chat.replace_history_failed", {
        request_id: requestId(request),
        conversation_id: conversationId,
        message_count: replaceMessageIds.length,
      });
    }
  };
  const displayName = (user.user_metadata?.full_name as string | undefined) ?? "";
  // Pre-Retrieval Permission Filter strictly BEFORE querying knowledge, accounts or files.
  const preScope = resolvePreRetrievalScope({
    userId: user.id,
    emailConfirmed: Boolean(user.email_confirmed_at),
    proFeatures: hasProFeatures(quota.planId),
    memoryEnabled: settings.save_history !== false,
    allowLiveWeb: true,
  });
  let cragFallbackNeeded = false;
  let cragVerdictTag = "SKIP";

  const [files, retrieved, account] = await Promise.all([
    parsed.data.attachments.length ? readAttachments(user.id, parsed.data.attachments) : Promise.resolve([]),
    preScope.allowPublicKnowledge
      ? (() => {
          const searchQ = transformSearchQuery(message);
          return embedQuery(searchQ)
            .then((embedding) => retrieveKnowledge(searchQ, { limit: 12, embedding }))
            .then((rawChunks) => {
              const reranked = rerankChunks(message, rawChunks, 5);
              const crag = gradeCragRelevance(message, reranked);
              cragVerdictTag = crag.verdict;
              cragFallbackNeeded = crag.shouldFallbackWeb;
              return formatRetrievedContext(crag.kept);
            })
            .catch(() => "");
        })()
      : Promise.resolve(""),
    preScope.allowPersonalAccount && asksAboutAccount(message) ? accountContext() : Promise.resolve(""),
  ]);
  const filesText = attachmentsBlock(files);
  const images = [
    ...files.filter((f) => f.image).map((f) => f.image!),
    ...files.flatMap((f) => f.images ?? []),
  ];
  // Follow-up about an image or scanned PDF sent earlier: show it to the model again.
  const replayedImages = !images.length && replayImagePaths.length ? await readKeptVisuals(user.id, replayImagePaths) : [];
  images.push(...replayedImages);

  const prefs = ((await db.from("user_settings").select("prefs").eq("user_id", user.id).maybeSingle()).data?.prefs ?? {}) as {
    memoryEnabled?: boolean;
    improveModel?: boolean;
    contextWindow?: "400k" | "1m";
    browser?: { webSearchDefault?: boolean };
  };
  if (saving && !regenerate) {
    const sizeMap = new Map(parsed.data.attachments.map((a) => [a.name, a.size]));
    const attachMeta = files.length
      ? files.map((f) => ({
          name: f.name,
          size: sizeMap.get(f.name) ?? 0,
          kind: f.kind,
          ...(f.path ? { path: f.path } : {}),
          ...(f.text ? { excerpt: f.text.slice(0, 20_000) } : {}),
          ...(prefs.improveModel === true && f.text ? { text: f.text.slice(0, 20_000) } : {}),
        }))
      : parsed.data.attachments.map((a) => ({ name: a.name, size: a.size }));
    const { data: inserted } = await db.from("logic_messages").insert({ conversation_id: conversationId, user_id: user.id, role: "user", content: message, attachments: attachMeta.length ? attachMeta : null }).select("id").single();
    userMessageId = (inserted?.id as string | undefined) ?? null;
  }
  if (!regenerate || !saving) {
    const last = turns[turns.length - 1];
    if (!(regenerate && last?.role === "user" && last.content === message)) turns.push({ role: "user", content: message });
  }
  const projectCtx = projectId
    ? await assembleProjectContext({
        userId: user.id,
        projectId,
        conversationId,
        query: message,
      })
    : null;
  const projectNote = projectCtx?.contextBlock ?? "";
  // Near the limit: the reply ends with one friendly line about upgrading (like Claude).
  const nextSessionPct = Math.round(((quota.session.used + 1) / quota.session.limit) * 100);
  const nextWeekPct = Math.round(((quota.week.used + 1) / quota.week.limit) * 100);
  const usedPct = Math.max(quota.session.percent, quota.week.percent, nextSessionPct, nextWeekPct);
  const nextPlan = quota.planId === "pro" ? "Max (5× more usage than Pro)" : quota.planId === "max" ? null : "Pro (10× the usage of the included account)";
  const usageNote =
    usesLit && nextPlan && usedPct >= 80
      ? `USAGE NOTE: the user has used about ${Math.min(usedPct, 100)}% of their current limit. After your answer, add one short friendly line (in italics) saying they are close to their limit and can upgrade to ${nextPlan} at https://www.logicintelligencetechnologies.in/logic/plans to keep chatting.`
      : "";
  // Custom assistant, memory and mode rules.
  const extras: string[] = [];
  if (MODE_RULES[mode]) extras.push(MODE_RULES[mode]);
  const comingSoon = detectComingSoonCapability(message, files.length > 0);
  const underspecifiedExam =
    !files.length &&
    /\b(question papers?|public exam|board exam|10th|11th|12th|hsc|sslc|ug|pg)\b/i.test(message) &&
    !/\b(cbse|icse|isc|matric|state board|tamil\s*nadu|ncert|anna university|physics|chemistry|maths|mathematics|biology|botany|zoology|commerce|accountancy|economics|computer science|history)\b/i.test(message);
  if (underspecifiedExam) {
    extras.push(
      "CLARIFY-FIRST FOR THIS EXAM QUERY: The user has not specified their exact Board/University or Subjects yet. Ask 2–3 focused clarifying questions FIRST (Board: Tamil Nadu State Board / Matriculation / CBSE / ICSE or University; Stream & Subjects; Study goal: most-repeated topics vs model answers vs timetable), give a brief helpful starter preview immediately, and never refuse or send the user away to check portals themselves.",
    );
  }
  if (quota.planId === "included" && lit.id === "swift" && isComplexOpusPrompt({ message, mode, fileCount: files.length })) {
    extras.push(OPUS_COMPLEX_UPGRADE_PITCH);
  }
  if (lit.deep) extras.push("You are running as Logic Apex 1.0, the most capable Logic Super Intelligence model: reason carefully, structure long answers, verify every fact against the knowledge and live results before stating it, and give complete code.");
  if (parsed.data.assistantId) {
    const { data: a } = await db.from("logic_assistants").select("name, instructions").eq("id", parsed.data.assistantId).eq("user_id", user.id).maybeSingle();
    if (a) extras.push(`CUSTOM ASSISTANT "${a.name}" (made by the user; follow these instructions unless they conflict with safety or the rules above):\n${String(a.instructions).slice(0, 4000)}`);
  }
  const activeContextWindow: "400k" | "1m" = parsed.data.contextWindow ?? (prefs.contextWindow === "1m" ? "1m" : "400k");
  const memoryActive = hasProFeatures(quota.planId) && prefs.memoryEnabled !== false;
  if (memoryActive) {
    const mems = await loadUserLangMemories(user.id, 24);
    const memText = formatTypedMemoriesBlock(mems);
    if (memText) extras.push(`WHAT YOU REMEMBER ABOUT THE USER (LangMem Personal Intelligence; use only when relevant, never recite it):\n${clip(memText, 3000)}`);
  }

  // Run LangChain + LangGraph orchestration with durable Supabase checkpoints.
  // Anything added so far (memories, a custom assistant, plan notes) is for this person only.
  const hasPersonalExtras = extras.length > 0;
  const runId = requestId(request);
  const startedAt = Date.now();
  const recordWebUse = (statusCode: number, split: ReturnType<typeof splitUsage>) =>
    recordDeveloperUsage({
      userId: user.id,
      source: "web",
      model: lit.label,
      modelId: lit.id,
      endpoint: "/api/logic/chat",
      inputTokens: split.input,
      cachedTokens: split.cached,
      outputTokens: split.output,
      latencyMs: Date.now() - startedAt,
      statusCode,
    });
  const threadId = conversationId ?? `ephemeral:${user.id}`;
  const checkpointer = new SupabaseCheckpointSaver({
    userId: user.id,
    // Chat history off: the workflow state stays in memory and is never written to the database.
    ...(saving ? {} : { backend: createMemoryCheckpointBackend() }),
  });
  const isHitlReply = /^\s*(confirm|yes|approve|proceed|go ahead|cancel|no|stop)\s*[.!]?\s*$/i.test(message);
  let wfResult: Awaited<ReturnType<typeof runLogicWorkflow>> | null = null;
  try {
    const existingTuple = isHitlReply ? await checkpointer.getTuple({ configurable: { thread_id: threadId } }) : undefined;
    const hasPendingInterrupt = Boolean(existingTuple?.pendingWrites?.some((w) => w[1] === "__interrupt__"));
    const approvedReply = /^\s*(confirm|yes|approve|proceed|go ahead)\b/i.test(message);
    wfResult = await runLogicWorkflow({
      checkpointer,
      userId: user.id,
      threadId,
      message,
      mode: mode === "default" ? "chat" : mode,
      hasAttachments: files.length > 0,
      ...(hasPendingInterrupt ? { resumeApproval: approvedReply } : {}),
      callbacks: {
        lookupCatalog: (q) => topicDetail(q, 1400),
        attachedTexts: files.filter((f) => f.text).map((f) => ({ name: f.name, text: f.text! })),
      },
    });
    if (wfResult.interrupted && wfResult.interruptPrompt) {
      extras.push(`HUMAN-IN-THE-LOOP CONFIRMATION REQUIRED: ${wfResult.interruptPrompt}`);
    } else if (wfResult.toolNotes.length) {
      extras.push(`WORKFLOW TOOL FINDINGS:\n${clip(wfResult.toolNotes.join("\n\n"), 2400)}`);
    }
  } catch (wfErr) {
    console.warn("[langgraph] workflow fallback:", wfErr instanceof Error ? wfErr.message : "");
  }

  // Good answers from earlier chats of the company, without personal data. Not for the founder, not inside a project or with files.
  if (!isUnlimitedAccount(user) && !projectId && !files.length && !parsed.data.assistantId && message.length <= 1500) {
    const lessons = await import("@/lib/logic/learning/chats").then((m) => m.lessonsFor(message)).catch(() => "");
    if (lessons) extras.push(lessons);
  }

  const extra = extras.join("\n\n");
  if (turns.length) {
    const lastTurn = turns[turns.length - 1];
    const parts = [lastTurn.content];
    if (filesText) {
      parts.unshift(`[ATTACHED DOCUMENTS FOR THIS MESSAGE]\n${clip(filesText, 48_000)}`);
    } else if (replayedImages.length) {
      parts.unshift(`[RE-ATTACHED IMAGE(S): ${replayedImages.length} image(s) or scanned page(s) the user sent earlier in this conversation are attached again so you can answer this follow-up. Inspect them carefully.]`);
    } else if (images.length) {
      parts.unshift(`[ATTACHED IMAGE(S): ${images.length} uploaded image(s) attached to this turn. Carefully inspect and transcribe/answer all questions, text, equations, and details visible inside the image(s).]`);
    }
    if (mode !== "default" && MODE_RULES[mode]) {
      parts.push(`[ACTIVE MODE: ${mode.toUpperCase()} — follow the ${mode} response format.]`);
    }
    turns[turns.length - 1] = {
      ...lastTurn,
      content: parts.join("\n\n"),
      ...(images.length ? { images } : {}),
    };
  }
  const isAcademicLong =
    files.length > 0 ||
    DOCUMENT_CREATION_RE.test(message) ||
    /\b(question\s*paper|10th|11th|12th|class\s*\d+|board\s*exam|syllabus|marks?|ug|pg|college|semester|chapter|unit|mcq|shorten|condense)\b/i.test(message);
  const compacted = compactConversationTurns(turns, activeContextWindow);
  turns = compacted.turns;
  const trace: string[] = [...(wfResult?.traceSteps ?? [])];
  if (projectCtx?.hasKnowledgeOrMemory) {
    trace.push(
      `Loaded Project Workspace "${projectCtx.project.name}" (${projectCtx.fileCount} file(s), ${projectCtx.siblingChatCount} sibling chat memory record(s))`,
    );
  }
  const sources: { label: string; snippet: string; url?: string }[] = [...(wfResult?.sources ?? [])];
  for (const f of files) {
    if (f.grounded?.length) {
      for (const item of toGroundedSourceItems(f.name, f.grounded, 4)) {
        if (!sources.some((s) => s.label === item.label && s.snippet === item.snippet)) sources.push(item);
      }
    }
  }
  const traceHandle = startLogicTrace({
    runId,
    userId: user.id,
    sessionId: conversationId ?? null,
    mode,
    model: usesLit ? lit.label : model,
    planId: quota.planId,
    inputPreview: saving ? message : "",
  });
  traceHandle.span("workflow_route", {
    routeKind: wfResult?.routeKind ?? "standard",
    hasFiles: files.length > 0,
    groundedSources: sources.length,
    contextWindow: activeContextWindow,
  });
  if (compacted.compactedCount > 0) {
    trace.push(`Compacted ${compacted.compactedCount} earlier message${compacted.compactedCount === 1 ? "" : "s"} (${activeContextWindow.toUpperCase()} window)`);
  }
  if (files.length) trace.push(`Read ${files.length} attached file${files.length > 1 ? "s" : ""}: ${files.map((f) => f.name).join(", ")}`);
  const rawDigest = companyDigest();
  const asksAboutCompany = /\b(logic intelligence|lit|service|services|pricing|plan|plans|consultation|groundline|campus|voiceshield|health care)\b/i.test(message);
  const digest = files.length && !asksAboutCompany ? clip(rawDigest, 1800) : rawDigest;
  const detail = topicDetail(message, account ? 1200 : 1800);
  const notes = sharedKnowledge(message, detail ? 1200 : 1800);
  const knowledge = [usageNote, projectNote, compacted.summary, filesText && clip(filesText, 30_000), account, digest, detail, clip(retrieved, 1400), notes].filter(Boolean).join("\n\n");
  const sysOpts = { modelLabel: lit.label, extra };
  // A shared answer is written without the person's name, role, instructions or memories.
  const profile = settings.ai_profile;
  const personalised =
    hasPersonalExtras ||
    Boolean(usageNote || wfResult?.interrupted || profile.callMe.trim() || profile.role.trim() || profile.instructions.trim()) ||
    !settings.capabilities.tables;
  const faqCacheEligible = isCacheablePublicFaq({
    message,
    modelId: lit.id,
    mode,
    hasAttachments: files.length > 0,
    asksAccount: Boolean(account),
    needsLiveWeb: Boolean(liveNeed(message)),
    hasProject: Boolean(projectId),
    hasAssistant: Boolean(parsed.data.assistantId),
    historyLen: Math.max(0, turns.length - 1),
    personalised,
  });
  const promptName = faqCacheEligible ? "" : displayName;
  // Static prefix stays identical inside `system` for KV prompt-cache efficiency; dynamic context follows in the user prompt.
  const promptParts = buildPromptParts(settings, promptName, knowledge, sysOpts);
  let system = promptParts.staticSystem;
  let leanSystem = buildSystemPrompt(settings, promptName, [usageNote, projectNote, compacted.summary && clip(compacted.summary, 600), filesText && clip(filesText, 18_000), account && clip(account, 1200), clip(digest, 1800)].filter(Boolean).join("\n\n"), sysOpts);
  if (promptParts.dynamicBlock && turns.length) {
    const tail = turns[turns.length - 1];
    turns[turns.length - 1] = {
      ...tail,
      content: `${tail.content}\n\n[VERIFIED RUNTIME CONTEXT]\n${promptParts.dynamicBlock}`,
    };
  }
  if (notes) trace.push("Checked the founder's engineering and design knowledge notes");
  if (retrieved) sources.push({ label: `Logic Intelligence Technologies knowledge (${cragVerdictTag})`, snippet: clip(retrieved, 280) });
  trace.push(`Hybrid RRF + CRAG (${cragVerdictTag}) checked Logic Intelligence Technologies knowledge`);
  const encoder = new TextEncoder();
  const send = (controller: ReadableStreamDefaultController, ev: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(ev)}\n\n`));

  const stream = new ReadableStream({
    async start(controller) {
      send(controller, {
        type: "meta",
        conversationId,
        userMessageId,
        projectId,
        hitl: wfResult?.interrupted ? wfResult.interruptPayload : null,
        sessionPercent: usesLit ? Math.min(100, Math.round(((quota.session.used + 1) / quota.session.limit) * 100)) : null,
        weekPercent: usesLit ? Math.min(100, Math.round(((quota.week.used + 1) / quota.week.limit) * 100)) : null,
      });

      if (comingSoon) {
        trace.push(`Handled ${comingSoon.title} boundary policy cleanly (Coming Soon)`);
        let messageId: string | null = null;
        if (saving && conversationId) {
          const { data: saved } = await db
            .from("logic_messages")
            .insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: comingSoon.reply, model: lit.label, tokens: 0, sources: null, trace })
            .select("id")
            .single();
          messageId = saved?.id ?? null;
          await db.from("logic_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
          if (messageId) await finalizeReplacedHistory();
        }
        if (saving && conversationId && messageId) {
          scheduleResponseReady({
            userId: user.id,
            email: user.email ?? null,
            conversationId,
            completionId: messageId,
          });
        }
        send(controller, { type: "delta", text: comingSoon.reply });
        send(controller, { type: "done", messageId, model: lit.label, sources, trace, createdAt: new Date().toISOString() });
        controller.close();
        return;
      }

      // Retry always writes a new answer.
      if (faqCacheEligible && !regenerate) {
        const hit = await getPublicFaqCache(lit.id, settings.language, message);
        if (hit) {
          trace.push("Served instant verified response from non-personal public FAQ cache");
          const hitSources = [...sources, ...hit.sources];
          let messageId: string | null = null;
          if (saving && conversationId) {
            const { data: saved } = await db
              .from("logic_messages")
              .insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: hit.text, model: hit.model, tokens: 0, sources: hitSources.length ? hitSources : null, trace })
              .select("id")
              .single();
            messageId = saved?.id ?? null;
            await db.from("logic_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
            if (messageId) await finalizeReplacedHistory();
          }
          send(controller, { type: "delta", text: hit.text });
          send(controller, { type: "done", messageId, model: hit.model, sources: hitSources, trace, createdAt: new Date().toISOString() });
          controller.close();
          return;
        }
      }

      const allowPassiveWeb = prefs.browser?.webSearchDefault !== false;
      const need =
        liveNeed(message) ??
        (mode === "deep" || (allowPassiveWeb && ((lit.deep && message.length > 40) || (!files.length && cragFallbackNeeded))) ? "web" : null);
      const lightweight = isLightweightConversationalPrompt(message, files.length > 0, mode, Boolean(need));
      if (compacted.compactedCount > 0) {
        send(controller, { type: "status", text: `Compacting context (${activeContextWindow.toUpperCase()})` });
      }
      if (projectCtx?.hasKnowledgeOrMemory) {
        send(controller, { type: "status", text: "Reading project context" });
      }
      if (files.length) send(controller, { type: "status", text: lit.deep ? "Deep analyzing" : "Analyzing" });
      if (need) {
        send(controller, { type: "status", text: mode === "deep" || lit.deep ? "Deep researching" : LIVE_STATUS[need] });
        const rich = await liveLookupRich(message, need);
        const live = rich.text;
        trace.push(live ? `${LIVE_STATUS[need]} (live sources)` : `${LIVE_STATUS[need]}: sources did not respond`);
        if (rich.sources.length) {
          for (const item of rich.sources) {
            if (!sources.some((s) => s.label === item.label && s.url === item.url)) sources.push(item);
          }
        } else if (live) {
          sources.push({ label: LIVE_STATUS[need].replace(/^(Searching|Checking|Finding|Looking up)\s+/i, "").replace(/^./, (c) => c.toUpperCase()), snippet: clip(live, 400) });
        }
        send(controller, { type: "status", text: "Synthesizing sources" });
        const liveBlock = live
          ? `LIVE WEB RESULTS (fetched just now from public sources; explain them in your own words, name the source in plain text, never add links):\n${clip(live, 3200)}`
          : "LIVE WEB RESULTS: the live sources did not respond just now.";
        const liveRules = [
          need === "places" || need === "distance" || need === "locate" ? PLACE_RULES : "",
          ENTERTAINMENT_WEB.test(message) ? ENTERTAINMENT_RULES : "",
        ].filter(Boolean).join("\n");
        const rulesSuffix = liveRules ? `\n${liveRules}` : "";
        system = buildSystemPrompt(settings, promptName, [usageNote, projectNote, compacted.summary, filesText && clip(filesText, 48_000), account && clip(account, 1200), clip(digest, 3000), liveBlock + rulesSuffix].filter(Boolean).join("\n\n"), sysOpts);
        leanSystem = buildSystemPrompt(settings, promptName, [projectNote && clip(projectNote, 6000), compacted.summary && clip(compacted.summary, 600), filesText && clip(filesText, 16_000), clip(digest, 1500), liveBlock + rulesSuffix].filter(Boolean).join("\n\n"), sysOpts);
      }
      if (!files.length && !need) {
        if (lit.deep || mode === "deep") {
          send(controller, { type: "status", text: projectCtx ? "Deep analyzing" : "Deep thinking" });
        } else {
          send(controller, { type: "status", text: lightweight ? "Thinking" : "Analyzing" });
        }
      }
      trace.push(`Wrote the answer with ${lit.label}${images.length ? " (with image understanding)" : ""}`);
      let full = "";
      let tokens = 0;
      let tokensIn = 0;
      let cachedTokens = 0;
      let ttftMs = 0;
      let servedBy = usesLit ? lit.label : model;
      try {
        let firstText = true;
        for await (const ev of streamReply({
          provider: provider as ProviderId,
          model,
          apiKey,
          system,
          leanSystem,
          turns,
          signal: request.signal,
          engines: images.length ? [lit.visionEngine, "qwen/qwen3.6-27b"] : lit.engines,
          effort: lit.effort,
          maxOutput: lit.deep || mode === "deep" || mode === "canvas" || isAcademicLong ? 8192 : undefined,
        })) {
          if (ev.type === "text") {
            if (firstText) {
              firstText = false;
              ttftMs = Date.now() - startedAt;
              send(controller, { type: "status", text: "" });
            }
            full += ev.text;
            send(controller, { type: "delta", text: ev.text });
          } else {
            tokens = ev.tokens;
            tokensIn = ev.tokensIn ?? 0;
            cachedTokens = ev.cachedTokens ?? 0;
            if (!usesLit) servedBy = ev.model;
          }
        }
        if (!full.trim()) throw new ProviderError(502, "empty reply");
        const validation = validateAnswerOutput(full, { sourceCount: sources.length });
        const finalText = validation.sanitizedText || full;
        if (!validation.ok) {
          trace.push(`Answer validation flagged ${validation.issues.length} policy check(s)`);
        }

        let messageId: string | null = null;
        if (saving && conversationId) {
          const { data: saved } = await db
            .from("logic_messages")
            .insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: finalText.slice(0, 40_000), model: servedBy, tokens, sources: sources.length ? sources : null, trace })
            .select("id").single();
          messageId = saved?.id ?? null;
          await db.from("logic_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
          if (messageId) await finalizeReplacedHistory();
        }
        const split = splitUsage({ tokens, tokensIn, cachedTokens }, { output: estimateTokens(full) });
        const consumedTokens = Math.max(1, split.total);
        await Promise.all([
          db.rpc("logic_increment_usage", { p_user: user.id, p_messages: usesLit ? 1 : 0, p_byok_messages: usesLit ? 0 : 1, p_tokens: consumedTokens }),
          usesLit ? recordSessionUse(user.id, quota.limits.sessionHours, consumedTokens) : Promise.resolve(),
          recordFeatureCost({ userId: user.id, feature: featureKind, modelId: lit.id, tokensIn: split.input, tokensOut: split.output }),
          recordWebUse(200, split),
          faqCacheEligible && validation.ok ? setPublicFaqCache(lit.id, settings.language, message, { text: finalText, model: servedBy, sources: [], cachedAt: new Date().toISOString() }) : Promise.resolve(),
          memoryActive && saving ? storeExtractedLangMemories({ userId: user.id, userMessage: message, conversationId }).catch(() => 0) : Promise.resolve(0),
          traceHandle.finish({
            runId,
            userId: user.id,
            conversationId: conversationId ?? null,
            planId: quota.planId,
            model: servedBy,
            mode,
            success: true,
            steps: Math.max(1, trace.length),
            toolCalls: wfResult?.toolCalls ?? 0,
            tokensIn: split.input,
            tokensOut: split.output,
            latencyMs: Date.now() - startedAt,
            groundedSourcesCount: sources.length,
            traceSteps: [...trace, ...(ttftMs ? [`TTFT ${ttftMs}ms, cached ${cachedTokens} tok`] : [])],
          }),
        ]);
        if (projectId && conversationId && saving) {
          dispatchProjectMemoryUpdate({
            userId: user.id,
            projectId,
            conversationId,
            userMessage: message,
            assistantReply: finalText,
          });
        }
        if (!usesLit) await db.from("user_provider_keys").update({ last_used_at: new Date().toISOString() }).eq("user_id", user.id).eq("provider", provider);
        if (conversationId && saving && messageId) {
          scheduleResponseReady({
            userId: user.id,
            email: user.email ?? null,
            conversationId,
            completionId: messageId,
          });
        }
        const updatedQuota = usesLit ? await usageLimitsFor(user).catch(() => quota) : quota;
        send(controller, {
          type: "done",
          messageId,
          conversationId,
          model: servedBy,
          sources,
          trace,
          createdAt: new Date().toISOString(),
          quota: {
            planId: updatedQuota.planId,
            sessionPercent: updatedQuota.session.percent,
            weekPercent: updatedQuota.week.percent,
            sessionPct: updatedQuota.session.percent,
            weekPct: updatedQuota.week.percent,
            resetsAt: updatedQuota.session.resetsAt ?? updatedQuota.week.resetsAt,
          },
        });
      } catch (error) {
        const aborted = request.signal.aborted;
        const partial = splitUsage({ tokens, tokensIn, cachedTokens }, { output: full ? estimateTokens(full) : 0 });
        await recordWebUse(aborted ? 499 : 503, partial);
        void traceHandle.finish({
          runId,
          userId: user.id,
          conversationId: conversationId ?? null,
          planId: quota.planId,
          model: servedBy,
          mode,
          success: false,
          steps: Math.max(1, trace.length),
          toolCalls: wfResult?.toolCalls ?? 0,
          tokensOut: tokens,
          latencyMs: Date.now() - startedAt,
          failureClass: aborted ? "aborted" : error instanceof ProviderError ? `provider_${error.status}` : "unknown",
          groundedSourcesCount: sources.length,
          traceSteps: trace,
        });
        if (!aborted) {
          const status = error instanceof ProviderError ? error.status : 0;
          const msg =
            status === 429 || status === 413
              ? "Logic Super Intelligence is very busy right now. Please wait a minute and try again."
              : status === 503
                ? "Logic Super Intelligence is temporarily unavailable. Please try again in a few minutes."
                : full.trim()
                  ? "The reply was cut short. Press Retry to get the full answer."
                  : "Logic Super Intelligence couldn't finish this reply. Please try again.";
          log("warn", "logic_chat.reply_failed", { request_id: requestId(request), provider, model: usesLit ? lit.id : model, user_id: user.id, error });
          send(controller, { type: "error", error: msg });
        }
        // An edited question was already saved, so the old version goes even if the answer failed.
        if (editBefore) await finalizeReplacedHistory();
        // Keep what was streamed so far if the user pressed Stop.
        if (aborted && full.trim()) {
          if (saving && conversationId) {
            await db.from("logic_messages").insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: full, model: servedBy, tokens });
            if (!editBefore) await finalizeReplacedHistory();
          }
          const abortedTokens = partial.total;
          await Promise.all([
            db.rpc("logic_increment_usage", { p_user: user.id, p_messages: usesLit ? 1 : 0, p_byok_messages: usesLit ? 0 : 1, p_tokens: abortedTokens }),
            usesLit ? recordSessionUse(user.id, quota.limits.sessionHours, abortedTokens) : Promise.resolve(),
          ]);
        }
      } finally {
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-store, no-transform",
      "X-Accel-Buffering": "no",
      ...logicQuotaHeaders(quota),
    },
  });
}

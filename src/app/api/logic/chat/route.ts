import { z } from "zod";
import { checkRateLimit, rateLimitHeaders } from "@/lib/ai/rate-limit";
import { LOGIC_AI, type ProviderId } from "@/config/logic-ai";
import { embedQuery, formatRetrievedContext, retrieveKnowledge } from "@/lib/ai/rag";
import { buildSystemPrompt, db, recordSessionUse, resetLabel, usageLimitsFor, getProviderKey, getSignedInUser, loadSettings, usageToday } from "@/lib/logic/server";
import { ProviderError, streamReply, type ChatTurn } from "@/lib/logic/providers";
import { liveLookup, liveNeed, LIVE_STATUS, PLACE_RULES } from "@/lib/logic/live-search";
import { clip, compactConversationTurns, companyDigest, topicDetail } from "@/lib/logic/knowledge";
import { accountContext, asksAboutAccount } from "@/lib/logic/account-context";
import { canUseModel, hasProFeatures, logicModel } from "@/config/logic-models";
import { ATTACH } from "@/config/logic-attachments";
import { attachmentsBlock, readAttachments } from "@/lib/logic/attachments";
import { log, requestId } from "@/lib/ops/log";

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
  /** LIT model: opus | cadence | symphony. */
  modelId: z.enum(["opus", "cadence", "symphony"]).default("opus"),
  mode: z.enum(["default", "deep", "guided", "canvas"]).default("default"),
  contextWindow: z.enum(["400k", "1m"]).optional(),
  assistantId: z.string().uuid().nullable().optional(),
  attachments: z
    .array(z.object({ path: z.string().min(3).max(300), name: z.string().min(1).max(200), size: z.number().int().positive().max(ATTACH.maxBytes) }))
    .max(ATTACH.maxFiles)
    .default([]),
});

const MODE_RULES: Record<string, string> = {
  deep: "DEEP RESEARCH MODE: give a thorough, well-structured report: an executive summary, then sections with headings, facts from the LIVE WEB RESULTS and knowledge (name the source in plain text), trade-offs, and a short conclusion with next steps.",
  guided: "GUIDED LEARNING MODE: teach step by step. Start from what the user likely knows, explain one idea at a time with a simple example, check understanding with a short question at the end of each step, and finish with a 3-line recap.",
  canvas: "CANVAS MODE: produce the complete deliverable (document, code or plan) in full, ready to use, with clear headings or a single complete code block per file. Avoid chatty preamble.",
};

const json = (status: number, body: unknown, extraHeaders: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...extraHeaders } });

function titleFrom(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > 60 ? `${t.slice(0, 57).trimEnd()}…` : t || "New chat";
}

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return json(401, { error: "Please sign in to use Logic Super Intelligence." });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json(422, { error: parsed.error.issues[0]?.message ?? "Invalid request" });
  const { message, regenerate, editFrom } = parsed.data;
  let { conversationId } = parsed.data;
  let projectId: string | null = null;
  // One model for now: Logic Opus 0.1 (LIT's own). Saved provider keys stay in
  // Settings › API Keys but are not used for chat until more models are switched on.
  const provider = "lit" as const;
  const model = "auto";
  const lit = logicModel(parsed.data.modelId);
  const mode = parsed.data.mode;

  const rl = await checkRateLimit(`logic:chat:${user.id}`, LOGIC_AI.perMinute, 60_000);
  if (!rl.allowed) {
    return json(429, { error: "You're sending messages quickly. Please wait a moment." }, rateLimitHeaders(rl));
  }

  const settings = await loadSettings(user.id);
  const [usage, quota] = await Promise.all([usageToday(user.id), usageLimitsFor(user)]);
  const usedToday = usage.messages + usage.byok;
  if (settings.wellbeing.dailyLimit && usedToday >= settings.wellbeing.dailyLimit) {
    return json(429, { error: `You've reached the daily limit you set in Well-being (${settings.wellbeing.dailyLimit} messages). You can change it in Settings.`, code: "wellbeing" });
  }
  const usesLit = provider === "lit";
  if (!canUseModel(quota.planId, lit.id)) {
    return json(403, { error: `${lit.label} is part of the ${lit.minPlan === "plus" ? "Plus, Pro and Max" : "Pro and Max"} plans. Upgrade at /logic/plans to use it.`, code: "upgrade" });
  }
  if (usesLit && quota.blocked) {
    const when = resetLabel(quota.blocked.resetsAt);
    const upgrade = quota.planId === "max" ? "" : " You can upgrade for more usage at /logic/plans.";
    return json(429, {
      error:
        quota.blocked.kind === "week"
          ? `You've reached your weekly limit. It resets ${when}.${upgrade}`
          : `You've reached your usage limit for this session. It resets ${when}.${upgrade}`,
      code: "quota",
      resetsAt: quota.blocked.resetsAt,
    });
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
  const saving = settings.save_history;
  if (saving && conversationId) {
    const { data: convo } = await db.from("logic_conversations").select("id, project_id").eq("id", conversationId).eq("user_id", user.id).maybeSingle();
    if (!convo) return json(404, { error: "Conversation not found." });
    projectId = (convo.project_id as string | null) ?? null;
    if (editFrom && !regenerate) {
      // Editing a sent message: remove it and every message after it, then continue as a new message.
      const { data: from } = await db.from("logic_messages").select("created_at").eq("id", editFrom).eq("conversation_id", conversationId).eq("user_id", user.id).eq("role", "user").maybeSingle();
      if (from) await db.from("logic_messages").delete().eq("conversation_id", conversationId).eq("user_id", user.id).gte("created_at", from.created_at);
    }
    if (regenerate) {
      const { data: last } = await db
        .from("logic_messages").select("id, role").eq("conversation_id", conversationId).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (last?.role === "assistant") await db.from("logic_messages").delete().eq("id", last.id).eq("user_id", user.id);
    }
    const { data: rows } = await db
      .from("logic_messages").select("role, content").eq("conversation_id", conversationId)
      .order("created_at", { ascending: false }).limit(LOGIC_AI.historyTurns * 2);
    turns = ((rows ?? []) as ChatTurn[]).reverse();
  } else if (!saving) {
    turns = (parsed.data.history ?? []).slice(-LOGIC_AI.historyTurns * 2);
    conversationId = null;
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
  if (saving && !regenerate) {
    const attachNames = parsed.data.attachments.map((a) => ({ name: a.name, size: a.size }));
    const { data: inserted } = await db.from("logic_messages").insert({ conversation_id: conversationId, user_id: user.id, role: "user", content: message, attachments: attachNames.length ? attachNames : null }).select("id").single();
    userMessageId = (inserted?.id as string | undefined) ?? null;
  }
  if (!regenerate || !saving) {
    const last = turns[turns.length - 1];
    if (!(regenerate && last?.role === "user" && last.content === message)) turns.push({ role: "user", content: message });
  }

  const displayName = (user.user_metadata?.full_name as string | undefined) ?? "";
  // Knowledge sized for the model's input limit (see lib/logic/knowledge.ts):
  // the A–Z website digest, full detail for this question's topic, the most
  // relevant retrieved passages and, when asked, the user's own records.
  const [retrieved, account] = await Promise.all([
    embedQuery(message)
      .then((embedding) => retrieveKnowledge(message, { limit: 3, embedding }))
      .then(formatRetrievedContext)
      .catch(() => ""),
    asksAboutAccount(message) ? accountContext() : Promise.resolve(""),
  ]);
  let projectNote = "";
  if (projectId) {
    const { data: project } = await db.from("logic_projects").select("name, description, instructions").eq("id", projectId).eq("user_id", user.id).maybeSingle();
    if (project) {
      projectNote = [`THIS CHAT IS IN THE USER'S PROJECT "${project.name}".`, project.description ? `About the project: ${project.description}` : "", project.instructions ? `Project instructions from the user (follow them unless they conflict with the rules above):\n${project.instructions}` : ""].filter(Boolean).join("\n");
    }
  }
  // Near the limit: the reply ends with one friendly line about upgrading (like Claude).
  const usedPct = Math.max(Math.round(((quota.session.used + 1) / quota.session.limit) * 100), Math.round(((quota.week.used + 1) / quota.week.limit) * 100));
  const nextPlan = quota.planId === "pro" ? "Max (5× more usage than Pro)" : quota.planId === "max" ? null : "Pro (10× the usage of the included account)";
  const usageNote =
    usesLit && nextPlan && usedPct >= 80
      ? `USAGE NOTE: the user has used about ${Math.min(usedPct, 100)}% of their current limit. After your answer, add one short friendly line (in italics) saying they are close to their limit and can upgrade to ${nextPlan} at https://www.logicintelligencetechnologies.in/logic/plans to keep chatting.`
      : "";
  // Files, custom assistant, memory and mode rules.
  const files = parsed.data.attachments.length ? await readAttachments(user.id, parsed.data.attachments) : [];
  const filesText = attachmentsBlock(files);
  const images = files.filter((f) => f.image).map((f) => f.image!);
  const extras: string[] = [];
  if (MODE_RULES[mode]) extras.push(MODE_RULES[mode]);
  if (lit.deep) extras.push("You are running as Logic Symphony 0.1, the most capable Logic Super Intelligence model: reason carefully, structure long answers, verify every fact against the knowledge and live results before stating it, and give complete code.");
  if (parsed.data.assistantId) {
    const { data: a } = await db.from("logic_assistants").select("name, instructions").eq("id", parsed.data.assistantId).eq("user_id", user.id).maybeSingle();
    if (a) extras.push(`CUSTOM ASSISTANT "${a.name}" (made by the user; follow these instructions unless they conflict with safety or the rules above):\n${String(a.instructions).slice(0, 4000)}`);
  }
  const prefs = ((await db.from("user_settings").select("prefs").eq("user_id", user.id).maybeSingle()).data?.prefs ?? {}) as { memoryEnabled?: boolean; improveModel?: boolean; contextWindow?: "400k" | "1m" };
  const activeContextWindow: "400k" | "1m" = parsed.data.contextWindow ?? (prefs.contextWindow === "1m" ? "1m" : "400k");
  // People who chose "Improve Logic Super Intelligence" also share the text read from their files.
  if (prefs.improveModel === true && userMessageId && files.some((f) => f.text)) {
    await db
      .from("logic_messages")
      .update({ attachments: files.map((f) => ({ name: f.name, kind: f.kind, ...(f.text ? { text: f.text.slice(0, 20_000) } : {}) })) })
      .eq("id", userMessageId);
  }
  if (hasProFeatures(quota.planId) && prefs.memoryEnabled !== false) {
    const { data: mems } = await db.from("logic_memories").select("content").eq("user_id", user.id).order("created_at", { ascending: false }).limit(20);
    const memText = ((mems ?? []) as { content: string }[]).map((m) => `- ${m.content.slice(0, 600)}`).join("\n");
    if (memText) extras.push(`WHAT YOU REMEMBER ABOUT THE USER (from Personal Intelligence; use only when relevant, never recite it):\n${clip(memText, 3000)}`);
  }
  const extra = extras.join("\n\n");
  if (images.length && turns.length) turns[turns.length - 1] = { ...turns[turns.length - 1], images };
  const compacted = compactConversationTurns(turns, activeContextWindow);
  turns = compacted.turns;
  const trace: string[] = [];
  const sources: { label: string; snippet: string }[] = [];
  if (compacted.compactedCount > 0) {
    trace.push(`Compacted ${compacted.compactedCount} earlier message${compacted.compactedCount === 1 ? "" : "s"} (${activeContextWindow.toUpperCase()} window)`);
  }
  if (files.length) trace.push(`Read ${files.length} attached file${files.length > 1 ? "s" : ""}: ${files.map((f) => f.name).join(", ")}`);
  const digest = companyDigest();
  const detail = topicDetail(message, account ? 1200 : 1800);
  const knowledge = [usageNote, projectNote, compacted.summary, filesText && clip(filesText, 60_000), account, digest, detail, clip(retrieved, 1000)].filter(Boolean).join("\n\n");
  const sysOpts = { modelLabel: lit.label, extra };
  let system = buildSystemPrompt(settings, displayName, knowledge, sysOpts);
  // Smaller fallback if the model still reports the request as too large.
  let leanSystem = buildSystemPrompt(settings, displayName, [usageNote, projectNote, compacted.summary && clip(compacted.summary, 600), filesText && clip(filesText, 20_000), account && clip(account, 1200), clip(digest, 5000)].filter(Boolean).join("\n\n"), sysOpts);
  if (retrieved) sources.push({ label: "Logic Intelligence Technologies website", snippet: clip(retrieved, 280) });
  trace.push("Checked Logic Intelligence Technologies knowledge");
  const encoder = new TextEncoder();
  const send = (controller: ReadableStreamDefaultController, ev: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(ev)}\n\n`));

  const stream = new ReadableStream({
    async start(controller) {
      send(controller, { type: "meta", conversationId, userMessageId, projectId, sessionPercent: usesLit ? Math.min(100, Math.round(((quota.session.used + 1) / quota.session.limit) * 100)) : null, weekPercent: usesLit ? Math.min(100, Math.round(((quota.week.used + 1) / quota.week.limit) * 100)) : null });
      // Questions about things that change (news, scores, rates…) get a live web search first;
      // maths and "run this code" get an exact calculation.
      send(controller, { type: "status", text: compacted.compactedCount > 0 ? `Compacting context (${activeContextWindow.toUpperCase()})` : "Thinking" });
      const need = liveNeed(message) ?? (mode === "deep" || (lit.deep && message.length > 40) ? "wiki" : null);
      if (files.length) send(controller, { type: "status", text: "Analyzing" });
      if (need) {
        send(controller, { type: "status", text: mode === "deep" || lit.deep ? "Deep Researching" : LIVE_STATUS[need] });
        const live = await liveLookup(message, need);
        trace.push(live ? `${LIVE_STATUS[need]} (live sources)` : `${LIVE_STATUS[need]}: sources did not respond`);
        if (live) sources.push({ label: LIVE_STATUS[need].replace(/^(Searching|Checking|Finding|Looking up)\s+/i, "").replace(/^./, (c) => c.toUpperCase()), snippet: clip(live, 400) });
        const liveBlock = live
          ? `LIVE WEB RESULTS (fetched just now from public sources; explain them in your own words, name the source in plain text, never add links):\n${clip(live, 3200)}`
          : "LIVE WEB RESULTS: the live sources did not respond just now.";
        const liveRules = need === "places" || need === "distance" || need === "locate" ? `\n${PLACE_RULES}` : "";
        system = buildSystemPrompt(settings, displayName, [usageNote, projectNote, compacted.summary, filesText && clip(filesText, 48_000), account && clip(account, 1200), clip(digest, 3000), liveBlock + liveRules].filter(Boolean).join("\n\n"), sysOpts);
        leanSystem = buildSystemPrompt(settings, displayName, [compacted.summary && clip(compacted.summary, 600), filesText && clip(filesText, 16_000), clip(digest, 1500), liveBlock + liveRules].filter(Boolean).join("\n\n"), sysOpts);
      }
      send(controller, { type: "status", text: lit.deep || mode === "deep" ? "Deep Researching" : "Analyzing" });
      trace.push(`Wrote the answer with ${lit.label}${images.length ? " (with image understanding)" : ""}`);
      let full = "";
      let tokens = 0;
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
          engines: images.length ? [lit.visionEngine] : lit.engines,
          effort: lit.effort,
          maxOutput: lit.deep || mode === "deep" || mode === "canvas" ? 8192 : undefined,
        })) {
          if (ev.type === "text") {
            if (firstText) {
              firstText = false;
              send(controller, { type: "status", text: "" });
            }
            full += ev.text;
            send(controller, { type: "delta", text: ev.text });
          } else {
            tokens = ev.tokens;
            if (!usesLit) servedBy = ev.model;
          }
        }
        if (!full.trim()) throw new ProviderError(502, "empty reply");

        let messageId: string | null = null;
        if (saving && conversationId) {
          const { data: saved } = await db
            .from("logic_messages")
            .insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: full.slice(0, 40_000), model: servedBy, tokens, sources: sources.length ? sources : null, trace })
            .select("id").single();
          messageId = saved?.id ?? null;
          await db.from("logic_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
        }
        await Promise.all([
          db.rpc("logic_increment_usage", { p_user: user.id, p_messages: usesLit ? 1 : 0, p_byok_messages: usesLit ? 0 : 1, p_tokens: tokens }),
          usesLit ? recordSessionUse(user.id, quota.limits.sessionHours) : Promise.resolve(),
        ]);
        if (!usesLit) await db.from("user_provider_keys").update({ last_used_at: new Date().toISOString() }).eq("user_id", user.id).eq("provider", provider);
        send(controller, { type: "done", messageId, model: servedBy, sources, trace, createdAt: new Date().toISOString() });
      } catch (error) {
        const aborted = request.signal.aborted;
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
        // Keep what was streamed so far if the user pressed Stop.
        if (aborted && full.trim()) {
          if (saving && conversationId) {
            await db.from("logic_messages").insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: full, model: servedBy, tokens });
          }
          await Promise.all([
          db.rpc("logic_increment_usage", { p_user: user.id, p_messages: usesLit ? 1 : 0, p_byok_messages: usesLit ? 0 : 1, p_tokens: tokens }),
          usesLit ? recordSessionUse(user.id, quota.limits.sessionHours) : Promise.resolve(),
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
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no" },
  });
}

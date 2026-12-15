import { z } from "zod";
import { rateLimit } from "@/lib/ai/rate-limit";
import { LOGIC_AI, type ProviderId } from "@/config/logic-ai";
import { embedQuery, formatRetrievedContext, retrieveKnowledge } from "@/lib/ai/rag";
import { LOGIC_MODEL_NAME, buildSystemPrompt, dailyLimitFor, db, getProviderKey, getSignedInUser, loadSettings, usageToday } from "@/lib/logic/server";
import { ProviderError, streamReply, type ChatTurn } from "@/lib/logic/providers";
import { clip, companyDigest, fitTurns, topicDetail } from "@/lib/logic/knowledge";
import { accountContext, asksAboutAccount } from "@/lib/logic/account-context";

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
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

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

  if (!(await rateLimit(`logic:chat:${user.id}`, LOGIC_AI.perMinute, 60_000))) {
    return json(429, { error: "You're sending messages quickly. Please wait a moment." });
  }

  const settings = await loadSettings(user.id);
  const [usage, quota] = await Promise.all([usageToday(user.id), dailyLimitFor(user)]);
  const usedToday = usage.messages + usage.byok;
  if (settings.wellbeing.dailyLimit && usedToday >= settings.wellbeing.dailyLimit) {
    return json(429, { error: `You've reached the daily limit you set in Well-being (${settings.wellbeing.dailyLimit} messages). You can change it in Settings.`, code: "wellbeing" });
  }
  const usesLit = provider === "lit";
  if (usesLit && usage.messages >= quota.limit) {
    return json(429, {
      error: `You've used today's ${quota.limit} Logic Super Intelligence messages. They reset at midnight IST.`,
      code: "quota",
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
    const { data: inserted } = await db.from("logic_messages").insert({ conversation_id: conversationId, user_id: user.id, role: "user", content: message }).select("id").single();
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
  const digest = companyDigest();
  const detail = topicDetail(message, account ? 1800 : 2600);
  const knowledge = [projectNote, account, digest, detail, clip(retrieved, 1500)].filter(Boolean).join("\n\n");
  const system = buildSystemPrompt(settings, displayName, knowledge);
  // Smaller fallback if the model still reports the request as too large.
  const leanSystem = buildSystemPrompt(settings, displayName, [projectNote, account && clip(account, 1200), clip(digest, 5000)].filter(Boolean).join("\n\n"));
  turns = fitTurns(turns, 3000);
  const encoder = new TextEncoder();
  const send = (controller: ReadableStreamDefaultController, ev: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(ev)}\n\n`));

  const stream = new ReadableStream({
    async start(controller) {
      send(controller, { type: "meta", conversationId, userMessageId, projectId, limit: usesLit ? quota.limit : null, used: usesLit ? usage.messages + 1 : null });
      let full = "";
      let tokens = 0;
      let servedBy = usesLit ? LOGIC_MODEL_NAME : model;
      try {
        for await (const ev of streamReply({ provider: provider as ProviderId, model, apiKey, system, leanSystem, turns, signal: request.signal })) {
          if (ev.type === "text") {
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
            .insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: full.slice(0, 40_000), model: servedBy, tokens })
            .select("id").single();
          messageId = saved?.id ?? null;
          await db.from("logic_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
        }
        await db.rpc("logic_increment_usage", { p_user: user.id, p_messages: usesLit ? 1 : 0, p_byok_messages: usesLit ? 0 : 1, p_tokens: tokens });
        if (!usesLit) await db.from("user_provider_keys").update({ last_used_at: new Date().toISOString() }).eq("user_id", user.id).eq("provider", provider);
        send(controller, { type: "done", messageId, model: servedBy });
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
          console.warn("[logic-ai] reply failed", provider, error instanceof Error ? error.message : "unknown");
          send(controller, { type: "error", error: msg });
        }
        // Keep what was streamed so far if the user pressed Stop.
        if (aborted && full.trim()) {
          if (saving && conversationId) {
            await db.from("logic_messages").insert({ conversation_id: conversationId, user_id: user.id, role: "assistant", content: full, model: servedBy, tokens });
          }
          await db.rpc("logic_increment_usage", { p_user: user.id, p_messages: usesLit ? 1 : 0, p_byok_messages: usesLit ? 0 : 1, p_tokens: tokens });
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

import { CONSOLE_USAGE_DAYS, CONSOLE_USAGE_FIELDS, CONSOLE_USAGE_ROWS } from "@/config/console-usage";
import { MODEL_ID_VALUES, normalizeModelInput } from "@/config/logic-models";
import { randomBytes } from "node:crypto";
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/ai/rate-limit";
import { db, getSignedInUser, usageLimitsFor } from "@/lib/logic/server";
import { ATTACH, attachmentType, checkAttachment, extOf } from "@/config/logic-attachments";
import { verifyMagicBytes } from "@/lib/storage/magic-bytes";
import { assistantLimit, hasProFeatures } from "@/config/logic-models";
import type { User } from "@supabase/supabase-js";
import { apiKeyLimit, generateApiKey, VALID_KEY_SCOPES } from "@/lib/logic/api-keys";
import { isRouteCallerSuperAdmin } from "@/lib/auth/is-super-admin";
import { buildTrainingExport } from "@/lib/logic/training";
import { classifyMemoryType, loadUserLangMemories } from "@/lib/lang/memory";
import { notifyApiKeyCreated } from "@/lib/notifications/orchestrator";

/**
 * One route for the smaller Logic Super Intelligence actions (keeps the
 * Vercel function count low):
 *   shares, ratings, memories, assistants, upload-url, legal-report, branch,
 *   prefs, import-chats, api-keys, training-export (super admin).
 */
export const runtime = "nodejs";

const ok = (body: unknown = { ok: true }) => NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
const fail = (status: number, error: string, extra: Record<string, unknown> = {}) =>
  NextResponse.json({ error, ...extra }, { status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "60" } : {}) } });
const uuid = z.string().uuid();

type Ctx = { params: Promise<{ action: string[] }> };

async function auth(): Promise<User | null> {
  return getSignedInUser();
}

async function body<T>(request: Request, schema: z.ZodType<T>): Promise<T | null> {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  return parsed.success ? parsed.data : null;
}

/* ---------------------------------- GET ---------------------------------- */

export async function GET(_request: Request, { params }: Ctx) {
  const user = await auth();
  if (!user) return fail(401, "Sign in required");
  const [action] = (await params).action;

  if (action === "shares") {
    const { data } = await db.from("logic_shares").select("slug, title, created_at, conversation_id").eq("user_id", user.id).is("revoked_at", null).order("created_at", { ascending: false }).limit(100);
    return ok({ shares: data ?? [] });
  }
  if (action === "memories") {
    const memories = await loadUserLangMemories(user.id, 200);
    return ok({ memories });
  }
  if (action === "assistants") {
    const { data } = await db.from("logic_assistants").select("id, name, description, instructions, starter, default_model, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(100);
    return ok({ assistants: data ?? [] });
  }
  if (action === "api-keys") {
    const [{ data }, quota, { data: usage }] = await Promise.all([
      db
        .from("logic_api_keys")
        .select("id, name, prefix, last4, requests, scopes, expires_at, source_label, created_at, last_used_at")
        .eq("user_id", user.id)
        .is("revoked_at", null)
        .order("created_at", { ascending: false }),
      usageLimitsFor(user),
      db
        .from("api_usage_logs")
        .select(CONSOLE_USAGE_FIELDS)
        .eq("user_id", user.id)
        .gte("created_at", new Date(Date.now() - CONSOLE_USAGE_DAYS * 86_400_000).toISOString())
        .order("created_at", { ascending: false })
        .limit(CONSOLE_USAGE_ROWS),
    ]);
    return ok({ keys: data ?? [], limit: apiKeyLimit(quota.planId, quota.unlimited), planId: quota.planId, usage: usage ?? [], unlimited: quota.unlimited, sessionPercent: quota.session.percent, weekPercent: quota.week.percent });
  }
  if (action === "training-export") {
    if (!(await isRouteCallerSuperAdmin())) return fail(404, "Not found");
    const jsonl = await buildTrainingExport();
    return new NextResponse(jsonl, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Content-Disposition": `attachment; filename="logic-training-${new Date().toISOString().slice(0, 10)}.jsonl"`,
        "Cache-Control": "no-store",
      },
    });
  }
  if (action === "prefs") {
    const [{ data }, quota] = await Promise.all([db.from("user_settings").select("prefs").eq("user_id", user.id).maybeSingle(), usageLimitsFor(user)]);
    return ok({ prefs: data?.prefs ?? {}, planId: quota.planId, planName: quota.planName, until: quota.until, pro: hasProFeatures(quota.planId) });
  }
  return fail(404, "Not found");
}

/* ---------------------------------- POST --------------------------------- */

const Rating = z.object({
  messageId: uuid,
  value: z.union([z.literal(1), z.literal(-1)]),
  reasons: z.array(z.string().max(40)).max(6).default([]),
  comment: z.string().max(2000).optional().default(""),
  consent: z.boolean().default(false),
});
const Memory = z.object({ content: z.string().trim().min(1).max(8000), source: z.enum(["import", "chat", "manual"]).default("manual") });
const Assistant = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(300).optional().default(""),
  instructions: z.string().trim().min(1).max(4000),
  starter: z.string().trim().max(300).optional().default(""),
  default_model: z.preprocess(normalizeModelInput, z.enum(MODEL_ID_VALUES)).optional().default("swift"),
});
const Upload = z.object({ name: z.string().min(1).max(200), size: z.number().int().positive(), type: z.string().max(120).optional().default("") });
const Legal = z.object({ messageId: uuid.optional(), reason: z.string().trim().min(1).max(80), details: z.string().trim().min(5).max(4000) });
const Branch = z.object({ conversationId: uuid, messageId: uuid });
const Share = z.object({ conversationId: uuid });
const Tts = z.object({
  text: z.string().trim().min(1).max(3800),
  voice: z.enum(["hannah", "autumn", "diana"]).default("hannah"),
});
const Prefs = z.object({
  theme: z.enum(["system", "light", "dark"]).optional(),
  contextWindow: z.enum(["400k", "1m"]).optional(),
  memoryEnabled: z.boolean().optional(),
  voice: z
    .object({
      voiceName: z.string().max(120).optional(),
      rate: z.number().min(0.7).max(1.5).optional(),
      autoRead: z.boolean().optional(),
      inputDeviceId: z.string().max(128).optional(),
      preferredLang: z.enum(["en", "ta", "tanglish"]).optional(),
      interrupt: z.boolean().optional(),
      guidedVision: z.boolean().optional(),
    })
    .optional(),
  browser: z
    .object({
      mode: z.enum(["auto", "chrome", "remote"]).optional(),
      permissions: z.enum(["ask", "allow"]).optional(),
      webSearchDefault: z.boolean().optional(),
      autoExpandSources: z.boolean().optional(),
      citationStyle: z.enum(["inline", "compact"]).optional(),
    })
    .optional(),
  task: z.object({ enabled: z.boolean().optional(), network: z.boolean().optional() }).optional(),
  planCelebrated: z.string().max(80).optional(),
  defaultModel: z.preprocess(normalizeModelInput, z.enum(MODEL_ID_VALUES)).optional(),
  avatarStyle: z.enum(["logo", "initials", "photo", "kinetic-orb", "glass-monogram", "aurora-wave", "geometric-pulse"]).optional(),
  avatar: z
    .object({
      style: z.enum(["photo", "kinetic-orb", "glass-monogram", "aurora-wave", "geometric-pulse", "logo"]).optional(),
      accent: z.enum(["cobalt", "violet", "teal", "aurora"]).optional(),
      animated: z.boolean().optional(),
      activityHalo: z.boolean().optional(),
    })
    .optional(),
  desktop: z
    .object({
      keepInTray: z.boolean().optional(),
      globalShortcut: z.string().max(40).optional(),
      soundEffects: z.enum(["subtle", "crisp", "off"]).optional(),
      hapticFeedback: z.boolean().optional(),
      streamHaptic: z.boolean().optional(),
    })
    .optional(),
  improveModel: z.boolean().optional(),
  improveAskedAt: z.string().max(40).optional(),
  appOnboardedAt: z.string().max(40).nullable().optional(),
});
const ImportChats = z.object({
  conversations: z
    .array(z.object({ title: z.string().max(200).default("Imported chat"), messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(40_000) })).min(1).max(400) }))
    .min(1)
    .max(200),
});

/** Keys under prefs that only Pro, Max and Enterprise can change. */
const PRO_KEYS = ["memoryEnabled", "voice", "browser", "task"] as const;

function slug(): string {
  return randomBytes(16).toString("base64url").slice(0, 22);
}

export async function POST(request: Request, { params }: Ctx) {
  const user = await auth();
  if (!user) return fail(401, "Sign in required");
  const [action] = (await params).action;
  if (!(await rateLimit(`logic:act:${user.id}`, 60, 60_000))) return fail(429, "Too many requests. Please wait a moment.");

  if (action === "upload") {
    if (!(await rateLimit(`logic:upload:${user.id}`, 20, 60_000))) return fail(429, "Too many uploads. Please wait a moment.");
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return fail(422, "Please attach a file.");
    const bad = checkAttachment(file.name, file.size, file.type);
    if (bad) return fail(422, bad);
    const type = attachmentType(file.name);
    if (!type) return fail(422, "Unsupported file type.");
    const buf = Buffer.from(await file.arrayBuffer());
    const magicErr = verifyMagicBytes(type.kind, buf, extOf(file.name));
    if (magicErr) return fail(422, `Could not read "${file.name}": ${magicErr}`);
    const path = `${user.id}/${Date.now()}-${randomBytes(6).toString("hex")}.${extOf(file.name)}`;
    const { error } = await db.storage.from(ATTACH.bucket).upload(path, buf, { contentType: type.mime, upsert: false });
    if (error) return fail(500, "Could not store the file. Please try again.");
    return ok({ path, name: file.name, size: file.size });
  }

  if (action === "transcribe") {
    if (!(await rateLimit(`logic:stt:${user.id}`, 30, 60_000))) return fail(429, "Too many voice requests. Please wait a moment.");
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File) || file.size <= 0) return fail(422, "No audio recorded.");
    if (file.size > 8 * 1024 * 1024) return fail(422, "Voice clip must be under 8 MB.");
    const key = process.env.GROQ_API_KEY?.trim();
    if (!key) return fail(503, "Voice transcription unavailable");

    const groqForm = new FormData();
    groqForm.append("file", file, file.name || "voice.webm");
    groqForm.append("model", "whisper-large-v3-turbo");
    groqForm.append("response_format", "json");
    const langHint = form?.get("lang");
    if (typeof langHint === "string" && /^[a-z]{2}(-[A-Z]{2})?$/.test(langHint) && !langHint.startsWith("en")) {
      groqForm.append("language", langHint.slice(0, 2));
    }

    const upstream = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: groqForm,
      signal: AbortSignal.timeout(18_000),
    }).catch(() => null);
    if (!upstream || !upstream.ok) return fail(503, "Could not transcribe voice clip right now.");
    const parsed = (await upstream.json().catch(() => ({}))) as { text?: string };
    return ok({ text: String(parsed.text ?? "").trim() });
  }

  switch (action) {
    case "wallet-settings": {
      // Logic Console auto-reload preferences (whole rupees in, exact paise stored).
      const b = await body(
        request,
        z.object({
          enabled: z.boolean(),
          thresholdRupees: z.number().int().min(0).max(50_000),
          amountRupees: z.number().int().min(100).max(50_000),
          monthlyCapRupees: z.number().int().min(100).max(500_000),
        }),
      );
      if (!b) return fail(422, "Reload amount must be ₹100–₹50,000; threshold up to ₹50,000; monthly cap ₹100–₹5,00,000.");
      if (b.enabled && b.monthlyCapRupees < b.amountRupees) return fail(422, "The monthly cap must be at least the reload amount.");
      const { error } = await db.from("credit_wallets").upsert(
        {
          user_id: user.id,
          auto_reload_enabled: b.enabled,
          auto_reload_threshold_paise: b.thresholdRupees * 100,
          auto_reload_amount_paise: b.amountRupees * 100,
          auto_reload_monthly_cap_paise: b.monthlyCapRupees * 100,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
      if (error) return fail(500, "Could not save auto-reload settings.");
      return ok({ saved: true });
    }
    case "tts": {
      const b = await body(request, Tts);
      if (!b) return fail(422, "Invalid text");
      const key = process.env.GROQ_API_KEY?.trim();
      if (!key) return fail(503, "Voice engine unavailable");
      const upstream = await fetch("https://api.groq.com/openai/v1/audio/speech", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "canopylabs/orpheus-v1-english",
          voice: b.voice,
          input: b.text.slice(0, 3800),
          response_format: "wav",
        }),
        signal: AbortSignal.timeout(15_000),
      }).catch(() => null);
      if (!upstream || !upstream.ok) return fail(503, "Neural TTS unavailable");
      const audio = await upstream.arrayBuffer();
      return new NextResponse(audio, {
        status: 200,
        headers: {
          "Content-Type": upstream.headers.get("content-type") || "audio/wav",
          "Cache-Control": "no-store",
        },
      });
    }

    case "shares": {
      const b = await body(request, Share);
      if (!b) return fail(422, "Invalid request");
      const { data: convo } = await db.from("logic_conversations").select("id, title").eq("id", b.conversationId).eq("user_id", user.id).maybeSingle();
      if (!convo) return fail(404, "Conversation not found");
      const { data: existing } = await db.from("logic_shares").select("slug").eq("conversation_id", b.conversationId).eq("user_id", user.id).is("revoked_at", null).maybeSingle();
      const s = existing?.slug ?? slug();
      if (!existing) {
        const { error } = await db.from("logic_shares").insert({ slug: s, conversation_id: b.conversationId, user_id: user.id, title: convo.title });
        if (error) return fail(500, "Could not create the link");
      }
      return ok({ slug: s, url: `${new URL(request.url).origin}/share/${s}` });
    }

    case "ratings": {
      const b = await body(request, Rating);
      if (!b) return fail(422, "Invalid request");
      const { data: msg } = await db.from("logic_messages").select("id").eq("id", b.messageId).eq("user_id", user.id).eq("role", "assistant").maybeSingle();
      if (!msg) return fail(404, "Reply not found");
      const [{ error }] = await Promise.all([
        db.from("logic_message_ratings").upsert({ message_id: b.messageId, user_id: user.id, value: b.value, reasons: b.reasons, comment: b.comment || null, consent: b.consent }, { onConflict: "message_id,user_id" }),
        db.from("logic_messages").update({ feedback: b.value }).eq("id", b.messageId).eq("user_id", user.id),
      ]);
      if (error) return fail(500, "Could not save your rating");
      return ok();
    }

    case "memories": {
      const quota = await usageLimitsFor(user);
      if (!hasProFeatures(quota.planId)) return fail(403, "Personal Intelligence is part of the Pro and Max plans.", { code: "upgrade" });
      const b = await body(request, Memory);
      if (!b) return fail(422, "Please paste some text first.");
      // Long imports are split into readable chunks.
      const parts = b.content.length > 1500 ? b.content.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean) : [b.content];
      const sliced = parts.slice(0, 60).map((content) => content.slice(0, 8000));
      const typedRows = sliced.map((content) => ({
        user_id: user.id,
        content,
        source: b.source,
        memory_type: classifyMemoryType(content),
      }));
      let { error } = await db.from("logic_memories").insert(typedRows);
      if (error && (error.code === "42703" || error.code === "PGRST204" || /memory_type/i.test(error.message))) {
        const legacyRows = sliced.map((content) => ({ user_id: user.id, content, source: b.source }));
        error = (await db.from("logic_memories").insert(legacyRows)).error;
      }
      if (error) return fail(500, "Could not save the memory");
      return ok({ added: sliced.length });
    }

    case "assistants": {
      const b = await body(request, Assistant);
      if (!b) return fail(422, "Name and instructions are required.");
      const quota = await usageLimitsFor(user);
      const { count } = await db.from("logic_assistants").select("id", { count: "exact", head: true }).eq("user_id", user.id);
      const limit = assistantLimit(quota.planId);
      if ((count ?? 0) >= limit) return fail(403, `Your plan includes ${limit} custom assistant${limit > 1 ? "s" : ""}. Upgrade for more.`, { code: "upgrade" });
      const { data, error } = await db.from("logic_assistants").insert({ user_id: user.id, name: b.name, description: b.description || null, instructions: b.instructions, starter: b.starter || null, default_model: b.default_model }).select("id").single();
      if (error) return fail(500, "Could not save the assistant");
      return ok({ id: data.id });
    }

    case "upload-url": {
      const b = await body(request, Upload);
      if (!b) return fail(422, "Invalid file");
      const bad = checkAttachment(b.name, b.size, b.type);
      if (bad) return fail(422, bad);
      if (!(await rateLimit(`logic:upload:${user.id}`, 20, 60_000))) return fail(429, "Too many uploads. Please wait a moment.");
      const path = `${user.id}/${Date.now()}-${randomBytes(6).toString("hex")}.${extOf(b.name)}`;
      const { data, error } = await db.storage.from(ATTACH.bucket).createSignedUploadUrl(path);
      if (error || !data) return fail(500, "Could not prepare the upload");
      return ok({ path, token: data.token, signedUrl: data.signedUrl });
    }

    case "legal-report": {
      const b = await body(request, Legal);
      if (!b) return fail(422, "Please describe the issue.");
      const report = `${b.details}\n\nReply id: ${b.messageId ?? "n/a"}`;
      const { data: same } = await db.from("support_tickets").select("id").eq("user_id", user.id).eq("status", "Open").eq("message", report).limit(1).maybeSingle();
      if (same) return ok();
      const { error } = await db.from("support_tickets").insert({
        user_id: user.id,
        subject: `Legal issue report: ${b.reason}`.slice(0, 200),
        message: report,
        status: "Open",
        requester_email: user.email,
        requester_name: (user.user_metadata?.full_name as string | undefined) ?? null,
        source: "logic_legal_report",
        priority: "High",
      });
      if (error) return fail(500, "Could not send the report");
      return ok();
    }

    case "branch": {
      const b = await body(request, Branch);
      if (!b) return fail(422, "Invalid request");
      const { data: convo } = await db.from("logic_conversations").select("id, title, project_id").eq("id", b.conversationId).eq("user_id", user.id).maybeSingle();
      if (!convo) return fail(404, "Conversation not found");
      const { data: upto } = await db.from("logic_messages").select("created_at").eq("id", b.messageId).eq("conversation_id", b.conversationId).maybeSingle();
      if (!upto) return fail(404, "Message not found");
      const { data: msgs } = await db.from("logic_messages").select("role, content, model, created_at").eq("conversation_id", b.conversationId).lte("created_at", upto.created_at).order("created_at", { ascending: false }).limit(400);
      const { data: created, error } = await db.from("logic_conversations").insert({ user_id: user.id, title: `Branch · ${convo.title}`.slice(0, 120), project_id: convo.project_id }).select("id").single();
      if (error || !created) return fail(500, "Could not branch the chat");
      const rows = ((msgs ?? []) as { role: string; content: string; model: string | null; created_at: string }[]).reverse().map((m) => ({ conversation_id: created.id, user_id: user.id, role: m.role, content: m.content, model: m.model, created_at: m.created_at }));
      if (rows.length) {
        const { error: copyError } = await db.from("logic_messages").insert(rows);
        if (copyError) {
          await db.from("logic_conversations").delete().eq("id", created.id).eq("user_id", user.id);
          return fail(500, "Could not copy the chat");
        }
      }
      return ok({ conversationId: created.id });
    }

    case "continue-share": {
      const b = await body(request, z.object({ slug: z.string().regex(/^[A-Za-z0-9_-]{10,40}$/) }));
      if (!b) return fail(422, "Invalid link");
      const { data: share } = await db.from("logic_shares").select("conversation_id, title").eq("slug", b.slug).is("revoked_at", null).maybeSingle();
      if (!share) return fail(404, "This shared chat is no longer available.");
      const { data: msgs } = await db.from("logic_messages").select("role, content, model, created_at").eq("conversation_id", share.conversation_id).order("created_at", { ascending: false }).limit(400);
      const { data: created, error } = await db.from("logic_conversations").insert({ user_id: user.id, title: `Shared · ${share.title ?? "chat"}`.slice(0, 120) }).select("id").single();
      if (error || !created) return fail(500, "Could not copy the chat");
      const rows = ((msgs ?? []) as { role: string; content: string; model: string | null; created_at: string }[]).reverse().map((m) => ({ conversation_id: created.id, user_id: user.id, role: m.role, content: m.content, model: m.model, created_at: m.created_at }));
      if (rows.length) {
        const { error: copyError } = await db.from("logic_messages").insert(rows);
        if (copyError) {
          await db.from("logic_conversations").delete().eq("id", created.id).eq("user_id", user.id);
          return fail(500, "Could not copy the chat");
        }
      }
      return ok({ conversationId: created.id });
    }

    case "api-keys": {
      const b = await body(
        request,
        z.object({
          name: z.string().trim().min(1).max(60),
          scopes: z.array(z.enum(VALID_KEY_SCOPES)).min(1).max(8).optional(),
          expires_in_days: z.number().int().min(1).max(365).nullable().optional(),
          source_label: z.string().trim().min(1).max(40).optional(),
        }),
      );
      if (!b) return fail(422, "Give the key a name (up to 60 characters).");
      const [quota, { count }] = await Promise.all([
        usageLimitsFor(user),
        db.from("logic_api_keys").select("id", { count: "exact", head: true }).eq("user_id", user.id).is("revoked_at", null),
      ]);
      const limit = apiKeyLimit(quota.planId, quota.unlimited);
      if (limit === 0) return fail(403, "API keys are unavailable on this plan.", { code: "upgrade" });
      // Like other AI consoles: add funds (or hold a paid plan) before creating an API key.
      if (quota.planId === "included" && !(await isRouteCallerSuperAdmin())) {
        const { walletAvailablePaise } = await import("@/lib/billing/wallet-store");
        if ((await walletAvailablePaise(user.id)) <= 0) {
          return fail(402, "Add funds to your Logic Console wallet, or choose a paid plan, before creating an API key.", { code: "add_funds" });
        }
      }
      if ((count ?? 0) >= limit) return fail(403, `You can have up to ${limit} active keys on your current plan. Delete one or upgrade to create another.`);
      const k = generateApiKey();
      const scopes = b.scopes?.length ? b.scopes : ["messages", "mcp:read", "mcp:ask", "files"];
      const expiresAt = b.expires_in_days ? new Date(Date.now() + b.expires_in_days * 86_400_000).toISOString() : null;
      const { data, error } = await db
        .from("logic_api_keys")
        .insert({
          user_id: user.id,
          name: b.name,
          key_hash: k.hash,
          prefix: k.prefix,
          last4: k.last4,
          scopes,
          expires_at: expiresAt,
          source_label: b.source_label ?? "console",
        })
        .select("id, name, prefix, last4, requests, scopes, expires_at, source_label, created_at, last_used_at")
        .single();
      if (error || !data) return fail(500, "Could not create the key");
      after(() => notifyApiKeyCreated({
        userId: user.id,
        email: user.email,
        keyName: b.name,
      }).catch(() => undefined));
      // The full key is returned once and never stored.
      return ok({ key: k.key, record: data });
    }

    case "import-chats": {
      const b = await body(request, ImportChats);
      if (!b) return fail(422, "We couldn't read that export. Use a conversations .json or .zip from your AI provider.");
      let made = 0;
      for (const c of b.conversations) {
        const { data: created } = await db.from("logic_conversations").insert({ user_id: user.id, title: `Imported · ${c.title}`.slice(0, 120) }).select("id").single();
        if (!created) continue;
        const base = Date.now() - c.messages.length * 1000;
        const { error: importError } = await db.from("logic_messages").insert(c.messages.map((m, i) => ({ conversation_id: created.id, user_id: user.id, role: m.role, content: m.content, created_at: new Date(base + i * 1000).toISOString() })));
        if (importError) {
          await db.from("logic_conversations").delete().eq("id", created.id).eq("user_id", user.id);
          continue;
        }
        made++;
      }
      if (!made) return fail(500, "Could not import these chats. Please try again.");
      return ok({ imported: made });
    }

    default:
      return fail(404, "Not found");
  }
}

/* ---------------------------------- PATCH -------------------------------- */

export async function PATCH(request: Request, { params }: Ctx) {
  const user = await auth();
  if (!user) return fail(401, "Sign in required");
  const [action, id] = (await params).action;

  if (action === "assistants" && id && uuid.safeParse(id).success) {
    const b = await body(request, Assistant.partial());
    if (!b) return fail(422, "Invalid assistant update");
    const { error } = await db.from("logic_assistants").update(b).eq("id", id).eq("user_id", user.id);
    if (error) return fail(500, "Could not update assistant");
    return ok();
  }

  if (action === "memories" && id && uuid.safeParse(id).success) {
    const b = await body(request, z.object({ content: z.string().trim().min(1).max(8000), memory_type: z.enum(["semantic", "episodic", "procedural"]).optional() }));
    if (!b) return fail(422, "Invalid memory update");
    const { error } = await db.from("logic_memories").update(b).eq("id", id).eq("user_id", user.id);
    if (error) return fail(500, "Could not update memory");
    return ok();
  }

  if (action !== "prefs") return fail(404, "Not found");
  const b = await body(request, Prefs);
  if (!b) return fail(422, "Invalid settings");
  const touchesPro = PRO_KEYS.some((k) => b[k] !== undefined);
  if (touchesPro) {
    const quota = await usageLimitsFor(user);
    if (!hasProFeatures(quota.planId)) return fail(403, "Upgrade to Pro or Max to unlock this setting.", { code: "upgrade" });
  }
  const { data: row, error: readError } = await db.from("user_settings").select("prefs").eq("user_id", user.id).maybeSingle();
  // Writing without the present settings would erase all the others, the privacy choices included.
  if (readError) return fail(503, "Could not save. Please try again.");
  const prev = (row?.prefs ?? {}) as Record<string, unknown>;
  const next: Record<string, unknown> = { ...prev };
  for (const [k, v] of Object.entries(b)) {
    if (v === undefined) continue;
    next[k] = v && typeof v === "object" && !Array.isArray(v) ? { ...((prev[k] as object) ?? {}), ...v } : v;
  }
  const { error } = await db.from("user_settings").upsert({ user_id: user.id, prefs: next, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return fail(500, "Could not save");
  return ok({ prefs: next });
}

/* --------------------------------- DELETE -------------------------------- */

export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await auth();
  if (!user) return fail(401, "Sign in required");
  const [action, id] = (await params).action;
  if (action === "shares" && id) {
    const { error } = await db.from("logic_shares").update({ revoked_at: new Date().toISOString() }).eq("slug", id).eq("user_id", user.id);
    if (error) return fail(500, "Could not turn off this link. It still works; please try again.");
    return ok();
  }
  if (action === "memories") {
    if (id && !uuid.safeParse(id).success) return fail(422, "Invalid id");
    const q = db.from("logic_memories").delete().eq("user_id", user.id);
    const { error } = await (id ? q.eq("id", id) : q);
    if (error) return fail(500, "Could not delete. Please try again.");
    return ok();
  }
  if (action === "api-keys" && id && uuid.safeParse(id).success) {
    const { error } = await db.from("logic_api_keys").update({ revoked_at: new Date().toISOString() }).eq("id", id).eq("user_id", user.id);
    if (error) return fail(500, "Could not delete this key. It still works; please try again.");
    return ok();
  }
  if (action === "assistants" && id && uuid.safeParse(id).success) {
    const { error } = await db.from("logic_assistants").delete().eq("id", id).eq("user_id", user.id);
    if (error) return fail(500, "Could not delete this assistant. Please try again.");
    return ok();
  }
  if (action === "task-data") {
    const { data, error: readError } = await db.from("user_settings").select("prefs").eq("user_id", user.id).maybeSingle();
    if (readError) return fail(503, "Could not save. Please try again.");
    const prefs = { ...((data?.prefs ?? {}) as Record<string, unknown>), task: { enabled: false, network: false } };
    const { error } = await db.from("user_settings").upsert({ user_id: user.id, prefs, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
    if (error) return fail(500, "Could not save. Please try again.");
    return ok();
  }
  return fail(404, "Not found");
}

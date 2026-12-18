import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { z } from "zod";
import { logicModel } from "@/config/logic-models";
import { db, buildSystemPrompt, loadSettings, recordSessionUse, usageLimitsFor } from "@/lib/logic/server";
import { streamReply } from "@/lib/logic/providers";
import { dispatchUserNotification } from "@/lib/notifications/dispatch";
import { liveLookupRich, liveNeed } from "@/lib/logic/live-search";
import { clip } from "@/lib/logic/knowledge";
import { withQStashSignature } from "@/lib/qstash/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const Payload = z.object({
  taskId: z.string().uuid(),
  userId: z.string().uuid(),
});

async function handle(request: Request): Promise<Response> {
  const parsed = Payload.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid scheduled task payload" }, { status: 400 });

  const messageId = request.headers.get("upstash-message-id");
  if (!messageId || !/^[a-zA-Z0-9_-]{1,160}$/.test(messageId)) {
    return NextResponse.json({ error: "Missing QStash message identity" }, { status: 400 });
  }
  const { taskId, userId } = parsed.data;
  const runKey = `${taskId}:${messageId}`;
  const [{ data: task, error: taskError }, { data: userResult, error: userError }] = await Promise.all([
    db
      .from("user_tasks")
      .select("id, user_id, title, prompt, model_id, schedule, allow_network, status")
      .eq("id", taskId)
      .eq("user_id", userId)
      .maybeSingle(),
    supabaseAdmin.auth.admin.getUserById(userId),
  ]);
  if (taskError || userError) return NextResponse.json({ error: "Could not load scheduled task" }, { status: 503 });
  if (!task || !userResult.user || task.status !== "active" || task.schedule === "manual") {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const { data: run, error: claimError } = await db
    .from("user_task_runs")
    .insert({ task_id: taskId, user_id: userId, run_key: runKey, status: "processing" })
    .select("id")
    .maybeSingle();
  let runId = run?.id as string | undefined;
  if (claimError?.code === "23505") {
    const { data: existing, error: existingError } = await db
      .from("user_task_runs")
      .select("id, status, started_at")
      .eq("run_key", runKey)
      .maybeSingle();
    if (existingError || !existing) {
      return NextResponse.json({ error: "Could not inspect scheduled task run" }, { status: 503 });
    }
    if (existing.status !== "processing") return NextResponse.json({ ok: true, duplicate: true });
    if (Date.now() - new Date(existing.started_at).getTime() < 120_000) {
      return NextResponse.json({ error: "Scheduled task run is still processing" }, { status: 503 });
    }
    const { data: reclaimed, error: reclaimError } = await db
      .from("user_task_runs")
      .update({ started_at: new Date().toISOString(), error_code: null })
      .eq("id", existing.id)
      .eq("status", "processing")
      .eq("started_at", existing.started_at)
      .select("id")
      .maybeSingle();
    if (reclaimError || !reclaimed) return NextResponse.json({ error: "Scheduled task run is already claimed" }, { status: 503 });
    runId = reclaimed.id;
  } else if (claimError || !runId) {
    return NextResponse.json({ error: "Could not claim scheduled task run" }, { status: 503 });
  }

  const failRun = async (code: string) => {
    await db
      .from("user_task_runs")
      .update({ status: "failed", error_code: code, completed_at: new Date().toISOString() })
      .eq("id", runId);
  };

  let generationCompleted = false;
  try {
    const user = userResult.user;
    const [limits, settings] = await Promise.all([
      usageLimitsFor(user),
      loadSettings(userId),
    ]);
    if (!limits.quotaStoreAvailable) {
      return NextResponse.json({ error: "Usage protection is temporarily unavailable" }, { status: 503 });
    }
    if (limits.blocked) {
      await failRun("quota_exceeded");
      return NextResponse.json({ ok: true, skipped: "quota_exceeded" });
    }

    const model = logicModel(task.model_id);
    const liveKind = task.allow_network ? liveNeed(task.prompt) : null;
    const liveResult = liveKind
      ? await liveLookupRich(task.prompt, liveKind).catch(() => ({ text: null, sources: [] }))
      : { text: null, sources: [] };
    const liveContext = liveResult.text
      ? `User-enabled live research (${liveKind}):\n${clip(liveResult.text, 2400)}`
      : "";
    const system = buildSystemPrompt(settings, user.user_metadata?.full_name ?? user.email ?? "Logic user", liveContext, {
      modelLabel: model.label,
      extra: "This is an explicitly scheduled task created by the account owner. Complete only the task prompt. Do not claim that external actions were taken unless confirmed.",
    });
    let response = "";
    let tokens = 0;
    for await (const event of streamReply({
      provider: "lit",
      model: "auto",
      system,
      turns: [{ role: "user", content: task.prompt }],
      engines: model.engines,
      effort: model.effort,
      maxOutput: 1600,
    })) {
      if (event.type === "text") response += event.text;
      else if (event.type === "done") tokens = event.tokens;
    }
    if (!response.trim()) throw new Error("empty_model_response");
    generationCompleted = true;

    const { error: usageError } = await db.rpc("logic_increment_usage", {
      p_user: userId,
      p_messages: 1,
      p_byok_messages: 0,
      p_tokens: tokens,
    });
    if (usageError) throw new Error("usage_record_failed");
    await recordSessionUse(userId, limits.limits.sessionHours, tokens);

    await dispatchUserNotification({
      userId,
      email: user.email,
      category: "system",
      title: `Scheduled task complete: ${task.title}`,
      body: response.trim().slice(0, 480),
      href: "/logic/settings?tab=tasks",
    });

    const now = new Date().toISOString();
    const [{ error: runUpdateError }, { error: taskUpdateError }] = await Promise.all([
      db.from("user_task_runs").update({ status: "completed", completed_at: now }).eq("id", runId),
      db.from("user_tasks").update({ last_run_at: now, updated_at: now }).eq("id", taskId).eq("user_id", userId),
    ]);
    if (runUpdateError || taskUpdateError) {
      throw new Error("scheduled_task_result_persist_failed");
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    Sentry.captureException(error, {
      tags: { feature: "scheduled-task", surface: "web" },
    });
    if (generationCompleted) {
      await failRun("execution_failed");
    } else {
      await db
        .from("user_task_runs")
        .update({
          started_at: new Date(Date.now() - 121_000).toISOString(),
          error_code: "retryable_failure",
        })
        .eq("id", runId)
        .eq("status", "processing");
    }
    return NextResponse.json({ error: "Scheduled task execution failed" }, { status: 503 });
  }
}

export const POST = withQStashSignature("/api/jobs/scheduled-runner", handle);

import { MODEL_ID_VALUES, normalizeModelInput } from "@/config/logic-models";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import { rateLimit } from "@/lib/ai/rate-limit";
import { isQStashConfigured, syncScheduledTask } from "@/lib/qstash/client";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

const CreateTask = z.object({
  title: z.string().trim().min(1).max(80),
  prompt: z.string().trim().min(1).max(4000),
  model_id: z.preprocess(normalizeModelInput, z.enum(MODEL_ID_VALUES)).default("swift"),
  schedule: z.enum(["manual", "daily", "weekly"]).default("manual"),
  allow_network: z.boolean().default(false),
});

const PatchTask = CreateTask.partial().extend({
  id: z.string().uuid(),
  status: z.enum(["active", "paused"]).optional(),
  mark_run: z.boolean().optional(),
});

export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { data } = await db
    .from("user_tasks")
    .select("id, title, prompt, model_id, schedule, allow_network, status, last_run_at, created_at, updated_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return NextResponse.json({ tasks: data ?? [] }, { headers: noStore });
}

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!(await rateLimit(`logic:tasks:${user.id}`, 30, 60_000))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const parsed = CreateTask.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid task fields" }, { status: 422 });
  }
  if (parsed.data.schedule !== "manual") {
    if (!isQStashConfigured()) {
      return NextResponse.json({ error: "Scheduled tasks are not configured yet" }, { status: 503 });
    }
  }

  const { data, error } = await db
    .from("user_tasks")
    .insert({ user_id: user.id, ...parsed.data })
    .select("id, title, prompt, model_id, schedule, allow_network, status, last_run_at, created_at, updated_at")
    .single();
  if (error || !data) return NextResponse.json({ error: "Could not save task" }, { status: 500 });

  if (data.schedule !== "manual" && data.status === "active") {
    try {
      await syncScheduledTask({ id: data.id, userId: user.id, schedule: data.schedule, status: data.status });
    } catch {
      await db.from("user_tasks").delete().eq("id", data.id).eq("user_id", user.id);
      return NextResponse.json({ error: "Could not configure scheduled task" }, { status: 503 });
    }
  }
  return NextResponse.json({ task: data }, { status: 201, headers: noStore });
}

export async function PATCH(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const parsed = PatchTask.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid task update" }, { status: 422 });
  }

  const { id, mark_run, ...rest } = parsed.data;
  const { data: previous } = await db
    .from("user_tasks")
    .select("id, user_id, schedule, status")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!previous) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  const update = {
    ...rest,
    ...(mark_run ? { last_run_at: new Date().toISOString() } : {}),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await db
    .from("user_tasks")
    .update(update)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id, title, prompt, model_id, schedule, allow_network, status, last_run_at, created_at, updated_at")
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  if (rest.schedule !== undefined || rest.status !== undefined) {
    try {
      await syncScheduledTask({ id, userId: user.id, schedule: data.schedule, status: data.status });
    } catch {
      await db.from("user_tasks").update({
        schedule: previous.schedule,
        status: previous.status,
        updated_at: new Date().toISOString(),
      }).eq("id", id).eq("user_id", user.id);
      try {
        await syncScheduledTask({
          id,
          userId: user.id,
          schedule: previous.schedule,
          status: previous.status,
        });
      } catch {
        console.error("[logic-tasks] QStash schedule rollback failed");
      }
      return NextResponse.json({ error: "Could not update scheduled task" }, { status: 503 });
    }
  }
  return NextResponse.json({ task: data }, { headers: noStore });
}

export async function DELETE(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const id = new URL(request.url).searchParams.get("id");
  if (!id || !z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Valid task id required" }, { status: 422 });
  }

  try {
    await syncScheduledTask({ id, userId: user.id, schedule: "manual", status: "paused" });
  } catch {
    return NextResponse.json({ error: "Could not cancel scheduled task" }, { status: 503 });
  }
  const { error } = await db.from("user_tasks").delete().eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "The task was stopped, but it could not be deleted. Please try again." }, { status: 503 });
  return NextResponse.json({ ok: true }, { headers: noStore });
}

import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { requireAdminApi } from "@/lib/auth/require-admin";
import { checkDatabase } from "@/lib/status/live-checks";
import { redis } from "@/lib/ai/redis";
import { withRedisTimeout } from "@/lib/ai/redis";
import { isSmtpConfigured } from "@/lib/email/smtp";
import { getOutboxQueueMetrics } from "@/lib/email/outbox";
import { getQStashHealth, isQStashConfigured } from "@/lib/qstash/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isFounderSuperAdmin(auth: { role: string; email: string | null }): boolean {
  return auth.role === "super_admin" && auth.email?.toLowerCase() === "createwithvikash@gmail.com";
}

async function redisHealth(): Promise<{ status: string; latencyMs: number | null }> {
  if (!redis) return { status: "NOT_CONFIGURED", latencyMs: null };
  const started = Date.now();
  try {
    await withRedisTimeout(redis.ping());
    return { status: "HEALTHY", latencyMs: Date.now() - started };
  } catch {
    return { status: "DEGRADED", latencyMs: Date.now() - started };
  }
}

async function handle(request: Request): Promise<Response> {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });
  if (!isFounderSuperAdmin(auth)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (request.method === "POST") {
    const eventId = Sentry.captureMessage("Admin-initiated Sentry verification event", {
      level: "info",
      tags: { feature: "admin-health", surface: "web", route: "/api/admin/system-health" },
    });
    const delivered = eventId ? await Sentry.flush(2000) : false;
    return NextResponse.json(
      { ok: Boolean(eventId && delivered), eventId: eventId ?? null },
      { status: eventId && delivered ? 200 : 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const started = Date.now();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  const [
    database,
    redisResult,
    qstash,
    emailQueue,
    emailDeadLetters,
    emailSentLast24h,
    completedTaskRuns,
    failedTaskRuns,
  ] = await Promise.all([
    checkDatabase(),
    redisHealth(),
    getQStashHealth(),
    getOutboxQueueMetrics(),
    supabaseAdmin
      .from("email_outbox")
      .select("id", { count: "exact", head: true })
      .in("status", ["failed", "dead_letter"]),
    supabaseAdmin
      .from("email_outbox")
      .select("id", { count: "exact", head: true })
      .eq("status", "sent")
      .gte("sent_at", dayAgo),
    supabaseAdmin
      .from("user_task_runs")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed")
      .gte("started_at", dayAgo),
    supabaseAdmin
      .from("user_task_runs")
      .select("id", { count: "exact", head: true })
      .eq("status", "failed")
      .gte("started_at", dayAgo),
  ]);
  const smtpConfigured = isSmtpConfigured();
  const cashfreeConfigured = Boolean(process.env.CASHFREE_APP_ID && process.env.CASHFREE_SECRET_KEY);
  const cashfreeMode = process.env.CASHFREE_ENV?.trim().toLowerCase() === "production" ? "live" : "sandbox";

  return NextResponse.json(
    {
      timestamp: new Date().toISOString(),
      latencyMs: Date.now() - started,
      services: {
        supabase: { status: database.state, latencyMs: database.latencyMs ?? null },
        redis: redisResult,
        qstash: { ...qstash, configured: isQStashConfigured() },
        sentry: {
          configured: Boolean(process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN),
          release: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? null,
        },
        email: {
          provider: "SMTP",
          status: smtpConfigured ? "CONFIGURED" : "NOT_CONFIGURED",
          pending: emailQueue.pendingCount,
          oldestPendingAgeSec: emailQueue.oldestPendingAgeSec,
          deadLetters: emailDeadLetters.count ?? null,
          sentLast24h: emailSentLast24h.count ?? null,
        },
        resend: { status: "ISOLATED", note: "The application currently delivers email through SMTP." },
        cashfree: { status: cashfreeConfigured ? "CONFIGURED" : "NOT_CONFIGURED", mode: cashfreeMode },
        aiProvider: { name: "Logic AI engine", status: process.env.GROQ_API_KEY ? "CONFIGURED" : "NOT_CONFIGURED" },
        prismaPostgres: {
          status: "ISOLATED",
          configured: Boolean(process.env.PRISMA_DATABASE_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL),
          note: "Supabase PostgreSQL remains the application data source; Prisma Postgres is not queried.",
        },
        scheduledTasks: {
          status: "OBSERVABILITY",
          completedLast24h: completedTaskRuns.count ?? null,
          failedLast24h: failedTaskRuns.count ?? null,
        },
        aws: { status: process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY ? "CONFIGURED" : "NOT_CONFIGURED" },
        axiom: { status: process.env.AXIOM_TOKEN ? "CONFIGURED" : "NOT_CONFIGURED" },
        vercelBlob: { status: process.env.BLOB_READ_WRITE_TOKEN ? "CONFIGURED" : "NOT_CONFIGURED" },
        edgeConfig: { status: process.env.EDGE_CONFIG ? "CONFIGURED" : "NOT_CONFIGURED" },
      },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = handle;
export const POST = handle;

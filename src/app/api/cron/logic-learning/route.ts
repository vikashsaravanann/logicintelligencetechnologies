import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { checkpointUploadUrl, collectExamples, exportExamples, exportFeedback, teachExamples, correctMistakes } from "@/lib/logic/learning/collect";
import { recordFailure } from "@/lib/ops/failure";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

function timingEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function authorized(request: Request): boolean {
  const secrets = [process.env.CRON_SECRET, process.env.OUTBOX_DRAIN_SECRET].filter((s): s is string => Boolean(s && s.length >= 16));
  const auth = request.headers.get("authorization") ?? "";
  return secrets.length > 0 && secrets.some((s) => timingEqual(auth, `Bearer ${s}`));
}

/**
 * Auto-learning steps, called by the weekly GitHub job (.github/workflows/logic-auto-learning.yml):
 *   ?step=collect   consented chats → redacted examples (and opt-out removal)
 *   ?step=teach     the current engine writes LIT practice answers
 *   ?step=export    JSONL of all examples (no user ids)
 *   ?step=feedback  JSONL of consented good/bad reply labels for KTO training
 *   ?step=upload&name=<file>   signed upload URL for the private logic-models bucket
 */
export async function GET(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const url = new URL(request.url);
  const step = url.searchParams.get("step");
  try {
    if (step === "collect") return NextResponse.json({ ok: true, ...(await collectExamples()) });
    if (step === "teach") return NextResponse.json({ ok: true, ...(await teachExamples()) });
    if (step === "correct") return NextResponse.json({ ok: true, ...(await correctMistakes()) });
    if (step === "export") {
      return new NextResponse(await exportExamples(), { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "private, no-store" } });
    }
    if (step === "feedback") {
      return new NextResponse(await exportFeedback(), { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "private, no-store" } });
    }
    if (step === "upload") {
      const signed = await checkpointUploadUrl(url.searchParams.get("name") ?? "");
      return signed ? NextResponse.json({ ok: true, url: signed }) : NextResponse.json({ error: "bad name" }, { status: 400 });
    }
    return NextResponse.json({ error: "step must be collect, teach, correct, export, feedback or upload" }, { status: 400 });
  } catch (error) {
    console.error("[logic-learning]", step, error instanceof Error ? error.message : error);
    await recordFailure(`Logic learning job (${step})`, error);
    return NextResponse.json({ error: "step failed" }, { status: 500 });
  }
}

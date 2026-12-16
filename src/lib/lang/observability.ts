/**
 * Unified single-pane observability for Logic Super Intelligence (`Langfuse` + `public.agent_runs`).
 *
 * Follows the single-trace-platform principle: only ONE trace backend (`Langfuse`,
 * self-hostable / OpenTelemetry-compatible) is ever instantiated — never alongside
 * LangSmith or LangWatch runtime tracers. Also records non-PII latency/token/tool
 * telemetry into `public.agent_runs` so the LIT Admin Dashboard tracks P95 latency
 * and per-tier usage without extra SaaS lock-in.
 */

import { Langfuse, type LangfuseTraceClient } from "langfuse";
import { scrub } from "@/lib/logic/scrub";

export type AgentTelemetryInput = {
  runId: string;
  userId: string;
  conversationId: string | null;
  planId: string;
  model: string;
  mode: string;
  success: boolean;
  steps: number;
  toolCalls: number;
  tokensIn?: number;
  tokensOut: number;
  latencyMs: number;
  usedFallback?: boolean;
  failureClass?: string | null;
  groundedSourcesCount?: number;
  traceSteps?: string[];
};

let cachedClient: Langfuse | null | undefined;

function getLangfuse(): Langfuse | null {
  if (cachedClient !== undefined) return cachedClient;
  const publicKey = process.env.LANGFUSE_PUBLIC_KEY?.trim();
  const secretKey = process.env.LANGFUSE_SECRET_KEY?.trim();
  if (!publicKey || !secretKey) {
    cachedClient = null;
    return null;
  }
  cachedClient = new Langfuse({
    publicKey,
    secretKey,
    baseUrl: process.env.LANGFUSE_BASE_URL?.trim() || "https://cloud.langfuse.com",
    flushAt: 5,
    flushInterval: 2000,
  });
  return cachedClient;
}

export type ActiveTrace = {
  trace: LangfuseTraceClient | null;
  span: (name: string, metadata?: Record<string, unknown>) => void;
  finish: (telemetry: AgentTelemetryInput) => Promise<void>;
};

/** Start a single Langfuse trace + non-PII `agent_runs` recorder for one Logic chat turn. */
export function startLogicTrace(opts: {
  runId: string;
  userId: string;
  sessionId: string | null;
  mode: string;
  model: string;
  planId: string;
  inputPreview: string;
}): ActiveTrace {
  const lf = getLangfuse();
  const trace = lf
    ? lf.trace({
        id: opts.runId,
        name: `logic-chat:${opts.mode || "default"}`,
        userId: opts.userId,
        sessionId: opts.sessionId ?? undefined,
        metadata: { planId: opts.planId, model: opts.model, mode: opts.mode },
        input: scrub(opts.inputPreview).slice(0, 320),
        tags: ["logic-si", opts.mode || "chat", opts.planId],
      })
    : null;

  return {
    trace,
    span(name, metadata) {
      trace?.span({ name, metadata });
    },
    async finish(telemetry) {
      if (trace && lf) {
        trace.update({
          output: { ok: telemetry.success, model: telemetry.model, steps: telemetry.steps },
          metadata: {
            latencyMs: telemetry.latencyMs,
            toolCalls: telemetry.toolCalls,
            tokensOut: telemetry.tokensOut,
            groundedSourcesCount: telemetry.groundedSourcesCount ?? 0,
          },
        });
        await lf.flushAsync().catch(() => undefined);
      }

      // Always write non-PII performance & cost summary into Supabase `public.agent_runs`.
      try {
        const { supabaseAdmin, isAdminClientConfigured } = await import("@/lib/supabase/admin");
        if (!isAdminClientConfigured()) return;
        const estCostUsd = Number((((telemetry.tokensIn ?? 0) * 0.00000015) + telemetry.tokensOut * 0.0000006).toFixed(6));
        await supabaseAdmin.from("agent_runs").insert({
          run_id: telemetry.runId,
          agent_role: "logic-si",
          task_id: telemetry.conversationId,
          user_id: telemetry.userId,
          success: telemetry.success,
          steps: Math.max(1, telemetry.steps),
          tool_calls: Math.max(0, telemetry.toolCalls),
          tokens_in: Math.max(0, telemetry.tokensIn ?? 0),
          tokens_out: Math.max(0, telemetry.tokensOut),
          latency_ms: Math.max(0, Math.round(telemetry.latencyMs)),
          cost_usd: estCostUsd,
          failure_class: telemetry.failureClass ?? null,
          faithfulness: telemetry.groundedSourcesCount && telemetry.groundedSourcesCount > 0 ? 1 : null,
          used_fallback: Boolean(telemetry.usedFallback),
          model: telemetry.model.slice(0, 120),
          meta: {
            plan: telemetry.planId,
            mode: telemetry.mode,
            groundedSources: telemetry.groundedSourcesCount ?? 0,
            traceSteps: (telemetry.traceSteps ?? []).slice(0, 10),
          },
        });
      } catch {
        // Telemetry must never fail or abort a user chat response.
      }
    },
  };
}

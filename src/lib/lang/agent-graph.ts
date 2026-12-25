/**
 * LangChain + LangGraph orchestration for Logic Super Intelligence.
 *
 * - Structured tool definitions (`@langchain/core/tools`) for catalog pricing lookup,
 *   grounded document extraction, and live web retrieval.
 * - Stateful `StateGraph` (`@langchain/langgraph`) with database-persisted checkpoints
 *   (`SupabaseCheckpointSaver`) for multi-step flows (`deep`, `canvas`, `guided`)
 *   and Human-in-the-Loop (`interrupt`) gating before consequential actions.
 */

import { tool } from "@langchain/core/tools";
import { Annotation, Command, END, INTERRUPT, START, StateGraph, interrupt } from "@langchain/langgraph";
import type { BaseCheckpointSaver } from "@langchain/langgraph-checkpoint";
import { z } from "zod";
import { extractGroundedFacts, formatGroundedSummary, toGroundedSourceItems } from "./extract";

export type WorkflowMode = "chat" | "deep" | "canvas" | "guided";

export type ConsequentialAction = "create_support_ticket" | "delete_all_memories" | null;

export type RouteKind = "standard" | "deep_research" | "canvas_build" | "guided_learning" | "grounded_docs" | "hitl_gate";

export type HitlInterruptPayload = {
  action: Exclude<ConsequentialAction, null>;
  question: string;
  parametersSummary: string;
  idempotencyKey: string;
  expiresAt: string;
};

/** A chat keeps one thread, so every new turn sends null first to clear the last turn's results. */
export const LogicWorkflowAnnotation = Annotation.Root({
  userId: Annotation<string>(),
  threadId: Annotation<string>(),
  message: Annotation<string>(),
  mode: Annotation<WorkflowMode>(),
  hasAttachments: Annotation<boolean>(),
  consequentialAction: Annotation<ConsequentialAction>(),
  routeKind: Annotation<RouteKind>(),
  toolCalls: Annotation<number, number | null>({
    reducer: (prev, next) => (next === null ? 0 : prev + next),
    default: () => 0,
  }),
  traceSteps: Annotation<string[], string[] | null>({
    reducer: (prev, next) => (next === null ? [] : [...prev, ...next]),
    default: () => [],
  }),
  toolNotes: Annotation<string[], string[] | null>({
    reducer: (prev, next) => (next === null ? [] : [...prev, ...next]),
    default: () => [],
  }),
  sources: Annotation<Array<{ label: string; snippet: string }>, Array<{ label: string; snippet: string }> | null>({
    reducer: (prev, next) => (next === null ? [] : [...prev, ...next]),
    default: () => [],
  }),
});

export type LogicWorkflowState = typeof LogicWorkflowAnnotation.State;

const CREATE_TICKET_RE = /\b(create|open|submit|file|raise)\s+(?:a\s+)?(?:new\s+)?support\s+ticket\b/i;
const DELETE_MEMORIES_RE = /\b(delete|erase|wipe|clear)\s+(?:all\s+)?(?:my\s+)?memories\b/i;

export function detectConsequentialAction(message: string): ConsequentialAction {
  if (CREATE_TICKET_RE.test(message)) return "create_support_ticket";
  if (DELETE_MEMORIES_RE.test(message)) return "delete_all_memories";
  return null;
}

export type WorkflowCallbacks = {
  lookupCatalog?: (query: string) => Promise<string | null> | string | null;
  lookupLiveWeb?: (query: string) => Promise<{ label: string; content: string } | null>;
  attachedTexts?: Array<{ name: string; text: string }>;
};

export function createLogicTools(callbacks: WorkflowCallbacks = {}) {
  const catalogTool = tool(
    async ({ query }) => {
      const hit = callbacks.lookupCatalog ? await callbacks.lookupCatalog(query) : null;
      return hit || "No specialized catalog record matched beyond core company digest.";
    },
    {
      name: "catalog_pricing_lookup",
      description: "Look up verified Logic Intelligence Technologies service pricing, maintenance plans, and product specifications.",
      schema: z.object({ query: z.string().min(1).max(300) }),
    },
  );

  const documentTool = tool(
    async ({ fileName, text }) => {
      const extracted = extractGroundedFacts(fileName, text);
      return formatGroundedSummary(fileName, extracted) || "No structured spans extracted; inspect full document text.";
    },
    {
      name: "grounded_document_scan",
      description: "Extract verified monetary figures, GSTIN/IDs, dates, metrics, and exam questions with exact line and char spans.",
      schema: z.object({ fileName: z.string().min(1), text: z.string().min(1) }),
    },
  );

  return { catalogTool, documentTool };
}

export function buildLogicWorkflowGraph(checkpointer: BaseCheckpointSaver, callbacks: WorkflowCallbacks = {}) {
  const { catalogTool, documentTool } = createLogicTools(callbacks);

  const routeNode = async (state: LogicWorkflowState) => {
    const detected = state.consequentialAction ?? detectConsequentialAction(state.message);
    let routeKind: RouteKind = "standard";
    if (detected) routeKind = "hitl_gate";
    else if (state.mode === "deep") routeKind = "deep_research";
    else if (state.mode === "canvas") routeKind = "canvas_build";
    else if (state.mode === "guided") routeKind = "guided_learning";
    else if (state.hasAttachments) routeKind = "grounded_docs";

    return {
      consequentialAction: detected,
      routeKind,
      traceSteps: [`LangGraph routed workflow as ${routeKind}`],
    };
  };

  const hitlGateNode = async (state: LogicWorkflowState) => {
    const action = state.consequentialAction ?? "create_support_ticket";
    const idempotencyKey = `hitl:${state.threadId}:${action}`;
    const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
    const parametersSummary =
      action === "delete_all_memories"
        ? `Scope: signed-in user ${state.userId.slice(0, 8)}… | Target: Personal Intelligence memories (/settings/personal-intelligence)`
        : `Scope: signed-in user ${state.userId.slice(0, 8)}… | Target: Support Ticket (/support) | Idempotency: ${idempotencyKey}`;
    const question =
      action === "delete_all_memories"
        ? "Confirm: Do you want me to permanently clear your saved Personal Intelligence memories? Reply confirm or cancel."
        : "Confirm: Do you want me to prepare a new support ticket under your Logic Intelligence Technologies account? Reply confirm or cancel.";

    // Pure pause only: NEVER place DB writes or emails before or inside the interrupt boundary.
    const approved = interrupt<HitlInterruptPayload, boolean>({
      action,
      question,
      parametersSummary,
      idempotencyKey,
      expiresAt,
    });
    const expired = Date.now() > new Date(expiresAt).getTime();
    const okToProceed = Boolean(approved) && !expired;
    return {
      traceSteps: [
        expired
          ? `Approval window expired for ${action}`
          : okToProceed
            ? `Human approval granted for ${action} (${idempotencyKey})`
            : `Human approval declined for ${action}`,
      ],
      toolNotes: [
        okToProceed
          ? `HITL_APPROVED [${idempotencyKey}]: Nothing has been changed yet. In one sentence, tell the user to finish this themselves at ${action === "delete_all_memories" ? "/settings/personal-intelligence" : "/support"}. Never say it is already done.`
          : `HITL_CANCELLED: Do not execute "${action}". Acknowledge cleanly that no account records were modified.`,
      ],
    };
  };

  const executeToolsNode = async (state: LogicWorkflowState) => {
    const notes: string[] = [];
    const sources: Array<{ label: string; snippet: string }> = [];
    const steps: string[] = [];
    let toolCalls = 0;

    if (callbacks.attachedTexts?.length) {
      for (const file of callbacks.attachedTexts.slice(0, 3)) {
        const extracted = extractGroundedFacts(file.name, file.text);
        if (extracted.length > 0) {
          toolCalls++;
          const summary = await documentTool.invoke({ fileName: file.name, text: file.text.slice(0, 20_000) });
          notes.push(String(summary));
          sources.push(...toGroundedSourceItems(file.name, extracted, 4));
          steps.push(`LangExtract grounded ${extracted.length} source span${extracted.length === 1 ? "" : "s"} in ${file.name}`);
        }
      }
    }

    if (callbacks.lookupCatalog && /\b(price|pricing|cost|plan|maintenance|gst|service|consultation|groundline|logic voice|campus|health care)\b/i.test(state.message)) {
      toolCalls++;
      const res = await catalogTool.invoke({ query: state.message.slice(0, 240) });
      if (res && !res.startsWith("No specialized catalog record")) {
        notes.push(String(res));
        steps.push("Ran structured catalog & pricing lookup tool");
      }
    }

    return {
      toolCalls,
      toolNotes: notes,
      sources,
      traceSteps: steps,
    };
  };

  return new StateGraph(LogicWorkflowAnnotation)
    .addNode("route", routeNode)
    .addNode("hitl_gate", hitlGateNode)
    .addNode("execute_tools", executeToolsNode)
    .addEdge(START, "route")
    .addConditionalEdges("route", (s) => (s.routeKind === "hitl_gate" ? "hitl_gate" : "execute_tools"), {
      hitl_gate: "hitl_gate",
      execute_tools: "execute_tools",
    })
    .addEdge("hitl_gate", "execute_tools")
    .addEdge("execute_tools", END)
    .compile({ checkpointer });
}

export type WorkflowRunResult = {
  routeKind: RouteKind;
  toolCalls: number;
  traceSteps: string[];
  toolNotes: string[];
  sources: Array<{ label: string; snippet: string }>;
  interrupted: boolean;
  interruptPrompt: string | null;
  interruptPayload: HitlInterruptPayload | null;
};

/** Run or resume one Logic turn through the LangGraph StateGraph + checkpoint saver. */
export async function runLogicWorkflow(opts: {
  checkpointer: BaseCheckpointSaver;
  userId: string;
  threadId: string;
  message: string;
  mode: WorkflowMode;
  hasAttachments: boolean;
  callbacks?: WorkflowCallbacks;
  resumeApproval?: boolean;
}): Promise<WorkflowRunResult> {
  const graph = buildLogicWorkflowGraph(opts.checkpointer, opts.callbacks);
  const config = {
    configurable: {
      thread_id: opts.threadId,
      user_id: opts.userId,
    },
  };

  const input =
    opts.resumeApproval !== undefined
      ? new Command({ resume: opts.resumeApproval })
      : {
          userId: opts.userId,
          threadId: opts.threadId,
          message: opts.message,
          mode: opts.mode,
          hasAttachments: opts.hasAttachments,
          consequentialAction: detectConsequentialAction(opts.message),
          routeKind: "standard" as RouteKind,
          toolCalls: null,
          traceSteps: null,
          toolNotes: null,
          sources: null,
        };

  const result = (await graph.invoke(input as never, config)) as LogicWorkflowState & {
    [INTERRUPT]?: Array<{ value?: HitlInterruptPayload }>;
  };

  const interrupts = result[INTERRUPT];
  if (Array.isArray(interrupts) && interrupts.length > 0) {
    return {
      routeKind: "hitl_gate",
      toolCalls: result.toolCalls ?? 0,
      traceSteps: [...(result.traceSteps ?? []), "Paused workflow for user confirmation (HITL checkpoint saved)"],
      toolNotes: result.toolNotes ?? [],
      sources: result.sources ?? [],
      interrupted: true,
      interruptPrompt: interrupts[0]?.value?.question ?? null,
      interruptPayload: interrupts[0]?.value ?? null,
    };
  }

  return {
    routeKind: result.routeKind ?? "standard",
    toolCalls: result.toolCalls ?? 0,
    traceSteps: result.traceSteps ?? [],
    toolNotes: result.toolNotes ?? [],
    sources: result.sources ?? [],
    interrupted: false,
    interruptPrompt: null,
    interruptPayload: null,
  };
}

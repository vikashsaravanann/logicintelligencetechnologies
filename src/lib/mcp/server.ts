import "server-only";
import { RESEARCH_KINDS, researchKinds } from "./research-kinds";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { LOGIC_MODELS, canUseModel, type LogicModelId, LEGACY_MODEL_ALIASES } from "@/config/logic-models";
import { estimateTokens } from "@/lib/logic/token-estimate";
import { splitUsage, type EngineUsage } from "@/lib/logic/usage-split";
import { buildSystemPrompt, db, loadSettings, recordSessionUse, resetLabel } from "@/lib/logic/server";
import { streamReply } from "@/lib/logic/providers";
import { clip, companyDigest } from "@/lib/logic/knowledge";
import { LIVE_STATUS, PLACE_RULES, liveLookupRich, liveNeed } from "@/lib/logic/live-search";
import { retrieveKnowledge } from "@/lib/ai/rag";
import { extractGroundedFacts } from "@/lib/lang/extract";
import { classifyMemoryType, loadUserLangMemories } from "@/lib/lang/memory";
import { QUICK_ANSWERS } from "@/lib/seo/quick-answers";
import { servicesData } from "@/data/servicesData";
import { productsData } from "@/data/productsData";
import { recordDeveloperUsage, SITE_ORIGIN, type McpAuthContext } from "@/lib/mcp/auth";

const MODEL_ALIASES: Record<string, LogicModelId> = Object.fromEntries([
  ...LOGIC_MODELS.flatMap((m) => [[m.apiId, m.id], [m.id, m.id]] as const),
  ...Object.entries(LEGACY_MODEL_ALIASES),
]);

function hasScope(ctx: McpAuthContext, required: string): boolean {
  return ctx.scopes.includes(required) || ctx.scopes.includes("*");
}

function mcpErr(message: string) {
  return {
    content: [{ type: "text" as const, text: message }],
    isError: true,
  };
}

/**
 * Create a scoped, stateless-safe McpServer instance bound to the verified caller (`McpAuthContext`).
 * Exposes 7 production tools, 5 read-only company/model resources, and 5 reusable prompts.
 */
export function createLogicMcpServer(ctx: McpAuthContext): McpServer {
  const server = new McpServer(
    {
      name: "logic-super-intelligence",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
      },
    },
  );

  // 1. logic_ask — Inference across the five Logic models
  server.registerTool(
    "logic_ask",
    {
      title: "Ask Logic Super Intelligence",
      description:
        "Run inference with Logic Swift 1.0, Logic Core 1.0, Logic Prism 1.0, Logic Forge 1.0 or Logic Apex 1.0 (subject to the user's plan) with optional live web research.",
      inputSchema: {
        prompt: z.string().min(1).max(24_000).describe("Question or instruction for Logic Super Intelligence."),
        model: z
          .enum(["logic-swift-1.0", "logic-core-1.0", "logic-prism-1.0", "logic-forge-1.0", "logic-apex-1.0", "swift", "core", "prism", "forge", "apex"])
          .default("logic-swift-1.0")
          .describe("Model selector (Apex 1.0 requires Pro or Max plan)."),
        web_search: z.boolean().optional().describe("True forces live web lookup; false disables."),
        system: z.string().max(4_000).optional().describe("Optional developer instructions."),
        max_tokens: z.number().int().min(32).max(4096).optional(),
      },
      annotations: { readOnlyHint: false, openWorldHint: true },
    },
    async ({ prompt, model, web_search, system: extraSystem, max_tokens }) => {
      if (!hasScope(ctx, "mcp:ask")) {
        return mcpErr("Insufficient scope: `mcp:ask` is required.");
      }
      const started = Date.now();
      const modelId = MODEL_ALIASES[model.toLowerCase()] ?? "swift";
      if (!canUseModel(ctx.planId, modelId)) {
        return mcpErr(
          `Model ${model} requires a higher plan (${SITE_ORIGIN}/logic/plans). Current plan: ${ctx.planId}.`,
        );
      }
      if (ctx.quota.blocked) {
        return mcpErr(
          `Usage quota reached (${ctx.quota.blocked.kind}). Resets ${resetLabel(ctx.quota.blocked.resetsAt)} IST.`,
        );
      }

      const spec = LOGIC_MODELS.find((m) => m.id === modelId)!;
      const settings = await loadSettings(ctx.userId);
      const need = web_search === false ? null : liveNeed(prompt) ?? (web_search ? "web" : null);
      let liveBlock = "";
      let sourceNames: string[] = [];
      if (need) {
        const live = await liveLookupRich(prompt, need).catch(() => ({ text: null, sources: [] }));
        if (live.text) {
          sourceNames = live.sources.map((s) => s.label);
          liveBlock = `LIVE WEB RESULTS (${LIVE_STATUS[need]}):\n${clip(live.text, 3200)}${need === "places" || need === "distance" || need === "locate" ? `\n${PLACE_RULES}` : ""}`;
        }
      }

      const fullSystem = buildSystemPrompt(
        settings,
        ctx.displayName,
        [clip(companyDigest(), 5000), liveBlock].filter(Boolean).join("\n\n"),
        {
          modelLabel: spec.label,
          extra: [
            "You are invoked via the official Logic Intelligence Technologies MCP server.",
            extraSystem ? clip(extraSystem, 4000) : "",
          ]
            .filter(Boolean)
            .join("\n\n"),
        },
      );

      let text = "";
      let usage: EngineUsage = { tokens: 0 };
      try {
        for await (const ev of streamReply({
          provider: "lit",
          model: "auto",
          system: fullSystem,
          turns: [{ role: "user", content: prompt }],
          engines: spec.engines,
          effort: spec.effort,
          maxOutput: max_tokens,
        })) {
          if (ev.type === "text") text += ev.text;
          else usage = ev;
        }
      } catch (err) {
        await recordDeveloperUsage({
          userId: ctx.userId,
          apiKeyId: ctx.apiKeyId,
          source: "mcp",
          model: spec.label,
          modelId,
          endpoint: "tool:logic_ask",
          latencyMs: Date.now() - started,
          statusCode: 503,
        });
        return mcpErr(err instanceof Error ? err.message : "Logic Super Intelligence failed to respond.");
      }

      const split = splitUsage(usage, { input: estimateTokens(fullSystem + prompt), output: estimateTokens(text) });
      const tokens = split.total;
      await Promise.all([
        db.rpc("logic_increment_usage", {
          p_user: ctx.userId,
          p_messages: 1,
          p_byok_messages: 0,
          p_tokens: tokens,
        }),
        recordSessionUse(ctx.userId, ctx.quota.limits.sessionHours, tokens),
        recordDeveloperUsage({
          userId: ctx.userId,
          apiKeyId: ctx.apiKeyId,
          source: "mcp",
          model: spec.label,
          modelId,
          endpoint: "tool:logic_ask",
          inputTokens: split.input,
          cachedTokens: split.cached,
          outputTokens: split.output,
          latencyMs: Date.now() - started,
          statusCode: 200,
        }),
      ]);

      const footer = sourceNames.length ? `\n\n---\nSources consulted: ${sourceNames.slice(0, 5).join(" · ")}` : "";
      return {
        content: [{ type: "text" as const, text: `${text.trim()}${footer}` }],
      };
    },
  );

  // 2. logic_web_research — Verified live web lookup across India news, weather, stocks, places, Wikipedia
  server.registerTool(
    "logic_web_research",
    {
      title: "Live Web Research",
      description:
        "Fetch fresh verified facts (India news, weather, AQI, currency/crypto/stocks, PIN codes, IFSC, local places, where a town or village is, Wikipedia) with structured sources.",
      inputSchema: {
        query: z.string().min(2).max(500).describe("Search query or location question."),
        kind: z
          .enum(RESEARCH_KINDS)
          .default("auto"),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ query, kind }) => {
      if (!hasScope(ctx, "mcp:read") && !hasScope(ctx, "mcp:ask")) {
        return mcpErr("Insufficient scope: `mcp:read` or `mcp:ask` is required.");
      }
      const started = Date.now();
      // Try the kind asked for, then the kind detected from the question, then general web.
      let resolvedKind = researchKinds(kind, liveNeed(query))[0];
      let res: Awaited<ReturnType<typeof liveLookupRich>> = { text: null, sources: [] };
      for (const k of researchKinds(kind, liveNeed(query))) {
        resolvedKind = k;
        res = await liveLookupRich(query, k).catch(() => ({ text: null, sources: [] }));
        if (res.text) break;
      }
      await recordDeveloperUsage({
        userId: ctx.userId,
        apiKeyId: ctx.apiKeyId,
        source: "mcp",
        model: "live-search",
        endpoint: "tool:logic_web_research",
        latencyMs: Date.now() - started,
        statusCode: res.text ? 200 : 404,
      });

      if (!res.text) {
        return mcpErr("Live search sources did not return matching results right now.");
      }

      const payload = {
        kind: resolvedKind,
        statusLabel: LIVE_STATUS[resolvedKind],
        summary: res.text,
        sources: res.sources,
      };
      return {
        content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
      };
    },
  );

  // 3. logic_search_lit — Hybrid RAG over verified Logic Intelligence Technologies public docs & pricing
  server.registerTool(
    "logic_search_lit",
    {
      title: "Search Logic Intelligence Technologies Knowledge Base",
      description:
        "Hybrid search across Logic Intelligence Technologies' 20 services, published INR/USD pricing, products (Logic Voice, Groundline, Campus Drivers, Health Care), and policies.",
      inputSchema: {
        query: z.string().min(2).max(400),
        limit: z.number().int().min(1).max(12).default(6),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ query, limit }) => {
      if (!hasScope(ctx, "mcp:read")) {
        return mcpErr("Insufficient scope: `mcp:read` is required.");
      }
      const started = Date.now();
      const chunks = await retrieveKnowledge(query, { limit });
      await recordDeveloperUsage({
        userId: ctx.userId,
        apiKeyId: ctx.apiKeyId,
        source: "mcp",
        model: "rag-hybrid",
        endpoint: "tool:logic_search_lit",
        latencyMs: Date.now() - started,
        statusCode: 200,
      });

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                query,
                matches: chunks.map((c) => ({
                  title: c.title,
                  source: c.source,
                  content: clip(c.content, 1000),
                })),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // 4. logic_analyze_document — Grounded LangExtract structural extraction with character intervals & line citations
  server.registerTool(
    "logic_analyze_document",
    {
      title: "Analyze Document (Grounded Extraction)",
      description:
        "Extract source-grounded amounts, dates, identifiers, deadlines, and numbered questions with line numbers and character offsets.",
      inputSchema: {
        filename: z.string().min(1).max(180).default("document.txt"),
        content: z.string().min(10).max(60_000),
        max_items: z.number().int().min(1).max(40).default(20),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ filename, content, max_items }) => {
      if (!hasScope(ctx, "mcp:read")) {
        return mcpErr("Insufficient scope: `mcp:read` is required.");
      }
      const facts = extractGroundedFacts(filename, content, max_items);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({ filename, count: facts.length, facts }, null, 2),
          },
        ],
      };
    },
  );

  // 5. logic_list_models — Available models and caller's plan eligibility & remaining quota
  server.registerTool(
    "logic_list_models",
    {
      title: "List Logic Super Intelligence Models & Plan Quota",
      description: "List the five Logic models (Logic Swift 1.0, Logic Core 1.0, Logic Prism 1.0, Logic Forge 1.0, Logic Apex 1.0), which ones the caller's plan can use, and the quota used.",
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      if (!hasScope(ctx, "mcp:read")) {
        return mcpErr("Insufficient scope: `mcp:read` is required.");
      }
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                accountPlan: ctx.planId,
                quota: {
                  sessionPctUsed: ctx.quota.session.percent,
                  weekPctUsed: ctx.quota.week.percent,
                  blocked: ctx.quota.blocked,
                },
                models: LOGIC_MODELS.map((m) => ({
                  id: m.label.toLowerCase().replace(/ /g, "-"),
                  name: m.label,
                  minPlan: m.minPlan,
                  accessible: canUseModel(ctx.planId, m.id),
                  description: m.description,
                })),
              },
              null,
              2,
            ),
          },
        ],
      };
    },
  );

  // 6. logic_memory_read — Scoped read of the user's own Personal Intelligence memories
  server.registerTool(
    "logic_memory_read",
    {
      title: "Read Personal Intelligence Memories",
      description: "Read typed memories (semantic, episodic, procedural) belonging strictly to the authenticated user.",
      inputSchema: {
        limit: z.number().int().min(1).max(50).default(25),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ limit }) => {
      if (!hasScope(ctx, "mcp:memory:read")) {
        return mcpErr("Insufficient scope: `mcp:memory:read` is required.");
      }
      const rows = await loadUserLangMemories(ctx.userId, limit);
      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({ count: rows.length, memories: rows }, null, 2),
          },
        ],
      };
    },
  );

  // 7. logic_memory_save — Scoped save of a user memory (rejects secrets automatically)
  server.registerTool(
    "logic_memory_save",
    {
      title: "Save Personal Intelligence Memory",
      description: "Save a durable preference, stack detail, or instruction into Personal Intelligence memory.",
      inputSchema: {
        content: z.string().min(6).max(500),
      },
      annotations: { readOnlyHint: false, openWorldHint: false },
    },
    async ({ content }) => {
      if (!hasScope(ctx, "mcp:memory:write")) {
        return mcpErr("Insufficient scope: `mcp:memory:write` is required.");
      }
      if (/\b(?:lsi_live_|lit_sk_|lit_oa_|sk-[a-z]+-|password\s*[:=]|otp\s*[:=])/i.test(content)) {
        return mcpErr("Refused to store secret-like or credential strings in memory.");
      }
      const memoryType = classifyMemoryType(content);
      const { data, error } = await db
        .from("logic_memories")
        .insert({
          user_id: ctx.userId,
          content: content.trim(),
          source: "manual",
          memory_type: memoryType,
          confidence: 0.95,
        })
        .select("id, content, memory_type, created_at")
        .single();

      if (error || !data) {
        return mcpErr("Could not save memory right now.");
      }
      return {
        content: [{ type: "text" as const, text: JSON.stringify({ saved: true, memory: data }, null, 2) }],
      };
    },
  );

  // ─── 5 MCP Resources ───────────────────────────────────────────────────────
  server.registerResource(
    "company-digest",
    "logic://company/digest",
    {
      title: "Logic Intelligence Technologies Company Digest",
      description: "Verified public summary of company identity, contact info, services, products, and policies.",
      mimeType: "text/plain",
    },
    async () => ({
      contents: [{ uri: "logic://company/digest", mimeType: "text/plain", text: companyDigest() }],
    }),
  );

  server.registerResource(
    "services-catalog",
    "logic://catalog/services",
    {
      title: "20 Software & AI Services Catalog",
      description: "Complete list of Logic Intelligence Technologies services, slugs, and starting prices.",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "logic://catalog/services",
          mimeType: "application/json",
          text: JSON.stringify(
            servicesData.map((s) => ({
              title: s.title,
              slug: s.slug,
              description: s.subtitle || s.description,
              url: `${SITE_ORIGIN}/services/${s.slug}`,
            })),
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.registerResource(
    "products-catalog",
    "logic://catalog/products",
    {
      title: "4 Product Platforms",
      description: "Overview of Logic Voice, Groundline, Health Care, and Campus Drivers.",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "logic://catalog/products",
          mimeType: "application/json",
          text: JSON.stringify(
            productsData.map((p) => ({
              name: p.name,
              slug: p.slug,
              tagline: p.tagline,
              summary: p.description,
            })),
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.registerResource(
    "models-catalog",
    "logic://models/active",
    {
      title: "Active 3-Model Lineup",
      description: "Capabilities and plan eligibility for Logic Swift 1.0, Logic Core 1.0, and Logic Apex 1.0.",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "logic://models/active",
          mimeType: "application/json",
          text: JSON.stringify(
            LOGIC_MODELS.map((m) => ({
              id: m.label.toLowerCase().replace(/ /g, "-"),
              label: m.label,
              minPlan: m.minPlan,
              description: m.description,
            })),
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.registerResource(
    "quick-answers",
    "logic://docs/quick-answers",
    {
      title: "Verified FAQs & Quick Answers",
      description: "Verified Q&A covering services, pricing, ₹49 consultations, and digital agreements.",
      mimeType: "application/json",
    },
    async () => ({
      contents: [
        {
          uri: "logic://docs/quick-answers",
          mimeType: "application/json",
          text: JSON.stringify(QUICK_ANSWERS, null, 2),
        },
      ],
    }),
  );

  // ─── 5 MCP Prompts ─────────────────────────────────────────────────────────
  server.registerPrompt(
    "project-scope-estimator",
    {
      title: "Project Scope & Indicative Estimate",
      description: "Consultative MVP breakdown using verified Logic Intelligence Technologies starting prices.",
      argsSchema: { idea: z.string().min(3).describe("Project or product idea") },
    },
    ({ idea }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Act as a Logic Intelligence Technologies technical lead. Break down the MVP scope, timeline in weeks, recommended stack, risks, and indicative starting budget for: ${idea}`,
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "exam-rubric-solver",
    {
      title: "Exam Paper Full Solver (2–16 Marks)",
      description: "Systematically solve every question with formulas, diagrams/tables, and rubric points.",
      argsSchema: { questions: z.string().min(5).describe("Questions or extracted exam paper text") },
    },
    ({ questions }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Solve EVERY question systematically using exact numbering, mark-appropriate rubric detail, formulas, and clean steps:\n\n${questions}`,
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "code-security-audit",
    {
      title: "Full-Stack TypeScript & Supabase Security Review",
      description: "Audit code for RLS leaks, auth gaps, SSRF, XSS, and secret exposure.",
      argsSchema: { code: z.string().min(10).describe("Source code or SQL snippet to audit") },
    },
    ({ code }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Review the following code strictly for security vulnerabilities, fail-closed auth/RLS enforcement, input validation, and concrete patch recommendations:\n\n\`\`\`\n${code}\n\`\`\``,
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "client-proposal-draft",
    {
      title: "Client Proposal Draft (INR/USD)",
      description: "Draft a clear, honest client proposal grounded in LIT's 20 service categories.",
      argsSchema: { clientGoal: z.string().min(5).describe("Client requirements and target launch window") },
    },
    ({ clientGoal }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Draft a client-facing scope and timeline proposal grounded in Logic Intelligence Technologies' published services and ₹49 technical consultation next step for: ${clientGoal}`,
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "india-market-brief",
    {
      title: "Live India Market & Tech Research Brief",
      description: "Combine live web research with structured executive summary output.",
      argsSchema: { topic: z.string().min(3).describe("Market, technology, or policy topic") },
    },
    ({ topic }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Use live verified sources to compile a concise executive brief on: ${topic}. Summarize key developments, impacted stakeholders, and actionable next steps.`,
          },
        },
      ],
    }),
  );

  return server;
}

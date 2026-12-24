export type DocEntry = {
  slug: string;
  title: string;
  category: string;
  summary: string;
  codeTitle: string;
  code: string;
  notes: readonly string[];
};

export const SDK_DOCS: ReadonlyArray<DocEntry> = [
  {
    slug: "python",
    title: "Python SDK & OpenAI Client",
    category: "Core SDKs",
    summary: "Connect any Python service to https://api.logicintelligencetechnologies.in/v1 using the standard OpenAI SDK and an lsi_live_ key.",
    codeTitle: "python_quickstart.py",
    code: `from openai import OpenAI

client = OpenAI(
    base_url="https://api.logicintelligencetechnologies.in/v1",
    api_key="lsi_live_your_key_here",
)

resp = client.chat.completions.create(
    model="logic-core-1.0",
    messages=[{"role": "user", "content": "Summarize our DPDP Act 2023 checklist."}],
)
print(resp.choices[0].message.content)`,
    notes: [
      "Approved public models: logic-swift-1.0, logic-core-1.0, logic-prism-1.0, logic-forge-1.0 and logic-apex-1.0 (Pro and above).",
      "Pre-flight token estimation is available at POST /v1/tokens/count.",
    ],
  },
  {
    slug: "typescript",
    title: "TypeScript & Node.js SDK",
    category: "Core SDKs",
    summary: "Use the official OpenAI TypeScript SDK or native fetch against https://api.logicintelligencetechnologies.in/v1 with full SSE streaming.",
    codeTitle: "typescript_quickstart.ts",
    code: `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "https://api.logicintelligencetechnologies.in/v1",
  apiKey: process.env.LOGIC_API_KEY,
});

const stream = await client.chat.completions.create({
  model: "logic-apex-1.0",
  stream: true,
  messages: [{ role: "user", content: "Design an idempotent webhook handler." }],
});`,
    notes: [
      "All responses return OpenAI-compatible JSON and SSE usage chunks.",
      "Never expose lsi_live_ keys in client-side browser bundles.",
    ],
  },
  {
    slug: "go",
    title: "Go SDK",
    category: "Core SDKs",
    summary: "Call the LIT API gateway from Go microservices using standard HTTP or go-openai with custom BaseURL.",
    codeTitle: "main.go",
    code: `cfg := openai.DefaultConfig(os.Getenv("LOGIC_API_KEY"))
cfg.BaseURL = "https://api.logicintelligencetechnologies.in/v1"
client := openai.NewClientWithConfig(cfg)`,
    notes: [
      "Supports context timeouts, SSE streaming, and /v1/audio/transcriptions.",
    ],
  },
];

export const AGENT_DOCS: ReadonlyArray<DocEntry> = [
  {
    slug: "openai-agents-sdk",
    title: "OpenAI Agents SDK",
    category: "Agent & Framework SDKs",
    summary: "Point the OpenAI Agents SDK at https://api.logicintelligencetechnologies.in/v1 for multi-step agent handoffs.",
    codeTitle: "agents_sdk.py",
    code: `from openai import AsyncOpenAI
client = AsyncOpenAI(base_url="https://api.logicintelligencetechnologies.in/v1", api_key="lsi_live_...")`,
    notes: ["Use logic-core-1.0 or logic-apex-1.0 for structured multi-step workflows."],
  },
  {
    slug: "claude-agent-sdk",
    title: "Claude & Messages Compatibility",
    category: "Agent & Framework SDKs",
    summary: "Connect Anthropic-style Messages workflows to /api/v1/messages or /v1/chat/completions with scoped lsi_live_ keys.",
    codeTitle: "messages.sh",
    code: `curl -X POST https://api.logicintelligencetechnologies.in/v1/chat/completions \\
  -H "Authorization: Bearer $LOGIC_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"logic-core-1.0","messages":[{"role":"user","content":"Hello"}]}'`,
    notes: ["Supports Universal MCP tools via https://www.logicintelligencetechnologies.in/api/mcp."],
  },
  {
    slug: "vercel-ai-sdk",
    title: "Vercel AI SDK",
    category: "Agent & Framework SDKs",
    summary: "Use @ai-sdk/openai-compatible with baseURL set to https://api.logicintelligencetechnologies.in/v1 inside Next.js App Router.",
    codeTitle: "ai_sdk.ts",
    code: `import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
const lit = createOpenAICompatible({ name: "lit", baseURL: "https://api.logicintelligencetechnologies.in/v1", apiKey: process.env.LOGIC_API_KEY });`,
    notes: ["Stream directly to React Server Actions or Route Handlers."],
  },
  {
    slug: "langchain",
    title: "LangChain",
    category: "Agent & Framework SDKs",
    summary: "Configure ChatOpenAI with openai_api_base='https://api.logicintelligencetechnologies.in/v1'.",
    codeTitle: "langchain_lit.ts",
    code: `new ChatOpenAI({ model: "logic-core-1.0", apiKey: process.env.LOGIC_API_KEY, configuration: { baseURL: "https://api.logicintelligencetechnologies.in/v1" } });`,
    notes: ["Pairs cleanly with pgvector Hybrid RRF + CRAG retrieval."],
  },
  {
    slug: "langgraph",
    title: "LangGraph",
    category: "Agent & Framework SDKs",
    summary: "Build stateful human-in-the-loop graphs backed by Logic Apex 1.0 and Logic Core 1.0.",
    codeTitle: "langgraph_lit.ts",
    code: `// Use ChatOpenAI targeting https://api.logicintelligencetechnologies.in/v1 inside your StateGraph nodes.`,
    notes: ["Supports checkpointed multi-turn flows and HITL interrupts."],
  },
  {
    slug: "llamaindex",
    title: "LlamaIndex (External Developer Guide)",
    category: "Agent & Framework SDKs",
    summary: "External developer guide for wiring LlamaIndex Python/TS client apps to https://api.logicintelligencetechnologies.in/v1.",
    codeTitle: "llamaindex_guide.py",
    code: `from llama_index.llms.openai_like import OpenAILike
llm = OpenAILike(model="logic-core-1.0", api_base="https://api.logicintelligencetechnologies.in/v1", api_key="lsi_live_...", is_chat_model=True)`,
    notes: ["External integration guide only; LIT's core monorepo stays framework-free."],
  },
  {
    slug: "crewai",
    title: "CrewAI",
    category: "Agent & Framework SDKs",
    summary: "Run multi-agent CrewAI pipelines against LIT's single OpenAI-compatible endpoint.",
    codeTitle: "crewai_lit.py",
    code: `OPENAI_API_BASE="https://api.logicintelligencetechnologies.in/v1" OPENAI_MODEL_NAME="logic-apex-1.0"`,
    notes: ["Use Smart Routing in Logic Console to balance cost and reasoning depth."],
  },
  {
    slug: "autogen-ag2",
    title: "AutoGen / AG2",
    category: "Agent & Framework SDKs",
    summary: "Configure AG2 llm_config with base_url='https://api.logicintelligencetechnologies.in/v1'.",
    codeTitle: "autogen.py",
    code: `config_list = [{"model": "logic-core-1.0", "api_key": os.environ["LOGIC_API_KEY"], "base_url": "https://api.logicintelligencetechnologies.in/v1"}]`,
    notes: ["Track per-agent token consumption in Console -> Spending & Usage."],
  },
  {
    slug: "pydantic-ai",
    title: "Pydantic AI",
    category: "Agent & Framework SDKs",
    summary: "Validate typed agent outputs in Python using Pydantic AI with LIT's OpenAI-compatible provider.",
    codeTitle: "pydantic_ai_lit.py",
    code: `from pydantic_ai.models.openai import OpenAIModel
model = OpenAIModel("logic-core-1.0", base_url="https://api.logicintelligencetechnologies.in/v1", api_key="lsi_live_...")`,
    notes: ["Combine with /v1/tokens/count for deterministic cost budgets."],
  },
  {
    slug: "google-adk",
    title: "Google ADK",
    category: "Agent & Framework SDKs",
    summary: "Bridge Google ADK tools with LIT's Universal MCP endpoint (/api/mcp) and REST gateway.",
    codeTitle: "adk_mcp.json",
    code: `{"endpoint": "https://www.logicintelligencetechnologies.in/api/mcp", "protocolVersion": "2025-11-25"}`,
    notes: ["Uses OAuth 2.1 PKCE or scoped lsi_live_ keys."],
  },
  {
    slug: "semantic-kernel",
    title: "Semantic Kernel",
    category: "Agent & Framework SDKs",
    summary: "Attach Semantic Kernel connectors to https://api.logicintelligencetechnologies.in/v1 via Custom OpenAI endpoint.",
    codeTitle: "semantic_kernel.cs",
    code: `builder.AddOpenAIChatCompletion("logic-core-1.0", apiKey, httpClient: new HttpClient { BaseAddress = new Uri("https://api.logicintelligencetechnologies.in/v1/") });`,
    notes: ["Compatible with enterprise .NET and Python Semantic Kernel plugins."],
  },
];

export const API_REF_DOCS: ReadonlyArray<DocEntry> = [
  {
    slug: "chat-completions",
    title: "Chat Completions",
    category: "API Reference",
    summary: "POST https://api.logicintelligencetechnologies.in/v1/chat/completions for streaming and non-streaming completions.",
    codeTitle: "POST /v1/chat/completions",
    code: `curl -X POST https://api.logicintelligencetechnologies.in/v1/chat/completions \\
  -H "Authorization: Bearer $LOGIC_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"logic-swift-1.0","stream":true,"messages":[{"role":"user","content":"Hello"}]}'`,
    notes: ["Supports logic-swift-1.0, logic-core-1.0, logic-prism-1.0, logic-forge-1.0 and logic-apex-1.0 (Pro and above)."],
  },
  {
    slug: "streaming",
    title: "SSE Streaming",
    category: "API Reference",
    summary: "Stream answers with Server-Sent Events and read the token usage at the end.",
    codeTitle: "stream=true",
    code: `data: {"id":"chatcmpl_...","choices":[{"delta":{"content":"Hello"}}]}\n\ndata: [DONE]`,
    notes: ["Pass stream: true on /v1/chat/completions."],
  },
  {
    slug: "models",
    title: "Models Catalogue",
    category: "API Reference",
    summary: "GET https://api.logicintelligencetechnologies.in/v1/models returns the 3 approved LIT models and live minor-unit pricing.",
    codeTitle: "GET /v1/models",
    code: `curl https://api.logicintelligencetechnologies.in/v1/models`,
    notes: ["Exposes context windows, capabilities, and INR/USD retail rate cards."],
  },
  {
    slug: "embeddings",
    title: "Retrieval & Embeddings Scope",
    category: "API Reference",
    summary: "Truthful disclosure: document retrieval & Hybrid RRF + CRAG run natively inside /logic Projects and /api/mcp rather than a standalone /v1/embeddings endpoint.",
    codeTitle: "Universal MCP Retrieval",
    code: `POST https://www.logicintelligencetechnologies.in/api/mcp`,
    notes: ["Use Project Knowledge Files or MCP search tools for semantic retrieval."],
  },
  {
    slug: "batches",
    title: "Batch Processing (40% Off)",
    category: "API Reference",
    summary: "Async batch endpoints (/v1/batches) delivering a 40% retail discount for offline workloads.",
    codeTitle: "GET /v1/batches",
    code: `curl https://api.logicintelligencetechnologies.in/v1/batches -H "Authorization: Bearer $LOGIC_API_KEY"`,
    notes: ["Applies a 40% discount across input, cached, and output tokens."],
  },
  {
    slug: "pricing",
    title: "Pricing & FX Reference",
    category: "API Reference",
    summary: "Prices per million tokens, billed exactly in whole paise and USD micro-cents.",
    codeTitle: "GET /docs/pricing",
    code: `See /docs/pricing for the interactive INR/USD Rate Card and Workload Estimator.`,
    notes: ["All billing math uses exact integer minor units with zero floating-point drift."],
  },
  {
    slug: "api-keys",
    title: "Virtual API Keys (lsi_live_)",
    category: "API Reference",
    summary: "Create scoped 256-bit API keys. Logic stores only their SHA-256 hash, never the key.",
    codeTitle: "Authorization Header",
    code: `Authorization: Bearer lsi_live_...`,
    notes: ["Create, scope, and revoke keys in Logic Console -> Virtual Keys."],
  },
  {
    slug: "openai-compatibility",
    title: "OpenAI Compatibility",
    category: "API Reference",
    summary: "Drop-in baseURL compatibility for OpenAI SDKs across Python, TypeScript, and Go.",
    codeTitle: "Base URL",
    code: `https://api.logicintelligencetechnologies.in/v1`,
    notes: ["Keys start with lsi_live_ and are shown once."],
  },
  {
    slug: "cost-estimation",
    title: "Pre-Flight Cost Estimation",
    category: "API Reference",
    summary: "Estimate token counts and exact retail paise / micro-USD before calling inference.",
    codeTitle: "POST /v1/tokens/count",
    code: `curl -X POST https://api.logicintelligencetechnologies.in/v1/tokens/count \\
  -H "Content-Type: application/json" \\
  -d '{"model":"logic-core-1.0","messages":[{"role":"user","content":"Estimate cost"}]}'`,
    notes: ["Supports batch: true and web_search_count estimation."],
  },
  {
    slug: "error-handling",
    title: "Error Handling",
    category: "API Reference",
    summary: "Consistent JSON error envelopes across 400, 401, 402, 404, 429, and 502/503 responses.",
    codeTitle: "Error Envelope",
    code: `{"error":{"type":"authentication_error","message":"Provide a valid lsi_live_ Bearer API key."}}`,
    notes: ["Never returns HTML 404s on api.logicintelligencetechnologies.in."],
  },
];

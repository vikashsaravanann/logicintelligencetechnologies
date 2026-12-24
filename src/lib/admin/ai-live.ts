import { LOGIC_MODELS, resolveModelId, type LogicModelId } from "@/config/logic-models";

/** Where a request came from. Telegram and WhatsApp come from channel_messages. */
export type AiSource = "web" | "api" | "cli" | "mcp" | "telegram" | "whatsapp" | "instagram";
export const AI_SOURCES: ReadonlyArray<{ id: AiSource; label: string }> = [
  { id: "web", label: "Website chat" },
  { id: "api", label: "Developer API" },
  { id: "cli", label: "Logic CLI" },
  { id: "mcp", label: "MCP clients" },
  { id: "telegram", label: "Telegram" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "instagram", label: "Instagram" },
];

export type UsageRow = Readonly<{
  created_at: string;
  source: string | null;
  model: string | null;
  latency_ms: number | null;
  status_code: number | null;
  input_tokens: number | null;
  output_tokens: number | null;
  endpoint?: string | null;
  /** Name of the developer key that was used. */
  key_name?: string | null;
}>;
export type ChannelRow = Readonly<{ created_at: string; channel: string; status: string }>;

export type ModelLive = {
  id: LogicModelId | "byok" | "tools";
  label: string;
  engines: ReadonlyArray<string>;
  last5m: number;
  last1h: number;
  last24h: number;
  avgLatencyMs: number | null;
  errorRate: number;
  tokens24h: number;
  /** Requests per minute for the last 30 minutes, oldest first. */
  perMinute: number[];
  lastAt: string | null;
};
export type AiLiveSnapshot = {
  generatedAt: string;
  models: ModelLive[];
  sources: Array<{ id: AiSource; label: string; last1h: number; last24h: number }>;
  /** Source → model request counts in the last hour (drives the animated links). */
  links: Array<{ source: AiSource; model: ModelLive["id"]; count: number }>;
  recent: Array<{ at: string; source: AiSource; model: string; latencyMs: number | null; ok: boolean; tokens: number; keyName: string | null; status: number | null }>;
  totals: { last5m: number; last1h: number; last24h: number; errors24h: number };
};

const MIN = 60_000;
/** Search and lookup tools answer without a model. */
const TOOLS = new Set(["live-search", "rag-hybrid"]);
const asSource = (s: string | null): AiSource => (s === "api" || s === "cli" || s === "mcp" ? s : "web");

/** Pure: turns raw usage and channel rows into the live board's numbers. */
export function summarizeAiActivity(usage: ReadonlyArray<UsageRow>, channel: ReadonlyArray<ChannelRow>, nowMs: number): AiLiveSnapshot {
  const models = new Map<ModelLive["id"], ModelLive & { latSum: number; latN: number; errors: number }>();
  for (const m of LOGIC_MODELS) {
    models.set(m.id, { id: m.id, label: m.label, engines: m.engines, last5m: 0, last1h: 0, last24h: 0, avgLatencyMs: null, errorRate: 0, tokens24h: 0, perMinute: Array(30).fill(0), lastAt: null, latSum: 0, latN: 0, errors: 0 });
  }
  models.set("byok", { id: "byok", label: "Your own key (BYOK)", engines: ["user's provider"], last5m: 0, last1h: 0, last24h: 0, avgLatencyMs: null, errorRate: 0, tokens24h: 0, perMinute: Array(30).fill(0), lastAt: null, latSum: 0, latN: 0, errors: 0 });

  models.set("tools", { id: "tools", label: "Search tools", engines: ["LIT search"], last5m: 0, last1h: 0, last24h: 0, avgLatencyMs: null, errorRate: 0, tokens24h: 0, perMinute: Array(30).fill(0), lastAt: null, latSum: 0, latN: 0, errors: 0 });

  const srcCount = new Map<AiSource, { last1h: number; last24h: number }>(AI_SOURCES.map((s) => [s.id, { last1h: 0, last24h: 0 }]));
  const linkCount = new Map<string, number>();
  const recent: AiLiveSnapshot["recent"] = [];
  const totals = { last5m: 0, last1h: 0, last24h: 0, errors24h: 0 };

  const sorted = [...usage].sort((a, b) => b.created_at.localeCompare(a.created_at));
  for (const r of sorted) {
    const t = Date.parse(r.created_at);
    if (!Number.isFinite(t)) continue;
    const age = nowMs - t;
    if (age < 0 || age > 24 * 60 * MIN) continue;
    const id: ModelLive["id"] = resolveModelId(r.model ?? "") ?? (TOOLS.has(r.model ?? "") ? "tools" : "byok");
    const m = models.get(id)!;
    const ok = r.status_code === null || r.status_code < 400;
    const source = asSource(r.source);
    m.last24h += 1;
    totals.last24h += 1;
    m.tokens24h += (r.input_tokens ?? 0) + (r.output_tokens ?? 0);
    if (!ok) { m.errors += 1; totals.errors24h += 1; }
    if (typeof r.latency_ms === "number" && r.latency_ms >= 0) { m.latSum += r.latency_ms; m.latN += 1; }
    m.lastAt ??= r.created_at;
    srcCount.get(source)!.last24h += 1;
    if (age <= 60 * MIN) {
      m.last1h += 1; totals.last1h += 1; srcCount.get(source)!.last1h += 1;
      linkCount.set(`${source}|${id}`, (linkCount.get(`${source}|${id}`) ?? 0) + 1);
    }
    if (age <= 5 * MIN) { m.last5m += 1; totals.last5m += 1; }
    if (age < 30 * MIN) m.perMinute[29 - Math.floor(age / MIN)] += 1;
    if (recent.length < 15) recent.push({ at: r.created_at, source, model: m.label, latencyMs: r.latency_ms, ok, tokens: (r.input_tokens ?? 0) + (r.output_tokens ?? 0), keyName: r.key_name ?? null, status: r.status_code });
  }

  // Telegram, WhatsApp and Instagram replies are answered by Logic Core 1.0.
  for (const c of channel) {
    const t = Date.parse(c.created_at);
    const age = nowMs - t;
    if (!Number.isFinite(t) || age < 0 || age > 24 * 60 * MIN) continue;
    if (c.channel !== "telegram" && c.channel !== "whatsapp" && c.channel !== "instagram") continue;
    const s = srcCount.get(c.channel)!;
    s.last24h += 1;
    const core = models.get("core")!;
    core.last24h += 1; totals.last24h += 1;
    if (c.status === "failed") { core.errors += 1; totals.errors24h += 1; }
    if (age <= 60 * MIN) {
      s.last1h += 1; core.last1h += 1; totals.last1h += 1;
      linkCount.set(`${c.channel}|core`, (linkCount.get(`${c.channel}|core`) ?? 0) + 1);
    }
    if (age <= 5 * MIN) { core.last5m += 1; totals.last5m += 1; }
    if (age < 30 * MIN) core.perMinute[29 - Math.floor(age / MIN)] += 1;
  }

  const outModels: ModelLive[] = [...models.values()]
    .filter((m) => (m.id !== "byok" && m.id !== "tools") || m.last24h > 0)
    .map(({ latSum, latN, errors, ...m }) => ({
      ...m,
      avgLatencyMs: latN ? Math.round(latSum / latN) : null,
      errorRate: m.last24h ? Math.round((errors / m.last24h) * 1000) / 10 : 0,
    }));

  return {
    generatedAt: new Date(nowMs).toISOString(),
    models: outModels,
    sources: AI_SOURCES.map((s) => ({ ...s, ...srcCount.get(s.id)! })),
    links: [...linkCount.entries()].map(([k, count]) => {
      const [source, model] = k.split("|") as [AiSource, ModelLive["id"]];
      return { source, model, count };
    }),
    recent,
    totals,
  };
}

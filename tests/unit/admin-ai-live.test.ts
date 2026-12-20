import assert from "node:assert/strict";
import test from "node:test";
import { summarizeAiActivity } from "../../src/lib/admin/ai-live";

const now = Date.parse("2026-12-21T10:00:00Z");
const ago = (min: number) => new Date(now - min * 60_000).toISOString();

test("counts requests per model and source, mapping old ids and labels", () => {
  const snap = summarizeAiActivity(
    [
      { created_at: ago(1), source: "web", model: "Logic Swift 1.0", latency_ms: 800, status_code: 200, input_tokens: 100, output_tokens: 50 },
      { created_at: ago(2), source: "api", model: "logic-opus-0.1", latency_ms: 1200, status_code: 200, input_tokens: 10, output_tokens: 10 },
      { created_at: ago(30), source: "mcp", model: "apex", latency_ms: 3000, status_code: 500, input_tokens: 0, output_tokens: 0 },
      { created_at: ago(60 * 30), source: "web", model: "swift", latency_ms: 1, status_code: 200, input_tokens: 0, output_tokens: 0 },
    ],
    [{ created_at: ago(3), channel: "telegram", status: "sent" }],
    now,
  );
  const swift = snap.models.find((m) => m.id === "swift")!;
  assert.equal(swift.last5m, 2);
  assert.equal(swift.avgLatencyMs, 1000);
  assert.equal(swift.tokens24h, 170);
  const apex = snap.models.find((m) => m.id === "apex")!;
  assert.equal(apex.errorRate, 100);
  assert.equal(snap.models.find((m) => m.id === "core")!.last1h, 1, "Telegram replies count for Core");
  assert.equal(snap.sources.find((s) => s.id === "telegram")!.last1h, 1);
  assert.equal(snap.totals.last24h, 4, "rows older than 24 h are ignored");
  assert.deepEqual(snap.links.find((l) => l.source === "api")?.model, "swift");
  assert.equal(snap.models.some((m) => m.id === "byok"), false, "BYOK row hidden when unused");
});

test("unknown models are grouped as BYOK and nothing throws on bad dates", () => {
  const snap = summarizeAiActivity(
    [
      { created_at: ago(1), source: null, model: "gpt-4o", latency_ms: null, status_code: null, input_tokens: null, output_tokens: null },
      { created_at: "not-a-date", source: "web", model: "core", latency_ms: 1, status_code: 200, input_tokens: 1, output_tokens: 1 },
    ],
    [],
    now,
  );
  assert.equal(snap.models.find((m) => m.id === "byok")?.last5m, 1);
  assert.equal(snap.totals.last24h, 1);
});

import assert from "node:assert/strict";
import test from "node:test";
import { GET as getModels } from "../../src/app/api/v1/models/route";
import { POST as countTokens } from "../../src/app/api/v1/tokens/count/route";
import { GET as listBatches } from "../../src/app/api/v1/batches/route";
import { POST as transcribeAudio } from "../../src/app/api/v1/audio/transcriptions/route";

test("GET /api/v1/models returns the 5 approved LIT models with integer retail pricing", async () => {
  const res = await getModels(new Request("https://api.logicintelligencetechnologies.in/v1/models"));
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.object, "list");
  assert.equal(json.data.length, 5);
  assert.deepEqual(
    json.data.map((m: { display_name: string }) => m.display_name),
    ["Logic Swift 1.0", "Logic Core 1.0", "Logic Prism 1.0", "Logic Forge 1.0", "Logic Apex 1.0"],
  );
  for (const m of json.data) {
    assert.ok(Number.isInteger(m.pricing.per_1m_tokens.input_paise));
    assert.ok(Number.isInteger(m.pricing.per_1m_tokens.output_micro_usd));
    assert.equal(m.pricing.batch_discount_bps, 4000);
  }
});

test("POST /api/v1/tokens/count estimates tokens and retail cost deterministically", async () => {
  const res = await countTokens(
    new Request("https://api.logicintelligencetechnologies.in/v1/tokens/count", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "logic-core-1.0",
        messages: [{ role: "user", content: "Hello world from Coimbatore!" }],
        max_tokens: 200,
        web_search_count: 1,
      }),
    }),
  );
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.object, "token_count_estimate");
  assert.equal(json.model, "logic-core-1.0");
  assert.ok(json.input_tokens > 0);
  assert.ok(Number.isInteger(json.estimated_cost.retail_paise));
  assert.ok(json.estimated_cost.retail_paise >= 110);
});

test("POST /api/v1/tokens/count returns 400 on unknown model", async () => {
  const res = await countTokens(
    new Request("https://api.logicintelligencetechnologies.in/v1/tokens/count", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: "logic-pulse-1", messages: [] }),
    }),
  );
  assert.equal(res.status, 400);
});

test("GET /api/v1/batches and POST /api/v1/audio/transcriptions require valid Bearer API key", async () => {
  const batchRes = await listBatches(new Request("https://api.logicintelligencetechnologies.in/v1/batches"));
  assert.equal(batchRes.status, 401);
  const audioRes = await transcribeAudio(
    new Request("https://api.logicintelligencetechnologies.in/v1/audio/transcriptions", { method: "POST" }),
  );
  assert.equal(audioRes.status, 401);
});

import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../../src/app/api/v1/models/route";
import { GET as v1Models } from "../../src/app/v1/models/route";

test("public model catalog does not claim unsupported function tools or MCP execution", async () => {
  const response = await GET(new Request("http://localhost/api/v1/models"));
  const body = (await response.json()) as {
    data: { capabilities: { streaming: boolean; vision: boolean; web_search: boolean; structured_tools: boolean; mcp: boolean } }[];
  };

  assert.equal(response.status, 200);
  assert.equal(body.data.length, 5);
  for (const model of body.data) {
    assert.equal(model.capabilities.streaming, true);
    assert.equal(model.capabilities.vision, true);
    assert.equal(model.capabilities.web_search, true);
    assert.equal(model.capabilities.structured_tools, false);
    assert.equal(model.capabilities.mcp, false);
  }
});

test("OpenAI-compatible /v1 model route exposes the established model catalog", async () => {
  const response = await v1Models(new Request("http://localhost/v1/models"));
  const body = (await response.json()) as { object: string; data: { id: string }[] };
  assert.equal(response.status, 200);
  assert.equal(body.object, "list");
  assert.deepEqual(body.data.map((model) => model.id), [
    "logic-swift-1.0",
    "logic-core-1.0",
    "logic-prism-1.0",
    "logic-forge-1.0",
    "logic-apex-1.0",
  ]);
});

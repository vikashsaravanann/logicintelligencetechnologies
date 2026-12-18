import assert from "node:assert/strict";
import test from "node:test";
import { GET, OPTIONS } from "../../src/app/api/v1/route";

test("API root returns a public, uncached JSON gateway status", async () => {
  const request = new Request("https://api.logicintelligencetechnologies.in/");
  const response = await GET(request);

  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /application\/json/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    object: "api_status",
    status: "ok",
    service: "logic-intelligence-technologies-api",
    version: "v1",
  });
});

test("API root supports first-party CORS preflight", () => {
  const request = new Request("https://api.logicintelligencetechnologies.in/", {
    method: "OPTIONS",
    headers: {
      origin: "https://console.logicintelligencetechnologies.in",
      "access-control-request-method": "GET",
    },
  });
  const response = OPTIONS(request);

  assert.equal(response.status, 204);
  assert.equal(
    response.headers.get("access-control-allow-origin"),
    "https://console.logicintelligencetechnologies.in",
  );
  assert.equal(response.headers.get("access-control-allow-methods"), "GET");
});

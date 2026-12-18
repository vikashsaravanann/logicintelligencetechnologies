import assert from "node:assert/strict";
import test from "node:test";
import { apiCorsHeaders, apiCorsOptions } from "../../src/lib/logic/api-cors";

test("API CORS allows first-party origins without enabling credentialed requests", () => {
  const headers = apiCorsHeaders(
    "https://www.logicintelligencetechnologies.in",
    ["POST"],
    { deploymentUrl: null, isDevelopment: false },
  );

  assert.equal(headers["Access-Control-Allow-Origin"], "https://www.logicintelligencetechnologies.in");
  assert.equal(headers["Access-Control-Allow-Methods"], "POST");
  assert.match(headers["Access-Control-Allow-Headers"], /authorization/i);
  assert.equal(headers["Access-Control-Allow-Credentials"], undefined);
  assert.equal(headers.Vary, "Origin");
});

test("API CORS allows the first-party app subdomains", () => {
  const origins = [
    "https://api.logicintelligencetechnologies.in",
    "https://console.logicintelligencetechnologies.in",
    "https://docs.logicintelligencetechnologies.in",
    "https://ai.logicintelligencetechnologies.in",
    "https://logic.logicintelligencetechnologies.in",
    "https://logicvoice.logicintelligencetechnologies.in",
    "https://status.logicintelligencetechnologies.in",
    "https://groundline.logicintelligencetechnologies.in",
  ];

  for (const origin of origins) {
    assert.equal(
      apiCorsHeaders(origin, ["GET"], { deploymentUrl: null, isDevelopment: false })[
        "Access-Control-Allow-Origin"
      ],
      origin,
      origin,
    );
  }
});

test("API CORS rejects unregistered origins and allows the exact Vercel preview host", () => {
  const untrusted = apiCorsHeaders(
    "https://attacker.example",
    ["GET"],
    { deploymentUrl: "lit-preview.vercel.app", isDevelopment: false },
  );
  const preview = apiCorsHeaders(
    "https://lit-preview.vercel.app",
    ["GET"],
    { deploymentUrl: "lit-preview.vercel.app", isDevelopment: false },
  );

  assert.equal(untrusted["Access-Control-Allow-Origin"], undefined);
  assert.equal(preview["Access-Control-Allow-Origin"], "https://lit-preview.vercel.app");
});

test("API preflight responds with the requested endpoint method and allowed headers", () => {
  const request = new Request("https://api.logicintelligencetechnologies.in/v1/chat/completions", {
    method: "OPTIONS",
    headers: {
      origin: "https://logicintelligencetechnologies.in",
      "access-control-request-method": "POST",
      "access-control-request-headers": "authorization,content-type",
    },
  });

  const response = apiCorsOptions(request, ["POST"]);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get("access-control-allow-origin"), "https://logicintelligencetechnologies.in");
  assert.equal(response.headers.get("access-control-allow-methods"), "POST");
  assert.match(response.headers.get("access-control-allow-headers") ?? "", /authorization/i);
});

import assert from "node:assert/strict";
import test from "node:test";
import { LogicApiChatBody } from "../../src/lib/logic/api-chat-schema";

test("chat API accepts documented fields and rejects unsupported OpenAI parameters", () => {
  const request = {
    model: "logic-swift-1.0",
    messages: [{ role: "user", content: "Explain solar power." }],
    stream: false,
  };

  assert.equal(LogicApiChatBody.safeParse(request).success, true);
  assert.equal(LogicApiChatBody.safeParse({ ...request, tools: [] }).success, false);
  assert.equal(LogicApiChatBody.safeParse({ ...request, temperature: 0.2 }).success, false);
  assert.equal(
    LogicApiChatBody.safeParse({
      ...request,
      messages: [{ role: "user", content: "Explain solar power.", tool_calls: [] }],
    }).success,
    false,
  );
});

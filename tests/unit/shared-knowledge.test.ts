// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeModule;

import assert from "node:assert/strict";
import test from "node:test";

const { sharedKnowledge } = require("../../src/lib/logic/knowledge") as typeof import("../../src/lib/logic/knowledge");
const { SHARED_KNOWLEDGE } = require("../../src/data/logic-shared-knowledge") as typeof import("../../src/data/logic-shared-knowledge");

test("founder knowledge notes are loaded without contact details or links", () => {
  assert.ok(SHARED_KNOWLEDGE.length > 100);
  const all = JSON.stringify(SHARED_KNOWLEDGE);
  assert.doesNotMatch(all, /@gmail\.com|https?:\/\/[a-z0-9]/i);
});

test("technical questions pull the matching notes", () => {
  const rag = sharedKnowledge("explain the 7 types of RAG");
  assert.match(rag, /FOUNDER KNOWLEDGE NOTES/);
  assert.match(rag, /RAG/);
  const race = sharedKnowledge("how do I prevent a race condition when booking the last seat?");
  assert.match(race, /Race Condition/i);
  assert.ok(rag.length <= 1900);
});

test("small talk and company questions get no notes", () => {
  assert.equal(sharedKnowledge("hi"), "");
  assert.equal(sharedKnowledge("what is your office address"), "");
});

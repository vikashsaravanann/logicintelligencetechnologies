/** Saved examples are deleted only for people who really switched the setting off, and only agreed replies are ever exported. */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Row, type Tables } from "../fixtures/fake-supabase";

const db: Tables = {};
const failing = new Set<string>();
const client = { ...fakeAdmin(db, { failing }), auth: { admin: { getUserById: async () => ({ data: { user: null } }) } } };
const id = require.resolve("../../src/lib/supabase/admin");
require.cache[id] = { id, filename: id, loaded: true, exports: { supabaseAdmin: client } } as unknown as NodeJS.Module;

const at = (day: number) => new Date(Date.UTC(2026, 11, day)).toISOString();
const optIn = (user: string, from = at(1)): Row => ({ user_id: user, prefs: { improveModel: true, improveAskedAt: from } });
const example = (user: string): Row => ({ id: `e-${user}`, source: "conversation", user_id: user, message_id: `m-${user}`, question: "q", answer: "a", quality: 1 });
const message = (n: number, role: string, content: string, model: string | null, day: number): Row => ({ id: `m${n}`, conversation_id: "c1", user_id: "u1", role, content, model, feedback: null, attachments: null, created_at: at(day) });

describe("learning from chats", () => {
  beforeEach(() => {
    failing.clear();
    for (const table of Object.keys(db)) delete db[table];
    Object.assign(db, { logic_messages: [], logic_message_ratings: [], logic_conversations: [{ id: "c1", user_id: "u1", updated_at: at(20) }] });
  });

  it("deletes nothing when the list of people who agreed cannot be read", async () => {
    const { collectExamples } = await import("../../src/lib/logic/learning/collect");
    db.user_settings = [optIn("u1")];
    db.logic_training_examples = [example("u1")];
    failing.add("user_settings");
    await assert.rejects(collectExamples());
    assert.equal(db.logic_training_examples.length, 1);
  });

  it("keeps everybody's examples when more than 1,000 people agreed, and removes only those of people who switched it off", async () => {
    const { collectExamples } = await import("../../src/lib/logic/learning/collect");
    const users = Array.from({ length: 1_203 }, (_, i) => `u${String(i).padStart(4, "0")}`);
    db.user_settings = users.map((user) => optIn(user));
    db.logic_training_examples = [...users.map(example), example("left")];
    assert.equal((await collectExamples()).removed, 1);
    assert.equal(db.logic_training_examples.length, 1_203);
  });

  it("exports only what was agreed: nothing from before, and no replies of other companies' models", async () => {
    const { buildTrainingExport } = await import("../../src/lib/logic/training");
    db.user_settings = [optIn("u1", at(10))];
    db.logic_messages = [
      message(1, "user", "Before the switch", null, 5), message(2, "assistant", "An old reply", "Logic Core 1.0", 5),
      message(3, "user", "After the switch", null, 11), message(4, "assistant", "Our own reply", "Logic Core 1.0", 11),
      message(5, "assistant", "A reply made with a personal key", "claude-opus", 12),
    ];
    const text = await buildTrainingExport();
    assert.match(text, /After the switch/);
    assert.match(text, /Our own reply/);
    assert.doesNotMatch(text, /Before the switch|An old reply|personal key/);
  });
});

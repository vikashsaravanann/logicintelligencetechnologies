/** The line about learning in a real chat: in the first answer, once, and "stop learning" works before everything else. */
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

const put = (id: string, exports: unknown) => { const p = require.resolve(id); require.cache[p] = { id: p, filename: p, loaded: true, exports } as unknown as NodeModule; };
const id = "919811122231", tables: Tables = { channel_messages: [], channel_chats: [{ channel: "whatsapp", chat_id: id, no_learning: false, learning_told_at: null }] }, asked: string[] = [], failed: string[] = [];
put("server-only", {});
const base = fakeAdmin(tables), db = { ...base, from: (t: string) => Object.assign(base.from(t), { upsert: async () => ({ error: null }) }) };
put("../../src/lib/supabase/admin", { supabaseAdmin: db });
put("../../src/lib/logic/server", { db, buildSystemPrompt: () => "" });
put("../../src/lib/omnichannel/founder", { handleFounderCommand: async () => false, notifyFounder: async () => undefined });
put("../../src/lib/qstash/client", { scheduleHandoffChecks: async () => true });
put("../../src/lib/ops/failure", { recordFailure: async (area: string) => { failed.push(area); } });
put("../../src/lib/leads-sheet/inbox", { takeChatAnswer: async (_c: string, text: string) => { asked.push(text); return null; } });
process.env.WHATSAPP_ACCESS_TOKEN = "test"; process.env.WHATSAPP_PHONE_NUMBER_ID = "1";
globalThis.fetch = (async () => new Response(JSON.stringify({ messages: [{ id: "wamid.1" }] }), { status: 200 })) as typeof fetch;
/* eslint-disable-next-line @typescript-eslint/no-require-imports */
const { handleInbound } = require("../../src/lib/omnichannel/channels") as typeof import("../../src/lib/omnichannel/channels");
let n = 0;
const say = async (text: string) => { await handleInbound({ channel: "whatsapp", chatId: id, externalId: `m${++n}`, senderName: "Ravi", text }); return String(tables.channel_messages.filter((m) => m.direction === "out").at(-1)?.body ?? ""); };
const chat = () => tables.channel_chats[0];

test("the line comes with the first answer after the start, once, and stop learning is saved", async () => {
  mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-30T10:00:00+05:30") });
  assert.doesNotMatch(await say("HUMAN"), /STOP LEARNING/, "not before the start");
  mock.timers.setTime(Date.parse("2027-01-02T10:00:00+05:30"));
  const first = await say("BOT");
  assert.match(first, /How can I help\?\n\nWe learn from chats, without personal data, to answer better\./);
  assert.doesNotMatch(await say("HUMAN"), /STOP LEARNING/, "only once");
  asked.length = 0;
  assert.match(await say("stop learning"), /do not learn from your chat any more/, "also while a person has taken over");
  assert.equal(chat().no_learning, true);
  assert.equal(asked.length, 0, "it is not read as a no to our letter");
  assert.match(await say("forget this"), /written here so far/);
  assert.match(await say("start learning"), /learn from your chat again/);
  assert.equal(chat().no_learning, false);
  assert.deepEqual(failed, []);
  mock.timers.reset();
});

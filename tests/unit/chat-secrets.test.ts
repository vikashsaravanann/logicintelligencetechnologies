/** Somebody types a password into the chat: it is not stored, not given to the assistant and not written into the sheet. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { fakeDb, type Tables } from "../helpers/fake-db";

const put = (id: string, exports: unknown) => { const p = require.resolve(id); require.cache[p] = { id: p, filename: p, loaded: true, exports } as unknown as NodeModule; };
const tables: Tables = { channel_messages: [], channel_chats: [] }, sent: string[] = [], asked: string[] = [];
const base = fakeDb(tables);
put("server-only", {});
const db = { ...base, from: (t: string) => Object.assign(base.from(t), { upsert: async () => ({ error: null }) }) };
put("../../src/lib/supabase/admin", { supabaseAdmin: db });
put("../../src/lib/logic/server", { db, buildSystemPrompt: () => "" });
put("../../src/lib/omnichannel/founder", { handleFounderCommand: async () => false, notifyFounder: async () => undefined });
put("../../src/lib/notify/founder-alerts", { isFounderChat: () => false, founderWhatsApp: () => null });
put("../../src/lib/leads-sheet/inbox", { takeChatAnswer: async (_c: string, text: string) => { asked.push(text); return null; } });
process.env.WHATSAPP_ACCESS_TOKEN = "test"; process.env.WHATSAPP_PHONE_NUMBER_ID = "1";
globalThis.fetch = (async (_url: string, init?: { body?: string }) => { sent.push(String(init?.body ?? "")); return new Response(JSON.stringify({ messages: [{ id: "wamid.1" }] }), { status: 200 }); }) as typeof fetch;
/* eslint-disable-next-line @typescript-eslint/no-require-imports */
const { handleInbound } = require("../../src/lib/omnichannel/channels") as typeof import("../../src/lib/omnichannel/channels");

test("a password in the chat is masked, answered with a warning, and goes nowhere else", async () => {
  await handleInbound({ channel: "whatsapp", chatId: "919000000001", externalId: "m1", senderName: "Ravi", text: "cPanel user ravi, password: Ravi@12345" });
  const stored = JSON.stringify(tables);
  assert.ok(!stored.includes("Ravi@12345"), "never in the database");
  assert.match(stored, /It was not saved/);
  assert.equal(asked.length, 0, "the sheet does not see it");
  assert.ok(sent.some((b) => /We have not saved this message/.test(b)), "the customer is warned");
  assert.ok(!sent.some((b) => b.includes("Ravi@12345")));
});

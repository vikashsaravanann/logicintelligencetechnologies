/** The inbox: ticks like WhatsApp, a composer under the messages, and a back button for the phone. */
import assert from "node:assert/strict";
import { test } from "node:test";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { tickFor } from "../../src/app/admin/inbox/ticks";
import { InboxPanes, ChannelCards, type InboxPanesProps } from "../../src/app/admin/inbox/InboxPanes";

(globalThis as { React?: unknown }).React = React;
const chat = { channel: "whatsapp" as const, chat_id: "919876543210", display_name: "Asha", ai_paused: false, last_message_at: "2026-12-27T10:00:00Z", handoff_requested_at: null, handoff_answered_at: null, assigned_to: null };
const message = (id: string, status: string, direction: "in" | "out" = "out") => ({ id, status, direction, body: `message ${id}`, sent_by: null, created_at: "2026-12-27T10:00:00Z" });
const noop = async () => {};
const html = (more: Partial<InboxPanesProps> = {}) =>
  renderToStaticMarkup(React.createElement(InboxPanes, { basePath: "/admin/inbox", chats: [chat], selected: chat, messages: [message("1", "received", "in"), message("2", "sent"), message("3", "delivered"), message("4", "read"), message("5", "failed")], team: [], now: Date.parse("2026-12-27T11:00:00Z"), replyAction: noop, pauseAction: noop, assignAction: noop, ...more }));

test("each state of our message has its mark, and an incoming message has none", () => {
  assert.deepEqual(["sent", "delivered", "read", "failed", "received", "queued"].map(tickFor), ["sent", "delivered", "read", "failed", null, null]);
  const page = html();
  for (const label of ["Sent", "Delivered", "Read", "Not sent"]) assert.equal(page.split(`aria-label="${label}"`).length - 1, 1, label);
});

test("an open chat has a back button, the reply box and the controls", () => {
  const page = html();
  assert.match(page, /aria-label="Back to all chats"/);
  assert.match(page, /name="content"/);
  assert.match(page, /Take over \(pause AI\)/);
  assert.match(page, /name="assignedTo"/);
  assert.match(html({ selected: { ...chat, ai_paused: true } }), /Resume AI replies/);
});

test("without an open chat there is no reply box, and channel cards share one size", () => {
  assert.doesNotMatch(html({ selected: null, messages: [] }), /name="content"/);
  assert.match(renderToStaticMarkup(React.createElement(ChannelCards, { channels: [{ id: "a", label: "A", ok: true, text: "x" }] })), /auto-rows-fr/);
});

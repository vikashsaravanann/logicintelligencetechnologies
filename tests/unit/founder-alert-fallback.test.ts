/**
 * An alert to the founder must never disappear.
 *
 * WhatsApp only accepts a free message within 24 hours of the founder's own last
 * message. Outside that window it needs an approved template, and templates are
 * off until a payment method is added in WhatsApp Manager. So for most of the day
 * WhatsApp refuses every alert. On 28 December 2026 that is exactly what happened:
 * a new lead, an accepted quotation, a paid repair and the morning report were all
 * written as "failed" within a few minutes of each other.
 *
 * Email is the net underneath. It must catch every kind of alert, not only the
 * daily report, because the kinds that matter most are the ones about money and
 * about something breaking.
 */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";
import type { FounderAlert } from "../../src/lib/notify/founder-alerts";

const db: Tables = {};
const mailed: string[] = [];
const stub = (path: string, exports: object) => {
  const id = require.resolve(path);
  require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module;
};

// external_id is unique in the live database (channel_messages_external_id_key), which is
// what makes one event reach the founder once however often a webhook repeats it.
stub("../../src/lib/supabase/admin", { supabaseAdmin: fakeAdmin(db, { unique: { channel_messages: "external_id" } }) });
// WhatsApp refuses everything, as it does whenever the 24 hour window is shut
// and no approved template is switched on.
stub("../../src/lib/omnichannel/channels", {
  whatsAppOpen: async () => false,
  postWhatsApp: async () => ({ ok: false, id: null }),
  sendCard: async () => ({ ok: false, id: null }),
  sendChannelMessage: async () => false,
});
stub("../../src/lib/email/send-email", {
  sendEmail: async ({ subject }: { subject: string }) => {
    mailed.push(subject);
    return { success: true };
  },
});
stub("../../src/lib/email/recipients", { getLeadNotificationRecipients: () => ["founder@example.com"] });

/** One of every kind of alert the company can raise. */
const EVERY_KIND: ReadonlyArray<FounderAlert> = [
  { kind: "payment", reference: "LIT-PAY-1", purpose: "Advance payment", amount: "₹12,500", customer: "Asha" },
  { kind: "lead", name: "Asha", email: "asha@example.com" },
  { kind: "support", ticketRef: "LIT-SUP-1", name: "Asha", subject: "The site is down" },
  { kind: "client_request", request: "problem", client: "Asha", summary: "Checkout fails" },
  { kind: "proposal", reference: "LIT-PRO-1", customer: "Asha", email: "asha@example.com", channel: "website", services: "New website" },
  { kind: "quote_ready", reference: "LIT-Q-1", customer: "Asha", email: "asha@example.com", total: "₹25,000", services: "New website" },
  { kind: "quotation", event: "accepted", reference: "LIT-Q-1", customer: "Asha", total: "₹25,000" },
  { kind: "meeting", customer: "Asha", topic: "Consultation", when: "Monday 10:00", link: "https://meet.example.com/x" },
  { kind: "handoff", channel: "whatsapp", name: "Asha", message: "Can somebody call me?" },
  { kind: "staff_work", name: "Asha", reference: "LIT-ENG-1", staff: "Ravi", project: "New website", summary: "Draft ready", place: "Projects" },
  { kind: "failure", area: "payments", message: "The payment worker stopped" },
  { kind: "order", title: "Good morning", lines: ["Nothing is due today."] },
  { kind: "usage", message: "The monthly budget is nearly used" },
];

describe("an alert to the founder never disappears", () => {
  beforeEach(() => {
    mailed.length = 0;
    for (const table of Object.keys(db)) delete db[table];
    Object.assign(db, { channel_messages: [], email_outbox: [] });
    process.env.FOUNDER_WHATSAPP_NUMBER = "9000000001";
    delete process.env.FOUNDER_INSTAGRAM_USERNAME;
  });

  it("emails the founder for every kind of alert when WhatsApp refuses it", async () => {
    const { notifyFounder } = await import("../../src/lib/omnichannel/founder");
    for (const [index, alert] of EVERY_KIND.entries()) {
      await notifyFounder(alert, `test-${index}`);
    }
    assert.equal(
      mailed.length,
      EVERY_KIND.length,
      `every kind must reach the founder by email. Missing: ${EVERY_KIND.filter((_, i) => !mailed[i]).map((a) => a.kind).join(", ")}`,
    );
  });

  it("says what the alert is about in the subject, so money is recognisable in an inbox", async () => {
    const { notifyFounder } = await import("../../src/lib/omnichannel/founder");
    await notifyFounder({ kind: "payment", reference: "LIT-PAY-9", purpose: "Advance payment", amount: "₹12,500", customer: "Asha" }, "test-money");
    assert.equal(mailed.length, 1);
    assert.match(mailed[0], /payment|paid/i);
  });

  it("writes the same event only once, however often it is raised", async () => {
    const { notifyFounder } = await import("../../src/lib/omnichannel/founder");
    await notifyFounder({ kind: "failure", area: "payments", message: "stopped" }, "same-key");
    await notifyFounder({ kind: "failure", area: "payments", message: "stopped" }, "same-key");
    assert.equal(db.channel_messages?.length, 1, "the second attempt must be recognised as the same event");
  });
});

/** One whole project against an invented database, from the requirements to the last button. Every action comes twice and counts once. */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
stub("server-only", {});
process.env.PROJECT_LINK_SECRET = "only-for-this-test-and-nothing-else";
process.env.NEXT_PUBLIC_SITE_URL = "https://site.test";

const KEYS = ["checklist", "proposal", "sow", "initial-invoice", "onboarding", "development", "delivery-acceptance", "final-payment", "handover"];
const db: Tables = {};
const mails: { to: string; subject: string; idempotencyKey?: string; react: { props: Record<string, any> }; attachments?: { filename: string; content: Buffer }[]; attachmentRefs?: Record<string, string>[] }[] = [];
const stored: Record<string, Buffer> = {};
const founder: string[] = [], failures: string[] = [], chats: { chatId: string; text: string; url?: string }[] = [];
let me: { email: string } | null = null, staff: { userId: string; email: string; role: string } | null = null;

/** Like the live database: a trigger makes the nine steps, a step is there once, accepting is one function. */
function admin() {
  const fake = fakeAdmin(db, {
    unique: { client_engagements: "id", service_orders: "quotation_id" },
    rpc: {
      next_reference: ({ p_prefix }) => `${p_prefix}-2026-${String((db.quotations?.length ?? 0) + 1).padStart(4, "0")}`,
      accept_quotation_v6: ({ p_secure_token, p_expected_total_paise, p_signer_name }) => {
        const q = db.quotations.find((r) => r.secure_token === p_secure_token)!;
        if (q.status === "accepted") return { success: true, already_accepted: true, quotation_id: q.id };
        if (q.status !== "published") return { success: false, error: "INVALID_STATUS" };
        if (q.total_payable_paise !== p_expected_total_paise) return { success: false, error: "PRICE_MISMATCH" };
        Object.assign(q, { status: "accepted", accepted_at: new Date().toISOString() });
        (db.quotation_acceptances ??= []).push({ id: "a", quotation_id: q.id, signer_name: p_signer_name, created_at: new Date().toISOString() });
        for (const s of db.engagement_stages) if (s.engagement_id === q.engagement_id) Object.assign(s, s.stage_key === "proposal" ? { status: "completed" } : s.stage_key === "sow" && s.status === "locked" ? { status: "available" } : {});
        return { success: true, already_accepted: false, quotation_id: q.id };
      },
      request_quotation_revision_v6: ({ p_secure_token }) => { db.quotations.find((r) => r.secure_token === p_secure_token)!.status = "changes_requested"; return { success: true, request_id: "r1" }; },
    },
  });
  return {
    ...fake,
    storage: { from: (bucket: string) => ({ upload: async (path: string, bytes: Buffer) => { stored[`${bucket}/${path}`] = bytes; return { data: {}, error: null }; } }) },
    auth: { admin: { getUserById: async () => ({ data: { user: me && { id: "u", email: me.email, email_confirmed_at: "x", is_anonymous: false } }, error: null }), listUsers: async () => ({ data: { users: [] } }), generateLink: async ({ email }: { email: string }) => ({ data: { properties: { hashed_token: `token-for-${email}` } }, error: null }) } },
    from(table: string) {
      const q = fake.from(table);
      if (table === "client_engagements") {
        const insert = q.insert.bind(q);
        q.insert = (row: Record<string, unknown>) => {
          const waiting = insert({ client_id: null, updated_at: new Date().toISOString(), ...row }), then = waiting.then.bind(waiting);
          waiting.then = (ok: (v: any) => unknown, bad: (e: unknown) => unknown) => then((res: any) => {
            if (res.data) KEYS.forEach((key, i) => (db.engagement_stages ??= []).push({ id: `${res.data.id}-${key}`, engagement_id: res.data.id, stage_key: key, ordinal: i + 1, status: i ? "locked" : "available", snapshot: {} }));
            return ok(res);
          }, bad);
          return waiting;
        };
      }
      if (table === "service_orders") {
        const insert = q.insert.bind(q);
        q.insert = (row: Record<string, unknown>) => insert({ number: `LIT-2026-${1001 + (db.service_orders?.length ?? 0)}`, reminders: 0, ...row });
      }
      if (table === "engagement_stages") {
        q.upsert = (rows: any[]) => {
          for (const r of rows) Object.assign(db.engagement_stages.find((s) => s.engagement_id === r.engagement_id && s.stage_key === r.stage_key)!, r);
          return Promise.resolve({ data: null, error: null });
        };
      }
      return q;
    },
  };
}
stub("../../src/lib/supabase/admin", { supabaseAdmin: admin(), isAdminClientConfigured: () => true });
stub("../../src/lib/email/config", { ...require("../../src/lib/email/config"), isSupabaseLive: () => true });
const sendEmail = async (m: (typeof mails)[number]) => { if (!m.idempotencyKey || !mails.some((x) => x.idempotencyKey === m.idempotencyKey)) mails.push(m); return { success: true, message: "ok" }; };
stub("../../src/lib/email/send-email", { sendEmail });
stub("../../src/lib/email/client", { sendEmail });
stub("../../src/lib/staff/notifications", { notifyAssignedStaffForEngagement: async () => 0 });
stub("../../src/lib/ops/failure", { recordFailure: async (area: string, e: unknown) => { failures.push(`${area}: ${e instanceof Error ? e.stack : e}`); } });
stub("../../src/lib/omnichannel/founder", { notifyFounder: async (a: { title?: string; event?: string; kind: string }, key: string) => { if (!founder.some((f) => f.startsWith(`${key}|`))) founder.push(`${key}|${a.title ?? `${a.kind} ${a.event}`}`); } });
stub("../../src/lib/omnichannel/channels", { sendCard: async (_c: string, chatId: string, card: { text: string; url?: string }) => { chats.push({ chatId, ...card }); return true; }, sendFile: async () => true });
stub("../../src/lib/qstash/client", { publishJsonJob: async () => undefined });
stub("../../src/lib/ai/rate-limit", { rateLimit: async () => true, clientIp: () => "1.1.1.1", checkRateLimit: async () => ({ allowed: true }) });
stub("../../src/lib/auth/session", { getStaffSession: async () => staff });
stub("../../src/lib/auth/client-auth", { getVerifiedClientUser: async () => (me ? { user: { id: "u" }, email: me.email } : null) });
globalThis.fetch = (async () => new Response("", { status: 404 })) as typeof fetch;

const lib = <T,>(name: string) => require(`../../src/lib/projects/${name}`) as T;
const client = () => lib<typeof import("../../src/lib/projects/client-actions")>("client-actions");
const boss = () => lib<typeof import("../../src/lib/projects/founder-actions")>("founder-actions");
const view = () => lib<typeof import("../../src/lib/projects/view")>("view");
const { openProject } = lib<typeof import("../../src/lib/projects/open")>("open");
const stage = (key: string) => db.engagement_stages.find((s) => s.stage_key === key)! as any;
const status = () => Object.fromEntries(KEYS.map((k) => [k, stage(k).status]));
const HER = "asha@example.com", caller = { ip: "1.1.1.1", userAgent: "test" };
const mine = () => mails.filter((m) => m.to === HER);
let ref = "";
const act = (slug: string, body: Record<string, unknown>) => client().clientAct(ref, slug, body, caller);
/** The same press twice: both answers are fine, and the client and the founder hear about it once. */
async function twice(slug: string, body: Record<string, unknown>, more: { mails: number; founder: number }) {
  const before = [mine().length, founder.length], first = await act(slug, body);
  assert.equal(first.ok, true, `${slug}: ${first.error} ${failures.join("\n")}`);
  const again = await act(slug, body);
  assert.equal(again.ok, true, `${slug} again: ${again.error}`);
  assert.deepEqual([mine().length - before[0], founder.length - before[1]], [more.mails, more.founder], `${slug}: mails and messages to the founder: ${founder.slice(before[1])}`);
  return first;
}
const order = async (act: Parameters<ReturnType<typeof boss>["founderAct"]>[1]) => {
  const first = await boss().founderAct(ref, act, "founder on WhatsApp"), before = mine().length;
  assert.equal(first.ok, true, first.text + failures.join("\n"));
  assert.equal((await boss().founderAct(ref, act, "founder on WhatsApp")).ok, true);
  assert.equal(mine().length, before, `${act.do}: the second order sent a mail`);
  return first.text;
};
const WISH = { kind: "website" as const, services: ["business-website"], what: "A website for my bakery with the menu and the opening hours." };
const ONBOARDING = { do: "send", contact: { name: "Asha", phone: "9876543210", email: HER, reach: "whatsapp" }, texts: "now", access: { needed: true, host: "hostinger", invited: true } };

async function open(more: Partial<Parameters<typeof openProject>[0]> = {}) {
  const made = await openProject({ name: "Asha", business: "Asha Bakery", email: HER, kind: "website", source: "form", ...more });
  assert.ok(made.ok, JSON.stringify(made) + failures.join("\n"));
  ref = made.ref;
  return made;
}
/** The ten minutes are over. */
async function quotationGoesOut() {
  const { sendOrder } = require("../../src/lib/orders/service") as typeof import("../../src/lib/orders/service");
  const o = db.service_orders.at(-1)! as any;
  db.profiles = [{ id: "boss", role: "super_admin", email: "boss@example.com" }];
  const { publishQuotation } = require("../../src/lib/quotations/db") as typeof import("../../src/lib/quotations/db");
  const { sendQuotationEmail } = require("../../src/lib/email/send-quotation-email") as typeof import("../../src/lib/email/send-quotation-email");
  assert.ok(sendOrder);
  const q = await publishQuotation(o.quotation_id, "boss");
  await sendQuotationEmail({ quotation: q });
  o.status = "sent";
}
async function pay(key: "initial-invoice" | "final-payment") {
  const v = (await view().getProjectView(ref))!, p = key === "initial-invoice" ? v.payments.first! : v.payments.second!;
  assert.match(p.payPath ?? "", /^\/payment\/\w+$/);
  const { reconcileEngagementStagePayment } = lib<typeof import("../../src/lib/projects/paid")>("paid");
  const input = { engagementRef: ref, stageKey: key, receivedPaise: p.paise, transactionRef: "T1", issuedDocuments: { invoiceNumber: "I", receiptNumber: "R" } };
  const wrong = await reconcileEngagementStagePayment({ ...input, receivedPaise: p.paise - 1 });
  assert.equal(wrong.success, false, "another amount is never taken");
  const first = await reconcileEngagementStagePayment(input), again = await reconcileEngagementStagePayment(input);
  assert.ok(first.success && again.success, JSON.stringify(first) + failures.join("\n"));
  assert.deepEqual([first.recorded, again.recorded], [true, false]);
  return p.paise;
}
const upToAgreement = async () => { await open(); await act("requirements", { do: "send", ...WISH }); await quotationGoesOut(); };

describe("a project from the first to the ninth step", () => {
  beforeEach(() => {
    for (const table of Object.keys(db)) delete db[table];
    db.engagement_stages = []; db.quotations = []; db.payment_orders = [];
    mails.length = founder.length = failures.length = chats.length = 0;
    me = { email: HER }; staff = null;
  });

  it("goes the whole way, each action twice", async () => {
    await open();
    assert.equal(mine().length, 1);
    assert.match(mine()[0].react.props.actionUrl, /^https:\/\/site\.test\/client\/enter\?t=/);
    assert.equal((await openProject({ name: "Asha", email: " ASHA@example.com ", kind: "website", source: "whatsapp" }) as any).already, true);
    assert.equal(db.client_engagements.length, 1);
    assert.equal(mine().length, 1, "no second welcome");

    // 1. The price comes from our list, in the line of ten minutes.
    assert.equal((await act("requirements", { do: "send", ...WISH, notes: "password: hunter22" })).status, 400, "a password is refused");
    await twice("requirements", { do: "send", ...WISH }, { mails: 1, founder: 1 });
    assert.equal(db.quotations.length, 1);
    assert.deepEqual([db.quotations[0].total_payable_paise, db.quotations[0].status, db.service_orders[0].status], [2_500_000, "draft", "held"]);
    assert.equal((await view().getProjectView(ref))!.quotation, null, "a draft is not shown");
    await quotationGoesOut();
    assert.deepEqual([stage("checklist").status, stage("proposal").status], ["approved", "available"]);

    // 2. A change, and the same step again.
    const q = (await view().getProjectView(ref))!.quotation!;
    assert.deepEqual([q.totalPaise, q.firstPaise + q.secondPaise], [2_500_000, 2_500_000]);
    await twice("quotation", { do: "change", text: "Please add a page for our team." }, { mails: 1, founder: 1 });
    assert.equal((await view().getProjectView(ref))!.today.state, "waiting");
    assert.match(await order({ do: "changePrice", paise: 2_700_000, reason: "One more page." }), /27,000/);
    assert.equal(stage("proposal").status, "available");
    assert.equal((await act("quotation", { do: "accept", name: "Asha", totalPaise: 2_500_000 })).ok, false, "never for the old price");
    await twice("quotation", { do: "accept", name: "Asha", totalPaise: 2_700_000 }, { mails: 1, founder: 1 });
    assert.deepEqual([stage("checklist").status, stage("proposal").status, stage("sow").status], ["approved", "completed", "available"]);

    // 3. Signed, and confirmed by itself within the limit.
    await twice("agreement", { do: "sign", name: "Asha", role: "Owner" }, { mails: 1, founder: 1 });
    assert.deepEqual([stage("sow").status, stage("initial-invoice").status], ["approved", "available"]);
    const signed = (await view().getProjectView(ref))!.agreement!;
    assert.equal(signed.signed?.name, "Asha");
    assert.match(signed.sections.map((s) => s.text).join(" "), /27,000/);
    assert.equal((await boss().founderAct(ref, { do: "changePrice", paise: 100_000, reason: "no" + "pe" }, "b")).ok, false, "the price stands after the signature");

    // 4. to 6.
    assert.equal(await pay("initial-invoice"), 1_350_000);
    assert.equal((await act("onboarding", { do: "start" })).ok, false, "first the form");
    assert.equal((await act("onboarding", { ...ONBOARDING, access: { needed: true, note: "password is hunter22" } })).status, 400);
    await twice("onboarding", ONBOARDING, { mails: 0, founder: 1 });
    const plan = (await view().getProjectView(ref))!.plan;
    assert.ok(plan.length >= 4 && plan.some((r) => r.title === "Business Website"));
    assert.ok(!plan.some((r) => /Care/.test(r.title)));
    await twice("onboarding", { do: "start" }, { mails: 1, founder: 1 });
    assert.equal(stage("development").status, "in_progress");
    assert.equal((await boss().founderAct(ref, { do: "approve" }, "b")).ok, false, "an OK that comes twice does not finish the work");
    await order({ do: "progress", percent: 40, note: "The first pages are there." });
    await order({ do: "progress", percent: 60 });
    const progress = (await view().getProjectView(ref))!.progress;
    assert.deepEqual([progress.percent, progress.note], [60, "The first pages are there."], "what is left out stays");

    // 7. Ready, a change, ready again, accepted.
    await order({ do: "ready", link: "https://preview.example.com" });
    assert.deepEqual([stage("development").status, stage("delivery-acceptance").status], ["approved", "available"]);
    await twice("delivery", { do: "change", text: "The phone number is wrong." }, { mails: 1, founder: 1 });
    assert.deepEqual([stage("delivery-acceptance").status, stage("development").status], ["changes_requested", "in_progress"]);
    const back = (await view().getProjectView(ref))!;
    assert.deepEqual([back.today.slug, back.today.state], ["development", "waiting"]);
    await order({ do: "ready", note: "The number is right now." });
    const points = (await view().getProjectView(ref))!.delivery!.points;
    assert.equal((await act("delivery", { do: "accept", name: "Asha", checked: points.slice(1) })).status, 400, "every point");
    await twice("delivery", { do: "accept", name: "Asha", checked: points }, { mails: 1, founder: 1 });
    assert.equal(stage("final-payment").status, "available");

    // 8. and 9.
    assert.equal((await act("handover", { do: "confirm" })).ok, false, "not before everything is paid");
    assert.equal(await pay("final-payment"), 1_350_000);
    assert.equal(stage("handover").status, "available");
    await order({ do: "handover", rows: [{ title: "Your web address" }], note: "All yours." });
    await twice("handover", { do: "confirm", accessRemoved: true }, { mails: 1, founder: 1 });
    const end = (await view().getProjectView(ref))!;
    assert.deepEqual([end.finished, end.today.slug, db.client_engagements[0].status], [true, "handover", "completed"]);
    assert.ok(end.steps.every((s) => s.state === "done"));
    assert.deepEqual(failures, []);
    assert.equal(new Set(mine().map((m) => m.idempotencyKey)).size, mine().length);
    const next = await openProject({ name: "Asha", email: HER, kind: "website", source: "founder" });
    assert.ok(next.ok && !next.already, "after the end he can have a new one");
  });

  it("gives nothing to another address, to a visitor, and no action to our own people", async () => {
    await upToAgreement();
    const before = JSON.stringify(status());
    for (const who of [{ email: "other@example.com" }, null]) {
      me = who;
      assert.equal(await view().getProjectView(ref), null);
      for (const [slug, body] of [["quotation", { do: "accept", name: "X Y", totalPaise: 2_500_000 }], ["quotation", { do: "message", text: "hello" }]] as const) assert.equal((await act(slug, body)).status, 404);
      assert.equal((await client().sendCorrection(ref, { wrong: "aa", right: "bb", name: "XX", email: "x@example.com" })).status, 404);
      assert.equal((await client().openTicket(ref, { subject: "Help me", text: "Please help" })).status, 404);
      assert.deepEqual(await view().listMyProjects(), []);
    }
    me = { email: HER };
    staff = { userId: "b", email: "boss@example.com", role: "super_admin" };
    const seen = (await view().getProjectView(ref))!;
    assert.deepEqual([seen.viewer, seen.quotation?.acceptPath], ["admin", ""]);
    assert.equal((await act("quotation", { do: "accept", name: "Asha", totalPaise: 2_500_000 })).status, 403);
    staff = { userId: "s", email: "dev@example.com", role: "developer" };
    assert.equal(await view().getProjectView(ref), null, "not assigned");
    db.staff_client_assignments = [{ id: "1", staff_user_id: "s", engagement_id: db.client_engagements[0].id, status: "active", expires_at: null }];
    const forStaff = (await view().getProjectView(ref))!;
    assert.deepEqual(
      [forStaff.viewer, forStaff.quotation, forStaff.agreement, forStaff.payments.first, forStaff.payments.second],
      ["staff", null, null, null, null],
      "staff see the work, never the quotation, the agreement or either payment",
    );
    // Nothing of the price may leak anywhere in the whole answer, under any name.
    assert.doesNotMatch(JSON.stringify(forStaff), /2500000|25,000|1350000|13,500/);
    db.staff_client_assignments[0].expires_at = "2020-01-01T00:00:00Z";
    assert.equal(await view().getProjectView(ref), null, "the assignment has ended");
    assert.equal(JSON.stringify(status()), before);
  });

  it("asks the founder when nothing fits, or when the price is above the limit", async () => {
    await open();
    await act("requirements", { do: "send", ...WISH, enough: "more", points: ["Four languages"] });
    assert.equal(db.quotations.length, 0);
    assert.match(founder.at(-1)!, /needs a quotation from you/);
    // He makes it in Admin without choosing the project: the only waiting project of this address gets it.
    const { createQuotationDraft, publishQuotation } = require("../../src/lib/quotations/db") as typeof import("../../src/lib/quotations/db");
    const q = await createQuotationDraft({ company_name: "Asha Bakery", recipient_name: "Asha", recipient_email: HER, project_title: "Website", line_items: [{ service_code: "X", title: "Website in four languages", scope_summary: "Everything", quantity: 1, quoted_unit_price_paise: 9_000_000 }] });
    await publishQuotation(q.id, "boss");
    assert.equal(stage("proposal").status, "available");
    assert.equal(db.quotations[0].engagement_id, db.client_engagements[0].id);
    await act("quotation", { do: "accept", name: "Asha", totalPaise: 9_000_000 });
    await act("agreement", { do: "sign", name: "Asha", role: "Owner" });
    assert.deepEqual([stage("sow").status, stage("initial-invoice").status], ["under_review", "locked"], "above the limit he confirms himself");
    await order({ do: "approve", step: "sow" });
    assert.equal(stage("initial-invoice").status, "available");
    assert.equal((await boss().founderAct(ref, { do: "approve" }, "b")).ok, false, "a payment is never approved by a word");

    for (const table of Object.keys(db)) db[table] = [];
    await open({ kind: "webapp" });
    await act("requirements", { do: "send", kind: "webapp", services: ["custom-saas-development"], what: "A platform for many schools." });
    assert.deepEqual([db.service_orders.at(-1)!.status, db.quotations[0].total_payable_paise], ["ask", 7_500_000]);
  });

  it("takes the ₹199 of a paid enquiry off the first half, once, and keeps both halves exact", async () => {
    db.payment_orders = [{ id: "e1", purpose: "project_enquiry", status: "paid", base_paise: 19_900, customer_email: HER, engagement_id: null }];
    await upToAgreement();
    await act("quotation", { do: "accept", name: "Asha", totalPaise: 2_500_000 });
    await act("agreement", { do: "sign", name: "Asha", role: "Owner" });
    const v = (await view().getProjectView(ref))!;
    assert.deepEqual([v.payments.first!.paise, v.payments.creditPaise, v.payments.second!.paise], [1_230_100, 19_900, 1_250_000]);
    const [request] = db.engagement_payment_requests as any[];
    assert.deepEqual([request.subtotal_paise, request.discount_paise, request.total_payable_paise, request.stage_number], [1_250_000, 19_900, 1_230_100, 4]);
    assert.equal(await pay("initial-invoice"), 1_230_100);
    const { enquiryCredit } = require("../../src/lib/payments/stage-requests") as typeof import("../../src/lib/payments/stage-requests");
    assert.equal(await enquiryCredit({ id: "another", engagement_ref: "R", contact_email: HER }), 0, "never for a second project");
  });

  it("records a bank transfer once, with the exact sum, and sends the invoice and the receipt from our storage", async () => {
    db.payment_orders = [{ id: "e1", purpose: "project_enquiry", status: "paid", base_paise: 19_900, customer_email: HER, engagement_id: null }];
    await upToAgreement();
    const { reconcileEngagementStagePayment } = lib<typeof import("../../src/lib/projects/paid")>("paid");
    const record = (more = {}) => reconcileEngagementStagePayment({ engagementRef: ref, stageKey: "initial-invoice", transactionRef: "UTR123456", actorName: "boss@example.com", ...more });
    assert.equal((await record()).success, false, "never before the signature");
    await act("quotation", { do: "accept", name: "Asha", totalPaise: 2_500_000 });
    await act("agreement", { do: "sign", name: "Asha", role: "Owner" });
    assert.equal((await record({ receivedPaise: 1_250_000 })).success, false, "the enquiry is taken off, so this is too much");
    const before = mine().length, [a, b] = [await record(), await record()];
    assert.ok(a.success && a.recorded && b.success && !b.recorded, JSON.stringify([a, b]) + failures.join("\n"));
    assert.deepEqual([stage("initial-invoice").status, stage("onboarding").status, stage("final-payment").status], ["verified", "available", "locked"]);
    assert.equal(mine().length - before, 1);
    const mail = mine().at(-1)!;
    assert.match(mail.react.props.text, /₹12,301/);
    assert.deepEqual(mail.attachments!.map((f) => f.filename.slice(0, 7)), ["LIT-INV", "LIT-REC"]);
    const { createHash } = await import("node:crypto");
    for (const [i, r] of mail.attachmentRefs!.entries()) {
      const bytes = stored[`${r.storageBucket}/${r.storagePath}`];
      assert.equal(createHash("sha256").update(bytes).digest("hex"), r.expectedSha256);
      assert.ok(bytes.equals(mail.attachments![i].content));
    }
    assert.deepEqual(db.financial_documents.map((d) => d.doc_type), ["invoice", "receipt"]);
    const [request] = db.engagement_payment_requests as any[];
    assert.deepEqual([request.status, !!request.invoice_id, !!request.receipt_id], ["approved", true, true], "nobody can pay online a second time");
    assert.deepEqual(failures, []);
  });

  it("sends the news into the chat that opened the project, with the plain address", async () => {
    await open({ source: "whatsapp", chat: { channel: "whatsapp", chatId: "919876543210" }, wish: { what: "short", points: ["Menu"], services: ["business-website"], timeline: "soon" } });
    const v = (await view().getProjectView(ref))!;
    assert.deepEqual([v.wish.points, v.wish.timeline, v.wish.what], [["Menu"], "soon", "short"]);
    await act("requirements", { do: "send", ...WISH });
    assert.deepEqual([db.service_orders[0].channel, db.service_orders[0].chat_id], ["whatsapp", "919876543210"]);
    delete db.service_orders;
    await quotationWithoutOrder();
    await act("quotation", { do: "accept", name: "Asha", totalPaise: 2_500_000 });
    assert.equal(chats.at(-1)!.url, `https://site.test/client/projects/${ref}/agreement`);
    assert.ok(chats.every((c) => !/enter\?t=/.test(c.url ?? "")));
  });
  async function quotationWithoutOrder() {
    const { publishQuotation } = require("../../src/lib/quotations/db") as typeof import("../../src/lib/quotations/db");
    await publishQuotation(String(db.quotations[0].id), "boss");
  }

  it("sends requirements back, and opens a step again", async () => {
    await open();
    await act("requirements", { do: "send", ...WISH });
    await order({ do: "askChange", text: "How many pages do you need?" });
    const v = (await view().getProjectView(ref))!;
    assert.deepEqual([v.today.state, v.today.note], ["change", "How many pages do you need?"]);
    assert.deepEqual([db.quotations[0].status, db.service_orders[0].status], ["archived", "stopped"], "the old quotation never goes out");
    await act("requirements", { do: "send", ...WISH });
    assert.equal(db.quotations.length, 2);
    assert.equal((await boss().founderAct(ref, { do: "finish" }, "b")).ok, false);
  });

  it("notes a correction and a ticket once, and the founder's answer comes back", async () => {
    await open();
    const c = { wrong: "Asha Bakry", right: "Asha Bakery", name: "Asha", email: HER };
    for (let i = 0; i < 2; i++) assert.equal((await client().sendCorrection(ref, c)).ok, true, failures.join());
    for (let i = 0; i < 2; i++) assert.equal((await client().openTicket(ref, { subject: "The form", text: "It does not send." })).ok, true, failures.join());
    assert.deepEqual([db.client_identity_change_requests.length, db.support_tickets.length], [1, 1]);
    const id = String(db.client_identity_change_requests[0].id);
    for (let i = 0; i < 2; i++) assert.equal((await boss().answerCorrection(id, "done", "Changed.", "b")).ok, true);
    const v = (await view().getProjectView(ref))!;
    assert.deepEqual([v.corrections[0].state, v.corrections[0].answer, v.tickets[0].subject], ["done", "Changed.", "The form"]);
  });
});

describe("the button in a project email", () => {
  const { enterToken, readEnterToken } = lib<typeof import("../../src/lib/projects/enter")>("enter");
  const post = async (t: unknown) => {
    const { POST } = require("../../src/app/api/projects/enter/route") as typeof import("../../src/app/api/projects/enter/route");
    const res = await POST(new Request("https://site.test/api/projects/enter", { method: "POST", body: JSON.stringify({ t }), headers: { "content-type": "application/json" } }));
    return { status: res.status, body: (await res.json()) as Record<string, string> };
  };
  beforeEach(async () => {
    for (const table of Object.keys(db)) delete db[table];
    db.engagement_stages = []; me = null; staff = null; mails.length = 0;
    await open();
  });
  const project = () => ({ id: String(db.client_engagements[0].id), contact_email: String(db.client_engagements[0].contact_email) });

  it("signs the client in for his step with one press", async () => {
    const t = enterToken(project(), "sow"), r = await post(t);
    assert.deepEqual([r.status, r.body.token_hash, r.body.next], [200, `token-for-${HER}`, `/client/projects/${ref}/agreement`]);
    assert.doesNotMatch(Buffer.from(t.split(".")[0], "base64url").toString(), /asha|example/i, "nothing personal in the address");
  });
  it("refuses a wrong signature, an old link and a changed contact address", async () => {
    const t = enterToken(project(), "sow");
    assert.equal((await post(`${t.slice(0, -3)}abc`)).status, 410);
    const [, sign] = t.split("."), forged = Buffer.from(JSON.stringify([project().id, "x", 3, Date.now() + 1e9])).toString("base64url");
    assert.equal((await post(`${forged}.${sign}`)).status, 410);
    assert.equal((await post(null)).status, 410);
    const eight = enterToken(project(), "sow", Date.now() - 8 * 86_400_000);
    assert.equal((await post(eight)).status, 410);
    assert.deepEqual(readEnterToken(eight), { ok: false, reason: "old" });
    db.client_engagements[0].contact_email = "new@example.com";
    const changed = await post(t);
    assert.equal(changed.status, 410);
    assert.match(changed.body.next, /^\/login\?next=/);
  });
  it("works with its own key only: without it the email leads to the normal sign-in, and no token is taken", async () => {
    const t = enterToken(project(), "sow"), key = process.env.PROJECT_LINK_SECRET;
    const { enterUrl } = lib<typeof import("../../src/lib/projects/enter")>("enter");
    try {
      delete process.env.PROJECT_LINK_SECRET;
      process.env.SUPABASE_SERVICE_ROLE_KEY ??= "x".repeat(40);
      assert.throws(() => enterToken(project(), "sow"), /PROJECT_LINK_SECRET is missing/);
      assert.equal(enterUrl(project(), "sow"), `https://site.test/client/projects/${project().id}/agreement`);
      assert.equal((await post(t)).status, 503);
    } finally {
      process.env.PROJECT_LINK_SECRET = key;
    }
  });
  it("never signs in somebody of our company", async () => {
    const t = enterToken(project(), "sow");
    db.profiles = [{ email: HER, role: "super_admin" }];
    assert.equal((await post(t)).status, 403);
    db.profiles = [];
    db.staff_employees = [{ id: "1", email_normalized: HER }];
    assert.equal((await post(t)).status, 403);
  });
  it("signs nobody in when the page is only opened", async () => {
    const route = require("../../src/app/api/projects/enter/route") as Record<string, unknown>;
    assert.equal(route.GET, undefined);
    const { readFileSync } = await import("node:fs");
    assert.doesNotMatch(readFileSync("src/app/client/enter/page.tsx", "utf8"), /generateLink|verifyOtp|cookies\(/);
  });
});

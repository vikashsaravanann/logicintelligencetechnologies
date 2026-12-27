/** An accepted quotation opens its project once, and the money follows the quotation through both halves. */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

const stub = (path: string, exports: Record<string, unknown>) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
stub("server-only", {});

const db: Tables = {};
const failing = new Set<string>();
const mails: { to: string; subject: string; eventType?: string; templateKey?: string; idempotencyKey?: string }[] = [];
const alerts: string[] = [];
const news: { what: string; engagement: unknown }[] = [];
const ORDERED = ["checklist", "discovery", "proposal", "acceptance", "sow", "initial-invoice", "onboarding", "technical-spec", "development", "delivery-acceptance", "final-payment", "handover", "support"];

/** The live database: ids are unique, a trigger makes the 13 steps, a step is there only once, accepting is one function. */
function admin() {
  const fake = fakeAdmin(db, {
    failing,
    unique: { client_engagements: "id" },
    rpc: {
      accept_quotation_v6: ({ p_secure_token }) => {
        const q = db.quotations.find((row) => row.secure_token === p_secure_token)!;
        const already = q.status === "accepted";
        Object.assign(q, { status: "accepted", accepted_at: "2026-12-27T10:00:00Z" });
        return { success: true, already_accepted: already, quotation_id: q.id, quotation_ref: q.quotation_ref };
      },
    },
  });
  return {
    ...fake,
    from(table: string) {
      const q = fake.from(table);
      if (table === "client_engagements") {
        const insert = q.insert.bind(q);
        q.insert = (row: Record<string, unknown>) => {
          const done = insert(row);
          const then = done.then.bind(done);
          done.then = (ok: (v: any) => unknown, bad: (e: unknown) => unknown) =>
            then((res: any) => {
              const made = Array.isArray(res.data) ? res.data[0] : res.data;
              if (made) for (const key of ORDERED) (db.engagement_stages ??= []).push({ id: `${made.id}-${key}`, engagement_id: made.id, stage_key: key, ordinal: ORDERED.indexOf(key) + 1, status: key === "checklist" ? "available" : "locked", snapshot: {} });
              return ok(res);
            }, bad);
          return done;
        };
      }
      if (table === "engagement_stages") {
        const insert = q.insert.bind(q);
        q.upsert = (rows: any) => {
          const rest = (Array.isArray(rows) ? rows : [rows]).filter((r) => {
            const found = (db.engagement_stages ?? []).find((s) => s.engagement_id === r.engagement_id && s.stage_key === r.stage_key);
            if (found) Object.assign(found, r);
            return !found;
          });
          return insert(rest);
        };
      }
      return q;
    },
  };
}

stub("../../src/lib/supabase/admin", { supabaseAdmin: admin(), isAdminClientConfigured: () => true });
stub("../../src/lib/email/send-email", { sendEmail: async (m: (typeof mails)[number]) => { mails.push(m); return { success: true, message: "ok" }; } });
stub("../../src/lib/staff/notifications", { notifyAssignedStaffForEngagement: async () => undefined });
stub("../../src/lib/ops/failure", { recordFailure: async (area: string) => { alerts.push(area); } });
stub("../../src/lib/omnichannel/founder", { notifyFounder: async () => undefined });
stub("../../src/lib/orders/service", { projectNews: async (at: { quotationId?: string }, what: string) => { news.push({ what, engagement: db.quotations?.find((q) => q.id === at.quotationId)?.engagement_id ?? null }); } });
stub("next/headers", { headers: async () => new Headers(), cookies: async () => ({ get: () => undefined, getAll: () => [] }) });
stub("next/cache", { revalidatePath: () => undefined });

const QID = "11111111-1111-4111-8111-111111111111";
const rows = (table: string) => db[table] ?? [];
const open = () => (require("../../src/lib/engagements/from-quotation") as typeof import("../../src/lib/engagements/from-quotation")).openProjectForQuotation(QID);
const engagements = () => require("../../src/lib/engagements/db") as typeof import("../../src/lib/engagements/db");
const stage = (key: string) => rows("engagement_stages").find((s) => s.stage_key === key)!;
const clientMails = () => mails.filter((m) => m.to === "asha@example.com");

function quotation(more: Record<string, unknown> = {}) {
  db.quotations = [{ id: QID, quotation_ref: "LIT-QT-1", secure_token: "tok", status: "accepted", accepted_at: "2026-12-27T10:00:00Z", engagement_id: null, company_name: "Asha Stores", contact_name: "Asha", contact_email: "Asha@Example.com", contact_phone: "9876543210", project_title: "New website", project_brief: "A website for the shop.", currency: "INR", subtotal_paise: 1_100_001, discount_paise: 100_000, tax_paise: 0, total_payable_paise: 1_000_001, milestone1_paise: 500_000, milestone2_paise: 500_001, ...more }];
  db.quotation_line_items = [
    { id: "l1", quotation_id: QID, title: "Business website", public_scope: "Five pages.", deliverables: ["Design", "Contact form"], is_selected: true, sort_order: 1 },
    { id: "l2", quotation_id: QID, title: "Online shop", public_scope: "Not chosen.", deliverables: [], is_selected: false, sort_order: 2 },
  ];
}

describe("an accepted quotation", () => {
  beforeEach(() => {
    failing.clear();
    mails.length = alerts.length = news.length = 0;
    for (const table of Object.keys(db)) delete db[table];
    quotation();
  });

  it("opens the project at the agreement, priced from the quotation", async () => {
    const made = await open();
    assert.ok(made.ok, JSON.stringify(made));
    assert.equal(rows("client_engagements").length, 1);
    const e = rows("client_engagements")[0] as any;
    assert.deepEqual([e.contact_email, e.current_stage, e.company_name, rows("quotations")[0].engagement_id], ["asha@example.com", "sow", "Asha Stores", e.id]);
    assert.deepEqual(ORDERED.slice(0, 6).map((k) => stage(k).status), ["not_applicable", "not_applicable", "completed", "completed", "available", "locked"]);
    assert.equal(e.metadata.proposal_released, true);
    assert.deepEqual(e.metadata.proposal_data.deliverables.map((d: any) => d.title), ["Business website"]);
    assert.equal(rows("clients").length, 1);
    assert.equal(e.client_id, rows("clients")[0].id);
    const { getFinancialsForEngagement } = require("../../src/lib/engagements/financials") as typeof import("../../src/lib/engagements/financials");
    const price = getFinancialsForEngagement(e, rows("engagement_stages") as any);
    assert.deepEqual([price.totalAmount, price.depositAmount, price.settlementAmount], [10_000.01, 5_000, 5_000.01]);
    assert.equal(rows("engagement_document_links").some((d) => d.stage_key === "checklist"), false);
  });

  it("welcomes once, however often it runs, and never makes a second project", async () => {
    await Promise.all([open(), open()]);
    await open();
    assert.equal(rows("client_engagements").length, 1);
    assert.equal(rows("engagement_stages").length, 13);
    assert.equal(rows("clients").length, 1);
    assert.equal(clientMails().length, 1);
    assert.equal(clientMails()[0].idempotencyKey, `project-open:${QID}`);
    assert.equal(rows("client_notifications").length, 1);
    assert.match(String(rows("client_notifications")[0].action_url), /\/sow$/);
  });

  it("alerts the founder and leaves the acceptance when the project cannot be made", async () => {
    failing.add("client_engagements:insert");
    const made = await open();
    assert.equal(made.ok, false);
    assert.equal(rows("quotations")[0].status, "accepted");
    assert.equal(alerts.length, 1);
    failing.clear();
    assert.equal((await open()).ok, true);
  });

  it("never opens a project for a quotation that is not accepted", async () => {
    quotation({ status: "published" });
    assert.equal((await open()).ok, false);
    assert.equal(rows("client_engagements").length, 0);
  });

  it("moves a project made by hand past the checklist, and leaves a signed one alone", async () => {
    const hand = await engagements().createEngagement({ id: "22222222-2222-4222-8222-222222222222", companyName: "Asha Stores", contactName: "Asha", contactEmail: "asha@example.com", sendEmailImmediately: false });
    rows("quotations")[0].engagement_id = hand.engagement!.id;
    const made = await open();
    assert.ok(made.ok && made.welcomed);
    assert.equal(stage("checklist").status, "not_applicable");
    assert.equal(stage("sow").status, "available");
    stage("sow").status = "under_review";
    rows("client_engagements")[0].metadata = { contract_subtotal: 1 };
    const again = await open();
    assert.ok(again.ok && again.leftAlone && !again.welcomed);
    assert.deepEqual(rows("client_engagements")[0].metadata, { contract_subtotal: 1 });
  });

  it("counts the steps in the project list as the workspace does, and shows the Admin button only while needed", async () => {
    const { projectMissing } = require("../../src/lib/engagements/from-quotation") as typeof import("../../src/lib/engagements/from-quotation");
    assert.equal(await projectMissing({ id: QID, status: "accepted", engagement_id: null }), true);
    await open();
    const e = rows("client_engagements")[0] as any;
    assert.equal(await projectMissing({ id: QID, status: "accepted", engagement_id: e.id }), false);
    // What the database function alone writes for a linked quotation: the checklist stays open there.
    stage("checklist").status = "available";
    stage("discovery").status = "locked";
    const { listClientProjects } = require("../../src/lib/client-portal/documents") as typeof import("../../src/lib/client-portal/documents");
    assert.equal((await listClientProjects({ id: "u" } as never, [e]))[0].stepsDone, 2);
  });

  it("sends the chat its link after the project is linked, once", async () => {
    quotation({ status: "published" });
    const { acceptQuotationClientAction } = require("../../src/lib/quotations/actions") as typeof import("../../src/lib/quotations/actions");
    const accept = () => acceptQuotationClientAction("tok", { clientName: "Asha", clientEmail: "someone@else.com", consentCheckboxes: { exact_version: true, scope_and_pricing: true, two_milestones: true, authority_declaration: true }, totalPaise: 1 });
    assert.equal((await accept()).success, true);
    assert.equal((await accept()).success, true);
    assert.equal(news.length, 1);
    assert.equal(news[0].engagement, rows("client_engagements")[0].id);
    assert.equal(rows("client_engagements")[0].contact_email, "asha@example.com");
  });

  it("asks for each half of the quotation in turn, up to the handover", async () => {
    const made = await open();
    assert.ok(made.ok);
    const ref = made.engagementRef;
    const act = async (stageKey: any, action: string, actorRole = "admin", payload: Record<string, unknown> = {}) => {
      const done = await engagements().submitStageAction({ engagementRef: ref, stageKey, action, payload, actorRole });
      assert.equal(done.success, true, `${stageKey} ${action}: ${done.error}`);
    };
    const { ensureStagePaymentRequest } = require("../../src/lib/payments/stage-requests") as typeof import("../../src/lib/payments/stage-requests");
    const pay = async (key: "initial-invoice" | "final-payment") => {
      const request = await ensureStagePaymentRequest(rows("client_engagements")[0] as any, key);
      const { formatPaise } = require("../../src/config/catalog") as typeof import("../../src/config/catalog");
      const paid = await engagements().reconcileEngagementStagePayment({ engagementRef: ref, stageKey: key, verifiedAmount: formatPaise(Number(request!.total_payable_paise), { decimals: true }), issuedDocuments: { invoiceNumber: "I", receiptNumber: "R" }, actorName: "online" });
      assert.equal(paid.success, true, paid.error);
      return Number(request!.total_payable_paise);
    };
    await act("sow", "sign_sow", "client", { signerName: "Asha" });
    assert.equal(stage("initial-invoice").status, "locked");
    await act("sow", "admin_approve_stage");
    assert.equal(stage("initial-invoice").status, "available");
    assert.equal(await pay("initial-invoice"), 500_000);
    assert.equal(stage("onboarding").status, "available");
    for (const key of ["onboarding", "technical-spec", "development", "delivery-acceptance"]) await act(key, "admin_approve_stage");
    assert.equal(stage("final-payment").status, "available");
    assert.equal(await pay("final-payment"), 500_001);
    assert.equal(stage("handover").status, "available");
  });

  it("opens the first payment right after the signature up to the founder's limit, and only for the price of the quotation", async () => {
    const { confirmSignedAgreement } = require("../../src/lib/engagements/from-quotation") as typeof import("../../src/lib/engagements/from-quotation");
    const sign = async () => {
      const made = await open();
      assert.ok(made.ok);
      const ref = made.engagementRef;
      assert.equal(await confirmSignedAgreement(ref), false, "not before the signature");
      const signed = await engagements().submitStageAction({ engagementRef: ref, stageKey: "sow", action: "sign_sow", payload: { signerName: "Asha" }, actorRole: "client" });
      assert.equal(signed.success, true, signed.error);
      return ref;
    };
    const ref = await sign();
    assert.equal(await confirmSignedAgreement(ref), true);
    assert.equal(stage("sow").status, "approved");
    assert.equal(stage("initial-invoice").status, "available");
    assert.equal(await confirmSignedAgreement(ref), false, "only once");

    for (const table of ["client_engagements", "engagement_stages", "clients", "client_notifications"]) db[table] = [];
    quotation({ subtotal_paise: 7_500_000, discount_paise: 0, tax_paise: 0, total_payable_paise: 7_500_000 });
    const large = await sign();
    assert.equal(await confirmSignedAgreement(large), false, "above the limit the founder confirms it himself");
    assert.equal(stage("sow").status, "under_review");
    assert.equal(stage("initial-invoice").status, "locked");

    for (const table of ["client_engagements", "engagement_stages", "clients", "client_notifications"]) db[table] = [];
    quotation({});
    const changed = await sign();
    const row = rows("client_engagements")[0] as any;
    row.metadata = { ...row.metadata, contract_subtotal: 12_000 };
    assert.equal(await confirmSignedAgreement(changed), false, "another price than the quotation needs the founder");
    assert.equal(alerts.length, 0);
  });
});

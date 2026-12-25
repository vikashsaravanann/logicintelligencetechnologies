/** The modules decide what staff may save, their work reaches the founder, and his answer reaches them. */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";
import { founderAlertText, type FounderAlert } from "../../src/lib/notify/founder-alerts";
import { STAFF_ROLE_PRESETS } from "../../src/config/staff-role-presets";

const db: Tables = {};
const alerts: FounderAlert[] = [];
let session = { userId: "dev", email: "dev@example.com", role: "developer" };
const stub = (path: string, exports: object) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
stub("../../src/lib/supabase/admin", { supabaseAdmin: fakeAdmin(db), isAdminClientConfigured: () => true });
stub("../../src/lib/auth/session", { getStaffSession: async () => session, requireCapabilityAction: async () => ({ userId: "founder", email: "f@example.com", role: "super_admin" }) });
stub("../../src/lib/admin/audit", { recordAdminAction: async () => ({ ok: true }) });
stub("../../src/lib/omnichannel/founder", { notifyFounder: async (alert: FounderAlert) => void alerts.push(alert) });
stub("next/cache", { revalidatePath: () => undefined });
const technical: Record<string, unknown>[] = [];
stub("../../src/lib/quotations/technical-drafts", { createQuotationTechnicalDraft: async (input: { moduleGranted?: boolean; actorUserId: string }) => {
  if (!input.moduleGranted) return { ok: false, status: 403, message: "no module" };
  const draft = { id: "11111111-1111-4111-8111-111111111111", draft_number: "LIT-TECH-DRAFT-1", status: "technical_draft", scope_summary: "A web shop", engagement_id: "e1", prepared_by: input.actorUserId, created_at: "2026-12-25" };
  technical.push(draft); (db.quotation_technical_drafts ??= []).push(draft);
  return { ok: true, draft };
} });
const grant = (capability_id: string, more: object = {}) => ({ workspace_id: "w1", capability_id, revoked_at: null, expires_at: null, ...more });
const save = async () => {
  const { POST } = await import("../../src/app/api/staff/quotations/route");
  const { NextRequest } = await import("next/server");
  return POST(new NextRequest("https://lit.test/api/staff/quotations", { method: "POST", body: JSON.stringify({ engagementId: "e1", scope_summary: "A web shop" }) }));
};

describe("work prepared by staff", () => {
  beforeEach(() => {
    session = { userId: "dev", email: "dev@example.com", role: "developer" };
    alerts.length = 0;
    for (const table of Object.keys(db)) delete db[table];
    Object.assign(db, { staff_workspaces: [{ id: "w1", owner_user_id: "dev", status: "active" }], staff_workspace_permissions: [grant("quotation.technical_draft.create")], staff_employees: [{ auth_user_id: "dev", full_name: "Dev Kumar" }], client_engagements: [{ id: "e1", engagement_ref: "LIT-ENG-1", project_title: "Web shop" }], staff_notifications: [] });
  });

  it("is saved when the module was granted, whatever the base role is, and reaches the founder", async () => {
    assert.equal((await save()).status, 201);
    assert.equal(db.quotation_technical_drafts[0].status, "submitted_for_commercial_review");
    const text = founderAlertText(alerts[0]);
    for (const part of ["Dev Kumar", "LIT-TECH-DRAFT-1", "Web shop", "A web shop", "Admin → Quotations"]) assert.ok(text.includes(part), text);
  });

  it("is refused without the module, with a withdrawn or expired one, and in a suspended workspace", async () => {
    session = { ...session, role: "operations" };
    for (const permissions of [[], [grant("quotation.technical_draft.create", { revoked_at: "2026-12-01" })], [grant("quotation.technical_draft.create", { expires_at: "2020-01-01" })]]) {
      db.staff_workspace_permissions = permissions;
      assert.equal((await save()).status, 403);
    }
    db.staff_workspace_permissions = [grant("quotation.technical_draft.create")];
    db.staff_workspaces[0].status = "suspended";
    assert.equal((await save()).status, 403);
    assert.equal(alerts.length, 0);
  });

  it("the founder's answer is saved and told to the person; a change request needs a reason", async () => {
    await save();
    const { decideStaffWork } = await import("../../src/app/admin/components/staff-work-actions");
    const id = String(db.quotation_technical_drafts[0].id);
    assert.equal((await decideStaffWork({ kind: "draft", id, decision: "changes_requested", note: "" })).ok, false);
    assert.equal((await decideStaffWork({ kind: "draft", id, decision: "changes_requested", note: "Please add the payment page." })).ok, true);
    assert.deepEqual([db.quotation_technical_drafts[0].status, db.quotation_technical_drafts[0].review_notes], ["changes_requested", "Please add the payment page."]);
    assert.equal(db.staff_notifications.at(-1)!.recipient_user_id, "dev");
    assert.match(String(db.staff_notifications.at(-1)!.title), /Changes needed/);
  });

  it("no job preset gives Super Admin, and every preset module has a page in the menu", async () => {
    const { buildStaffNavigation } = await import("../../src/config/staff-nav");
    for (const [job, preset] of Object.entries(STAFF_ROLE_PRESETS)) {
      assert.notEqual(preset.systemRole as string, "super_admin", job);
      const menu = buildStaffNavigation([...preset.modules]).map((entry) => entry.capability);
      for (const granted of preset.modules.filter((m) => m !== "documents.upload" && m !== "support.reply")) assert.ok(menu.includes(granted), `${job}: ${granted}`);
    }
  });
});

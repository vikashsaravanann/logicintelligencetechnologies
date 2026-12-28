/* eslint-disable @typescript-eslint/no-require-imports */
// Stub server-only for standalone Node.js test runner
require.cache[require.resolve("server-only")] = {
  id: require.resolve("server-only"),
  filename: require.resolve("server-only"),
  loaded: true,
  exports: {},
} as unknown as NodeJS.Module;

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "crypto";

const {
  redactJourneyForStaff,
  redactChangeRequestsForStaff,
  RESTRICTED_STAGE_PLACEHOLDER,
} = require("../../src/lib/engagements/redaction");

const {
  WALLET_MAX_FILE_SIZE_BYTES,
  WALLET_ALLOWED_MIME_TYPES,
  validateWalletUpload,
} = require("../../src/lib/workspaces/wallet-service");

const { STEPS } = require("../../src/lib/projects/steps") as typeof import("../../src/lib/projects/steps");
const { projectForStaffPage, stepsForStaffPage } = require("../../src/app/admin/workspaces/[id]/projects/[projectId]/steps") as typeof import("../../src/app/admin/workspaces/[id]/projects/[projectId]/steps");

const { hashInvitationToken } = require("../../src/lib/collaboration/project-collaboration-service");

const readCode = (relPath: string) => fs.readFileSync(relPath, "utf8");

test("Staff Document Wallet: enforces strict 50 MB boundary", () => {
  assert.strictEqual(
    WALLET_MAX_FILE_SIZE_BYTES,
    52428800,
    "Wallet max file size must be exactly 50 MB (52,428,800 bytes)"
  );

  // Exact 50 MB boundary is allowed
  assert.doesNotThrow(() => {
    validateWalletUpload(52428800, "application/pdf");
  });

  // 1 byte over 50 MB must be rejected
  assert.throws(
    () => {
      validateWalletUpload(52428801, "application/pdf");
    },
    /50 MB/,
    "Files over 50 MB must be rejected"
  );

  // Negative or zero byte files
  assert.throws(
    () => {
      validateWalletUpload(0, "application/pdf");
    },
    /empty/,
    "Empty files must be rejected"
  );
});

test("Staff Document Wallet: enforces MIME allowlist and rejects executable formats", () => {
  // Allowed types
  assert.ok(WALLET_ALLOWED_MIME_TYPES.includes("application/pdf"));
  assert.ok(WALLET_ALLOWED_MIME_TYPES.includes("image/jpeg"));
  assert.ok(WALLET_ALLOWED_MIME_TYPES.includes("image/png"));
  assert.ok(WALLET_ALLOWED_MIME_TYPES.includes("application/vnd.openxmlformats-officedocument.wordprocessingml.document"));

  // Valid upload passes
  assert.doesNotThrow(() => {
    validateWalletUpload(1024 * 1024, "image/jpeg");
  });

  // Disallowed dangerous MIME types
  const dangerousMimes = [
    "application/x-msdownload",
    "application/x-sh",
    "text/html",
    "application/javascript",
    "application/x-php",
    "text/xml",
  ];

  for (const mime of dangerousMimes) {
    assert.throws(
      () => {
        validateWalletUpload(1024, mime);
      },
      /unsupported MIME type/i,
      `MIME type ${mime} must be rejected`
    );
  }
});

test("Staff Document Wallet: enforces owner path prefix and tenant isolation", () => {
  const serviceCode = readCode("src/lib/workspaces/wallet-service.ts");

  // Path prefix isolation
  assert.ok(
    serviceCode.includes("!storagePath.startsWith(`${ownerUserId}/`)"),
    "Storage object paths must be strictly partitioned by owner user ID"
  );

  // Signed URL expiry
  assert.ok(
    serviceCode.includes("createSignedUrl"),
    "Wallet downloads must issue short-lived signed URLs, never permanent public URLs"
  );
  assert.ok(
    serviceCode.includes("900"),
    "Signed URL TTL must be 15 minutes (900 seconds)"
  );

  // Route authorization check
  const routeCode = readCode("src/app/api/admin/workspaces/[id]/wallet/route.ts");
  assert.ok(
    routeCode.includes('ws.ownerUserId !== caller.userId && caller.role !== "super_admin"'),
    "Wallet endpoint must enforce that caller is either workspace owner or super_admin"
  );
});

test("Nine steps: staff never see the two payment steps, and every other step keeps its state", () => {
  const steps = STEPS.map((s) => ({ key: s.key, ordinal: s.number, title: s.title, description: `About ${s.title}`, status: s.number < 6 ? "approved" : s.number === 6 ? "in_progress" : "locked", subtotal: 250000, invoices: ["LIT-INV-1"], estimated_cost_inr: 250000 }));
  assert.equal(steps.length, 9);
  const forStaff = redactJourneyForStaff(steps, false);
  const money = forStaff.filter((s: any) => s.isRestricted).map((s) => s.key);
  assert.deepEqual(money, ["initial-invoice", "final-payment"], "step 4 and step 8, and only these");
  for (const s of forStaff as any[]) {
    if (money.includes(s.key)) {
      assert.strictEqual(s.status, "locked");
      assert.strictEqual(s.description, RESTRICTED_STAGE_PLACEHOLDER);
      assert.doesNotMatch(JSON.stringify(s), /250000|LIT-INV/, "nothing about money is left");
    } else {
      const own = steps.find((x) => x.key === s.key)!;
      assert.deepEqual([s.status, s.description], [own.status, own.description]);
      assert.deepEqual([s.subtotal, s.invoices], [undefined, undefined]);
    }
  }
  assert.deepEqual(redactJourneyForStaff(steps, true), steps, "the Super Admin sees everything");
});

test("Nine steps: the page of a staff member gets only the name and the state of a step", () => {
  // The rows of the database also hold the agreement with its prices, the answers of the client and the payment records.
  const rows = STEPS.map((s) => ({ id: `r${s.number}`, stage_key: s.key, ordinal: s.number, status: "approved", snapshot: { signedAgreement: { total: "₹2,50,000" }, subtotal: 250000, paid: { reference: "UTR-1" } } }));
  for (const superAdmin of [false, true]) {
    const sent = stepsForStaffPage(rows, superAdmin);
    assert.equal(sent.length, 9);
    for (const s of sent) assert.deepEqual(Object.keys(s).sort(), ["key", "status"]);
    assert.doesNotMatch(JSON.stringify(sent), /2,50,000|250000|UTR/);
  }
  assert.deepEqual(stepsForStaffPage(rows, false).filter((s) => s.status === "locked").map((s) => s.key), ["initial-invoice", "final-payment"]);
  const page = readCode("src/app/admin/workspaces/[id]/projects/[projectId]/page.tsx");
  assert.doesNotMatch(JSON.stringify(projectForStaffPage({ id: "p", engagement_ref: "ENG-1", company_name: "Asha Stores", project_title: "Shop", contact_name: "Asha", contact_email: "asha@example.com", status: "active", metadata: { contract_value: "₹2,50,000" } } as any)), /2,50,000|metadata/);
  assert.match(page, /engagement=\{projectForStaffPage\(/);
  assert.match(page, /stages=\{stepsForStaffPage\(/, "never the whole rows");
});

test("Redaction: hides the commercial cost in RFC change requests", () => {
  const mockRfcs = [
    {
      id: "rfc-123",
      title: "Add Vector Search Engine",
      description: "Upgrade PostgreSQL pgvector",
      estimated_cost_inr: 75000,
      pricing_notes: "Requires dedicated GPU node",
    },
  ];

  // Staff view
  const staffRfcs = redactChangeRequestsForStaff(mockRfcs, false);
  assert.strictEqual(staffRfcs[0].estimated_cost_inr, null, "Staff view must set estimated_cost_inr to null");
  assert.strictEqual(staffRfcs[0].is_cost_redacted, true, "Staff view must flag is_cost_redacted");
  assert.strictEqual(staffRfcs[0].title, "Add Vector Search Engine");

  // Admin view
  const adminRfcs = redactChangeRequestsForStaff(mockRfcs, true);
  assert.strictEqual(adminRfcs[0].estimated_cost_inr, 75000, "Super admin sees full estimated cost");
  assert.strictEqual(adminRfcs[0].pricing_notes, "Requires dedicated GPU node", "Super admin sees pricing notes");
});

test("Project Collaboration: cryptographic token hashing produces deterministic SHA-256", () => {
  const token = "b9f7a62d4e1c8a03f47e2b8c91a0f3e7b9f7a62d4e1c8a03f47e2b8c91a0f3e7";
  const expectedHash = crypto.createHash("sha256").update(token).digest("hex");
  const actualHash = hashInvitationToken(token);

  assert.strictEqual(actualHash, expectedHash);
  assert.strictEqual(actualHash.length, 64, "SHA-256 hex hash must be exactly 64 characters");
});

test("Project Collaboration: invitation acceptance checks account match and single-use state", () => {
  const serviceCode = readCode("src/lib/collaboration/project-collaboration-service.ts");

  assert.ok(
    serviceCode.includes("ALREADY_ACCEPTED"),
    "Service must detect and reject reused invitation tokens"
  );
  assert.ok(
    serviceCode.includes("EXPIRED"),
    "Service must check expiration date of invitations"
  );
  assert.ok(
    serviceCode.includes("REVOKED"),
    "Service must verify invitation has not been revoked"
  );
  assert.ok(
    serviceCode.includes("ACCOUNT_MISMATCH"),
    "Service must enforce caller email equals invitation recipient email"
  );
  assert.ok(
    serviceCode.includes("staff_client_assignments"),
    "Accepted invitations must record active assignment in staff_client_assignments"
  );
});

test("Client-to-Staff Routing: deterministic triage fallback enqueues unassigned requests", () => {
  const routerCode = readCode("src/lib/routing/client-request-router.ts");

  assert.ok(
    routerCode.includes("project_triage_queue"),
    "Router must enqueue to project_triage_queue when no active lead exists"
  );
  assert.ok(
    routerCode.includes("pending_assignment"),
    "Triage queue items must default to pending_assignment"
  );
  assert.ok(
    routerCode.includes("ClientRequestRoutedEmail"),
    "Assigned requests must dispatch ClientRequestRoutedEmail notification"
  );
  assert.ok(
    routerCode.includes("sendEmail"),
    "Routing notifications must dispatch via sendEmail"
  );
  assert.ok(
    readCode("src/lib/email/outbox.ts").includes("email_outbox"),
    "All routing email notifications must queue to email_outbox"
  );
});

test("Client Portal: delivery team display strictly sanitizes commercial exposure", () => {
  const serviceCode = readCode("src/lib/collaboration/project-collaboration-service.ts");

  // Check getDeliveryTeamForClientProject return properties
  assert.ok(
    serviceCode.includes("getDeliveryTeamForClientProject"),
    "Must export getDeliveryTeamForClientProject helper"
  );

  // The client opens the step "Development"; the team is shown there.
  assert.ok(readCode("src/app/client/projects/[ref]/[step]/page.tsx").includes("<ProjectTeam projectId={view.id} />"), "The project page must show the team");
  const team = readCode("src/app/client/projects/components/ProjectTeam.tsx");
  assert.ok(team.includes("getDeliveryTeamForClientProject(projectId)"));
  const fn = serviceCode.slice(serviceCode.indexOf("export async function getDeliveryTeamForClientProject"));
  assert.ok(fn.includes('.eq("engagement_id", engagementId)') && fn.includes("expires_at") && fn.includes('employment_status === "active"'));
  assert.doesNotMatch(fn.slice(0, 2400), /price|paise|amount|email|phone/i);
});


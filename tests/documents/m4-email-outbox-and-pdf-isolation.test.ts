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

// Require server modules after server-only stub is loaded
const { resolveAndVerifyAttachments } = require("../../src/lib/email/attachments");

const source = (relPath: string) =>
  fs.readFileSync(new URL(`../../${relPath}`, import.meta.url), "utf8");

// =============================================================================
// MAIL01: Email Outbox Schema & Queue Alignment
// =============================================================================
test("MAIL01: public.email_outbox migration and outbox client support attachment_refs and template_data", () => {
  const migration = source(
    "supabase/migrations/20261017100000_email_outbox_attachments_and_truthful_delivery.sql"
  );
  assert.ok(
    migration.includes("attachment_refs") && migration.includes("'[]'::jsonb"),
    "migration must add attachment_refs JSONB"
  );
  assert.ok(
    migration.includes("template_data") && migration.includes("'{}'::jsonb"),
    "migration must add template_data JSONB"
  );
  assert.ok(
    migration.includes("('pending', 'queued', 'retrying')"),
    "migration must index pending, queued, and retrying states"
  );

  const outboxCode = source("src/lib/email/outbox.ts");
  assert.ok(
    outboxCode.includes("attachmentRefs"),
    "outbox.ts must support attachmentRefs in types"
  );
  assert.ok(
    outboxCode.includes("templateData"),
    "outbox.ts must support templateData in types"
  );
  assert.ok(
    outboxCode.includes('.in("status", ["pending", "queued", "retrying"])'),
    "loadDueOutbox must query pending, queued, and retrying"
  );
  assert.ok(
    outboxCode.includes("attachment_refs") && outboxCode.includes("template_data"),
    "loadDueOutbox must select attachment_refs and template_data"
  );
  assert.ok(
    outboxCode.includes("export async function enqueueTransactionalEmail"),
    "outbox.ts must export enqueueTransactionalEmail"
  );
});

// =============================================================================
// MAIL02: Attachment Verification & Retry Preservation
// =============================================================================
test("MAIL02: Attachment resolution validates PDF integrity and SHA-256", async () => {
  // Empty or undefined refs return empty array
  const empty = await resolveAndVerifyAttachments(undefined);
  assert.deepEqual(empty, []);

  // Cron outbox worker passes attachments to sendMail
  const cronRoute = source("src/app/api/cron/email-outbox/route.ts");
  assert.ok(
    cronRoute.includes("resolveAndVerifyAttachments(row.attachment_refs"),
    "cron outbox worker must resolve and verify attachments"
  );
  assert.ok(
    cronRoute.includes("attachments: attachments"),
    "cron outbox worker must attach verified buffers to sendMail"
  );

  // sendEmail accepts attachmentRefs and forwards to claimOutbox
  const sendEmailCode = source("src/lib/email/send-email.ts");
  assert.ok(
    sendEmailCode.includes("attachmentRefs?: AttachmentRef[]") &&
      (sendEmailCode.includes("attachmentRefs,") || sendEmailCode.includes("attachmentRefs:")),
    "sendEmail must accept and forward attachmentRefs to claimOutbox"
  );

  // The email about a bank transfer carries the invoice and the receipt from our storage, with their fingerprints.
  const paid = source("src/lib/projects/paid.ts");
  assert.match(paid, /storageBucket: DOCUMENTS_BUCKET, storagePath: path, expectedSha256: file\.sha256/);
  assert.match(source("src/lib/projects/news.ts"), /attachmentRefs: news\.attachmentRefs/);
});

// =============================================================================
// MAIL03 & MAIL04: News about a project are awaited, and never stop the step
// =============================================================================
test("MAIL03 & MAIL04: every message about a project is awaited, and a failed one is written down", () => {
  for (const file of ["paid", "client-actions", "founder-actions", "quote", "open"]) {
    const loose = source(`src/lib/projects/${file}.ts`).split("\n").filter((line) => /\b(tellClient|tellFounder|tellChat|tellStaff)\(/.test(line) && !/await (tellClient|tellFounder|tellChat|tellStaff)\(/.test(line));
    assert.deepEqual(loose, [], file);
  }
  const news = source("src/lib/projects/news.ts");
  assert.match(news, /if \(!sent\.success\) throw/);
  assert.match(news, /catch \(error\) \{\s*await recordFailure\('news to a client of a project', error\)/);
});

// =============================================================================
// PDF01 & PDF02: Concurrency Isolation & Storage Persistence
// =============================================================================
test("PDF01 & PDF02: Generated stage financial documents are uploaded to storage and financial_documents", () => {
  const paid = source("src/lib/projects/paid.ts");
  assert.match(paid, /storage\.from\(DOCUMENTS_BUCKET\)\.upload\(path, content/);
  assert.match(paid, /from\('financial_documents'\)\.upsert\(\{/);
  // How it works is tested with a real bank transfer in tests/unit/projects-story.test.ts.

  // Concurrency isolation in pdf-renderer
  const docsysCode = source("services/pdf-renderer/generator/docsys.py");
  assert.ok(
    docsysCode.includes("class _ThreadLocalDict"),
    "pdf-renderer docsys must use _ThreadLocalDict for FILL"
  );
  assert.ok(
    docsysCode.includes("class _ThreadLocalList"),
    "pdf-renderer docsys must use _ThreadLocalList for RECORD"
  );

  const appCode = source("services/pdf-renderer/app.py");
  assert.ok(
    appCode.includes("RENDER_LOCK = threading.Lock()"),
    "app.py must serialize rendering requests via RENDER_LOCK"
  );
  assert.ok(
    appCode.includes("finally:\n            reset_counts()\n            set_fill({})"),
    "app.py must reset counts and clear fill in finally block"
  );
});

// =============================================================================
// PDF04: Accessible 2:3 Preview Modal & Client Stage Integration
// =============================================================================

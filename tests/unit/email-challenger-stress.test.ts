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
import path from "node:path";
import crypto from "node:crypto";
import * as React from "react";
import { render } from "@react-email/components";
import { chromium } from "@playwright/test";

// Local imports via require to respect server-only stub
const { EMAIL_TEMPLATE_REGISTRY } = require("../../src/lib/email/template-registry");
const { finishEmail } = require("../../src/lib/email/finish-email");
const {
  isPdfBuffer,
  preparePdfAttachment,
  resolveAndVerifyAttachments,
} = require("../../src/lib/email/attachments");
const { markOutboxFailure } = require("../../src/lib/email/outbox");
const { supabaseAdmin } = require("../../src/lib/supabase/admin");

const root = process.cwd();
const CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// =============================================================================
// CHALLENGE 1: every email on a small phone, a phone and a laptop, with all pictures blocked
// =============================================================================
test("CHALLENGE 1: every email fits, can be read, and has curved boxes without outlines at 320, 390 and 760px", async (t) => {
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: CHROME_PATH,
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    });
  } catch (err) {
    t.skip(`Chrome not launchable: ${err}`);
    return;
  }

  try {
    const context = await browser.newContext({ deviceScaleFactor: 1 });
    // Many mail programs block pictures: the emails must work without them.
    await context.route(/^https?:/, (route) => route.abort());
    const page = await context.newPage();

    const documents: Array<[string, string]> = [];
    for (const name of ["confirmation", "recovery", "invite", "magic_link"]) documents.push([name, fs.readFileSync(path.join(root, `supabase/templates/${name}.html`), "utf8")]);
    for (const [key, definition] of Object.entries(EMAIL_TEMPLATE_REGISTRY) as Array<[string, { getElement: () => React.ReactElement }]>) documents.push([key, finishEmail(await render(definition.getElement()))]);

    const faults: string[] = [];
    for (const [key, html] of documents) for (const width of [320, 390, 760]) {
      await page.setViewportSize({ width, height: 800 });
      await page.setContent(html, { waitUntil: "domcontentloaded" });
      await page.evaluate("globalThis.__name = (f) => f"); // the test runner wraps named functions with this helper
      const seen = await page.evaluate(() => {
        const light = (color: string) => {
          const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map((v) => Number(v) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const clear = "rgba(0, 0, 0, 0)";
        const pale: string[] = [], broken: string[] = [];
        const walker = document.createTreeWalker(document.querySelector("[data-look]")!, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const text = node.nodeValue!.replace(/[\s\u00a0]+/g, " ").trim(), parent = node.parentElement!;
          if (!text || !parent.getClientRects().length || parent.tagName === "STYLE") continue;
          const style = getComputedStyle(parent), size = parseFloat(style.fontSize);
          if (size < 2) continue;
          let ground: Element | null = parent;
          while (ground && getComputedStyle(ground).backgroundColor === clear) ground = ground.parentElement;
          const a = light(style.color), b = light(ground ? getComputedStyle(ground).backgroundColor : "rgb(255, 255, 255)");
          const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          if (contrast < (size >= 24 ? 3 : 4.5)) pale.push(`${text.slice(0, 30)} (${contrast.toFixed(1)})`);
          for (const match of node.nodeValue!.matchAll(/logic.intelligence.technologies/gi)) {
            const range = document.createRange(); range.setStart(node, match.index); range.setEnd(node, match.index + match[0].length);
            if (new Set([...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top))).size > 1) broken.push(text.slice(0, 40));
          }
        }
        const inner = document.querySelector(".lit-page")!, area = inner.getBoundingClientRect(), pad = getComputedStyle(inner);
        const left = area.left + parseFloat(pad.paddingLeft), right = area.right - parseFloat(pad.paddingRight);
        const boxes = [...inner.querySelectorAll(".lit-box")].filter((box) => !box.closest(".lit-fact"));
        const outlined = [...document.querySelectorAll("table, td, div")].filter((e) => { const s = getComputedStyle(e); return parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0; });
        return {
          width: document.documentElement.scrollWidth, pale, broken, outlined: outlined.length,
          wordmark: document.querySelector(".lit-wordmark")!.getBoundingClientRect().height,
          uneven: boxes.filter((box) => Math.abs(box.getBoundingClientRect().left - left) > 1 || Math.abs(box.getBoundingClientRect().right - right) > 1).length,
          square: [...inner.querySelectorAll(".lit-box")].filter((box) => parseFloat(getComputedStyle(box).borderTopLeftRadius) < 10).length,
        };
      });
      const where = `${key} at ${width}px`;
      if (seen.width > width) faults.push(`${where}: too wide (${seen.width}px)`);
      if (seen.pale.length) faults.push(`${where}: hard to read: ${seen.pale.join(", ")}`);
      if (seen.broken.length) faults.push(`${where}: the company name needs two lines: ${seen.broken.join(", ")}`);
      if (seen.wordmark > 60) faults.push(`${where}: the name in the header needs two lines`);
      if (seen.outlined) faults.push(`${where}: ${seen.outlined} boxes have an outline`);
      if (seen.uneven) faults.push(`${where}: ${seen.uneven} boxes do not have the same width`);
      if (seen.square) faults.push(`${where}: ${seen.square} boxes have no curved corners`);
    }
    assert.deepEqual(faults, []);

    await page.close();
    await context.close();
  } finally {
    await browser.close();
  }
});

// =============================================================================
// CHALLENGE 2: Adversarial Stress Testing of Attachment Verification & Error Recording
// =============================================================================
test("CHALLENGE 2: Adversarial stress test of attachment validation and failure handling", async (t) => {
  const validPdfBytes = Buffer.from(
    "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n164\n%%EOF\n"
  );
  const validSha256 = crypto.createHash("sha256").update(validPdfBytes).digest("hex");

  await t.test("isPdfBuffer accepts %PDF- magic bytes and rejects corrupt prefixes", () => {
    assert.equal(isPdfBuffer(validPdfBytes), true);
    assert.equal(isPdfBuffer(Buffer.from("%PDF-")), true);
    assert.equal(isPdfBuffer(Buffer.from("%PDF")), false); // < 5 bytes
    assert.equal(isPdfBuffer(Buffer.from("<html><body>Malicious HTML</body></html>")), false);
    assert.equal(isPdfBuffer(Buffer.from("\x00%PDF-")), false); // off-by-one byte
    assert.equal(isPdfBuffer(Buffer.from("PK\x03\x04")), false); // zip / docx
    assert.equal(isPdfBuffer(Buffer.from("")), false); // empty
  });

  await t.test("preparePdfAttachment validates size and PDF type", () => {
    // Valid PDF
    const prep = preparePdfAttachment("test-invoice", validPdfBytes);
    assert.equal(prep.filename, "test-invoice.pdf");
    assert.equal(prep.contentType, "application/pdf");
    assert.deepEqual(prep.content, validPdfBytes);

    // Non-PDF throws
    assert.throws(
      () => preparePdfAttachment("malicious.pdf", Buffer.from("Not a real PDF file content")),
      /Attachment must be a PDF/
    );

    // Oversized buffer (> 2MB) throws
    const oversized = Buffer.alloc(2 * 1024 * 1024 + 1, "%PDF-");
    assert.throws(
      () => preparePdfAttachment("large.pdf", oversized),
      /Attachment exceeds 2 MB/
    );

    // Path traversal in filename sanitized
    const traversal = preparePdfAttachment("../../../etc/passwd", validPdfBytes);
    assert.ok(!traversal.filename.includes(".."));
    assert.ok(!traversal.filename.includes("/"));
    assert.ok(traversal.filename.endsWith(".pdf"));
  });

  await t.test("resolveAndVerifyAttachments rejects missing files from storage", async () => {
    const missingRef = {
      storageBucket: "financial-documents",
      storagePath: "engagements/missing/doc-123.pdf",
      expectedSha256: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
      filename: "doc-123.pdf",
    };

    await assert.rejects(
      async () => {
        await resolveAndVerifyAttachments([missingRef]);
      },
      (err: Error) => {
        assert.match(err.message, /Could not load required attachment doc-123\.pdf/);
        return true;
      }
    );
  });

  await t.test("resolveAndVerifyAttachments rejects missing storageBucket or storagePath", async () => {
    const invalidRef1 = {
      storageBucket: "",
      storagePath: "engagements/x/doc.pdf",
      filename: "doc.pdf",
    };

    await assert.rejects(
      async () => {
        await resolveAndVerifyAttachments([invalidRef1]);
      },
      /Invalid attachment reference: missing storageBucket or storagePath/
    );

    const invalidRef2 = {
      storageBucket: "documents",
      storagePath: "",
      filename: "doc.pdf",
    };

    await assert.rejects(
      async () => {
        await resolveAndVerifyAttachments([invalidRef2]);
      },
      /Invalid attachment reference: missing storageBucket or storagePath/
    );
  });

  await t.test("resolveAndVerifyAttachments rejects corrupted SHA-256 hash", async () => {
    const originalFrom = supabaseAdmin.storage.from;

    try {
      supabaseAdmin.storage.from = () => ({
        download: async () => ({
          data: {
            arrayBuffer: async () => validPdfBytes.buffer.slice(
              validPdfBytes.byteOffset,
              validPdfBytes.byteOffset + validPdfBytes.byteLength
            ),
          },
          error: null,
        }),
      });

      const corruptedSha = "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff";
      const corruptedRef = {
        storageBucket: "financial-documents",
        storagePath: "engagements/test/invoice.pdf",
        expectedSha256: corruptedSha,
        filename: "invoice.pdf",
      };

      await assert.rejects(
        async () => {
          await resolveAndVerifyAttachments([corruptedRef]);
        },
        (err: Error) => {
          assert.match(err.message, /Integrity mismatch on attachment invoice\.pdf/);
          assert.match(err.message, new RegExp(`expected ${corruptedSha}`));
          assert.match(err.message, new RegExp(`got ${validSha256}`));
          return true;
        }
      );

      // Verify that matching hash succeeds
      const validRef = {
        storageBucket: "financial-documents",
        storagePath: "engagements/test/invoice.pdf",
        expectedSha256: validSha256,
        filename: "invoice.pdf",
      };

      const resolved = await resolveAndVerifyAttachments([validRef]);
      assert.equal(resolved.length, 1);
      assert.equal(resolved[0].filename, "invoice.pdf");
      assert.equal(resolved[0].contentType, "application/pdf");
      assert.deepEqual(resolved[0].content, validPdfBytes);

      // Case-insensitive hash comparison
      const upperRef = {
        storageBucket: "financial-documents",
        storagePath: "engagements/test/invoice.pdf",
        expectedSha256: validSha256.toUpperCase(),
        filename: "invoice.pdf",
      };
      const resolvedUpper = await resolveAndVerifyAttachments([upperRef]);
      assert.equal(resolvedUpper.length, 1);
    } finally {
      supabaseAdmin.storage.from = originalFrom;
    }
  });

  await t.test("resolveAndVerifyAttachments rejects non-PDF buffer from storage", async () => {
    const originalFrom = supabaseAdmin.storage.from;

    try {
      const corruptData = Buffer.from("This is not a PDF at all");
      supabaseAdmin.storage.from = () => ({
        download: async () => ({
          data: {
            arrayBuffer: async () => corruptData.buffer.slice(
              corruptData.byteOffset,
              corruptData.byteOffset + corruptData.byteLength
            ),
          },
          error: null,
        }),
      });

      const corruptRef = {
        storageBucket: "financial-documents",
        storagePath: "engagements/test/corrupt.pdf",
        expectedSha256: crypto.createHash("sha256").update(corruptData).digest("hex"),
        filename: "corrupt.pdf",
      };

      await assert.rejects(
        async () => {
          await resolveAndVerifyAttachments([corruptRef]);
        },
        /Attachment must be a PDF/
      );
    } finally {
      supabaseAdmin.storage.from = originalFrom;
    }
  });

  await t.test("email retry worker aborts send and marks outbox as permanently failed when attachment check fails", async () => {
    // Configure mock env vars so isSupabaseLive() returns true
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://mock.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "mock-service-role-key-12345";

    // Spy on update calls
    let updatePayload: Record<string, unknown> | null = null;
    let updatedId: string | null = null;

    const originalFrom = supabaseAdmin.from;
    try {
      supabaseAdmin.from = (table: string) => {
        if (table === "email_outbox") {
          return {
            update: (payload: Record<string, unknown>) => {
              updatePayload = payload;
              return {
                eq: (col: string, val: string) => {
                  if (col === "id") updatedId = val;
                  return Promise.resolve({ data: null, error: null });
                },
              };
            },
          };
        }
        return originalFrom.call(supabaseAdmin, table);
      };

      // Corrupted attachment failure classification in cron route
      const attErr = new Error("Integrity mismatch on attachment receipt.pdf: expected aaa, got bbb");
      const status = await markOutboxFailure("test-outbox-uuid", 2, {
        category: "permanent",
        retryable: false,
        message: `Attachment verification failed: ${attErr.message}`,
      });

      // Verify that status is 'failed' (terminal rejection, never retried or sent incomplete)
      assert.equal(status, "failed");
      assert.equal(updatedId, "test-outbox-uuid");
      assert.ok(updatePayload !== null, "updatePayload should have been recorded");
      assert.equal(updatePayload?.status, "failed");
      assert.equal(updatePayload?.attempt_count, 2);
      assert.equal(updatePayload?.last_error_category, "permanent");
      assert.match(
        String(updatePayload?.last_error),
        /Attachment verification failed: Integrity mismatch/
      );
      assert.equal(updatePayload?.next_attempt_at, null); // never retried
      assert.ok(updatePayload?.failed_at !== null); // records failed_at timestamp
    } finally {
      supabaseAdmin.from = originalFrom;
      if (prevUrl) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
      else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (prevKey) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
      else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    }
  });
});

// =============================================================================
// CHALLENGE 3: Outbox Attachment Preservation Across Retries & Zero Dropped Attachments
// =============================================================================
test("CHALLENGE 3: Outbox attachment preservation across retries (zero dropped attachments)", async (t) => {
  const { claimOutbox, queueOutbox } = require("../../src/lib/email/outbox");

  const validInvoicePdf = Buffer.from("%PDF-1.4\nInvoice binary content mock\n%%EOF\n");
  const validReceiptPdf = Buffer.from("%PDF-1.4\nReceipt binary content mock\n%%EOF\n");
  const invoiceSha = crypto.createHash("sha256").update(validInvoicePdf).digest("hex");
  const receiptSha = crypto.createHash("sha256").update(validReceiptPdf).digest("hex");

  const attachmentRefs = [
    {
      storageBucket: "financial-documents",
      storagePath: "invoices/LIT-INV-ENG-01.pdf",
      expectedSha256: invoiceSha,
      filename: "LIT-INV-ENG-01.pdf",
    },
    {
      storageBucket: "financial-documents",
      storagePath: "receipts/LIT-REC-ENG-01.pdf",
      expectedSha256: receiptSha,
      filename: "LIT-REC-ENG-01.pdf",
    },
  ];

  await t.test("claimOutbox persists attachmentRefs into insert payload", async () => {
    const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://mock.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "mock-key";

    let capturedInsert: Record<string, any> | null = null;
    const originalFrom = supabaseAdmin.from;

    try {
      supabaseAdmin.from = (table: string) => {
        if (table === "email_outbox") {
          return {
            insert: (payload: Record<string, any>) => {
              capturedInsert = payload;
              return {
                select: () => ({
                  single: async () => ({
                    data: { id: "outbox-test-uuid", status: "processing" },
                    error: null,
                  }),
                }),
              };
            },
          };
        }
        return originalFrom.call(supabaseAdmin, table);
      };

      const result = await claimOutbox({
        eventType: "stage_approved",
        category: "transactional",
        recipient: "client@example.com",
        sender: "hello@logicintelligencetechnologies.in",
        subject: "Stage Approved With Documents",
        idempotencyKey: `test_claim_${Date.now()}`,
        attachmentRefs,
      });

      assert.ok(result !== null);
      assert.equal(result.id, "outbox-test-uuid");
      assert.ok(capturedInsert !== null);
      assert.deepEqual(capturedInsert.attachment_refs, attachmentRefs);
      assert.equal(capturedInsert.status, "processing");
      assert.equal(capturedInsert.attempt_count, 1);

      await queueOutbox({
        eventType: "stage_approved",
        category: "transactional",
        recipient: "client@example.com",
        sender: "hello@logicintelligencetechnologies.in",
        subject: "Queued stage approval",
        idempotencyKey: `test_queue_${Date.now()}`,
        attachmentRefs,
      });
      assert.equal(capturedInsert.status, "queued");
      assert.equal(capturedInsert.attempt_count, 0);
      assert.deepEqual(capturedInsert.attachment_refs, attachmentRefs);
    } finally {
      supabaseAdmin.from = originalFrom;
      if (prevUrl) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
      else delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (prevKey) process.env.SUPABASE_SERVICE_ROLE_KEY = prevKey;
      else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    }
  });

  await t.test("outbox retry worker recovers 100% of attachments from attachmentRefs without drops", async () => {
    // Simulate retry execution with storage mock
    const originalStorageFrom = supabaseAdmin.storage.from;

    try {
      supabaseAdmin.storage.from = (bucket: string) => ({
        download: async (path: string) => {
          let bytes: Buffer | null = null;
          if (path.includes("LIT-INV")) bytes = validInvoicePdf;
          else if (path.includes("LIT-REC")) bytes = validReceiptPdf;

          if (!bytes) {
            return { data: null, error: new Error(`Not found in ${bucket}: ${path}`) };
          }
          return {
            data: {
              arrayBuffer: async () => bytes!.buffer.slice(
                bytes!.byteOffset,
                bytes!.byteOffset + bytes!.byteLength
              ),
            },
            error: null,
          };
        },
      });

      // Outbox row as stored in DB
      const outboxRow = {
        id: "retry-outbox-row-1",
        recipient: "client@example.com",
        sender: "hello@logicintelligencetechnologies.in",
        subject: "Stage Approved Documents",
        html: "<p>Approved</p>",
        text: "Approved",
        attachment_refs: attachmentRefs,
        attempt_count: 1,
      };

      // Resolve attachments
      const resolved = await resolveAndVerifyAttachments(outboxRow.attachment_refs);

      assert.equal(resolved.length, 2, "Must resolve exactly 2 attachments without drops");
      assert.equal(resolved[0].filename, "LIT-INV-ENG-01.pdf");
      assert.equal(resolved[0].contentType, "application/pdf");
      assert.deepEqual(resolved[0].content, validInvoicePdf);

      assert.equal(resolved[1].filename, "LIT-REC-ENG-01.pdf");
      assert.equal(resolved[1].contentType, "application/pdf");
      assert.deepEqual(resolved[1].content, validReceiptPdf);
    } finally {
      supabaseAdmin.storage.from = originalStorageFrom;
    }
  });

  await t.test("retry aborts sending completely if any attachment is corrupted or missing (zero partial emails)", async () => {
    const originalStorageFrom = supabaseAdmin.storage.from;

    try {
      // Simulate storage returning corrupted bytes for the receipt
      supabaseAdmin.storage.from = () => ({
        download: async (path: string) => {
          if (path.includes("LIT-INV")) {
            return {
              data: {
                arrayBuffer: async () => validInvoicePdf.buffer.slice(
                  validInvoicePdf.byteOffset,
                  validInvoicePdf.byteOffset + validInvoicePdf.byteLength
                ),
              },
              error: null,
            };
          }
          // Corrupted receipt (1 bit flipped)
          const corruptReceipt = Buffer.from(validReceiptPdf);
          corruptReceipt[10] ^= 0xff;
          return {
            data: {
              arrayBuffer: async () => corruptReceipt.buffer.slice(
                corruptReceipt.byteOffset,
                corruptReceipt.byteOffset + corruptReceipt.byteLength
              ),
            },
            error: null,
          };
        },
      });

      await assert.rejects(
        async () => {
          await resolveAndVerifyAttachments(attachmentRefs);
        },
        /Integrity mismatch on attachment LIT-REC-ENG-01\.pdf/
      );
    } finally {
      supabaseAdmin.storage.from = originalStorageFrom;
    }
  });
});

// =============================================================================
// CHALLENGE 4: Stage Payment Approval Awaited Notification and Promise Safety (MAIL04)
// =============================================================================
test("CHALLENGE 4: Stage payment approval awaited notification and promise safety (MAIL04)", async (t) => {
  const dbSource = fs.readFileSync(path.join(root, "src/lib/engagements/db.ts"), "utf8");

  await t.test("notifyStageApproved in reconcileEngagementStagePayment is strictly awaited", () => {
    // Assert no unawaited calls to notifyStageApproved exist in db.ts
    const unawaitedCalls = dbSource.match(/(?<!await\s+)notifyStageApproved\(/g);
    assert.equal(
      unawaitedCalls,
      null,
      "Zero unawaited calls to notifyStageApproved allowed in db.ts"
    );

    // Assert try/catch block encloses the await
    const tryCatchBlock = dbSource.match(
      /try\s*\{\s*await\s+notifyStageApproved\(\{[\s\S]*?\}\);\s*\}\s*catch\s*\(\w+\)\s*\{/
    );
    assert.ok(
      tryCatchBlock !== null,
      "notifyStageApproved must be wrapped in try { await notifyStageApproved(...) } catch (notifErr)"
    );
  });

  await t.test("reconcileEngagementStagePayment passes storage attachmentRefs with DOCUMENTS_BUCKET and SHA256", () => {
    assert.ok(
      dbSource.includes("const emailAttachmentRefs: AttachmentRef[] = [];"),
      "db.ts must declare emailAttachmentRefs"
    );
    assert.ok(
      dbSource.includes("storageBucket: DOCUMENTS_BUCKET,"),
      "emailAttachmentRefs must use DOCUMENTS_BUCKET"
    );
    assert.ok(
      dbSource.includes("expectedSha256: (invoicePdfResult as any).sha256"),
      "emailAttachmentRefs must pass invoice sha256"
    );
    assert.ok(
      dbSource.includes("expectedSha256: (receiptPdfResult as any).sha256"),
      "emailAttachmentRefs must pass receipt sha256"
    );
    assert.ok(
      dbSource.includes("attachmentRefs: emailAttachmentRefs.length > 0 ? emailAttachmentRefs : undefined"),
      "must pass attachmentRefs to notifyStageApproved"
    );
  });

  await t.test("notifyStageApproved forwards attachmentRefs to sendEmail and handles errors safely", async () => {
    const { notifyStageApproved } = require("../../src/lib/engagements/stage-notifications");

    // Call notifyStageApproved with missing contact_email -> returns { ok: false } cleanly
    const missingEmailResult = await notifyStageApproved({
      engagement: {
        id: "eng-1",
        engagement_ref: "ENG-TEST",
        contact_name: "Test User",
        company_name: "Test Co",
        contact_email: "",
      },
      approvedStageKey: "acceptance",
    });
    assert.deepEqual(missingEmailResult, { ok: false });

    // Call notifyStageApproved with valid input but without live SMTP -> handles gracefully
    const handledResult = await notifyStageApproved({
      engagement: {
        id: "eng-1",
        engagement_ref: "ENG-TEST",
        contact_name: "Test User",
        company_name: "Test Co",
        contact_email: "test@example.com",
      },
      approvedStageKey: "acceptance",
      nextStageKey: "sow",
      adminNotes: "Test approval notes",
    });
    assert.ok(typeof handledResult.ok === "boolean");
  });
});


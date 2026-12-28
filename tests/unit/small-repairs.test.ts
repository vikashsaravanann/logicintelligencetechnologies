import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { DOCUMENT_TYPES } from "@/config/documents";
import { generatePassword } from "@/lib/pure/password";
import { portraitType } from "@/lib/pure/portrait";
import { newTicketRef } from "@/lib/support/ticket-ref";

test("every document seal is the real hash of the file people download", () => {
  for (const type of Object.values(DOCUMENT_TYPES)) {
    for (const folder of ["public/assets/docs/masters", "services/pdf-renderer/masters"]) {
      assert.equal(createHash("sha256").update(readFileSync(`${folder}/${type.masterFile}`)).digest("hex"), type.masterSha256, `${folder}/${type.masterFile}`);
    }
  }
});

test("no page or record carries an invented seal", () => {
  for (const file of ["src/lib/engagements/db.ts", "src/lib/projects/view.ts", ...["RequirementsStep", "ContractSteps", "OnboardingStep", "WorkSteps"].map((s) => `src/app/client/projects/components/${s}.tsx`)]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /[0-9a-f]{8,}\.\.\.[a-z]/, file);
  }
});

test("temporary passwords are long, mixed and different", () => {
  const made = new Set(Array.from({ length: 200 }, () => generatePassword()));
  assert.equal(made.size, 200);
  for (const p of made) {
    assert.equal(p.length, 16);
    for (const kind of [/[A-Z]/, /[a-z]/, /[0-9]/, /[^A-Za-z0-9]/]) assert.match(p, kind);
  }
});

test("ticket numbers have the right form and do not repeat", () => {
  const made = new Set(Array.from({ length: 500 }, () => newTicketRef(new Date("2026-12-25"))));
  assert.equal(made.size, 500);
  for (const r of made) assert.match(r, /^TKT-2026-[2-9A-HJ-NP-Z]{6}$/);
});

test("a photo is recognised by its content, never by its name", () => {
  assert.equal(portraitType(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]))?.ext, "jpg");
  assert.equal(portraitType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47]))?.ext, "png");
  assert.equal(portraitType(new TextEncoder().encode("RIFF0000WEBPVP8 "))?.ext, "webp");
  assert.equal(portraitType(new TextEncoder().encode("RIFF0000WAVEfmt ")), null);
  assert.equal(portraitType(new TextEncoder().encode("<svg onload=alert(1)>")), null);
});

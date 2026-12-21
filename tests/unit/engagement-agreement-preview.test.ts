import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The engagement card rendered a "sign" flow that saved nothing and defaulted the
// recipient to LIT's own email. Binding signatures happen only at /agreement/<token>.
test("engagement document card is a preview and never offers an unsaved signature", () => {
  const src = readFileSync(new URL("../../src/app/engagement/[engagementRef]/components/StageDocumentCard.tsx", import.meta.url), "utf8");
  assert.match(src, /requiresSignature=\{false\}/);
  assert.match(src, /\/agreement\//, "links to the real signing page when one exists");
  assert.doesNotMatch(src, /recipientEmail = COMPANY\.email/);
});

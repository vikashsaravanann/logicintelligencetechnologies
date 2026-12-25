/** "Unsubscribed", "revoked" and "signed in" are only said when they are true. */
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as unknown as NodeJS.Module;
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { beforeEach, describe, it } from "node:test";
import { fakeAdmin, type Tables } from "../fixtures/fake-supabase";

Object.assign(process.env, {
  EMAIL_UNSUBSCRIBE_SECRET: "u".repeat(40), SUPABASE_SERVICE_ROLE_KEY: "s".repeat(40), NEXT_PUBLIC_SUPABASE_URL: "https://lit.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "a".repeat(40),
});
const db: Tables = {};
const failing = new Set<string>();
const stub = (path: string, exports: object) => { const id = require.resolve(path); require.cache[id] = { id, filename: id, loaded: true, exports } as unknown as NodeJS.Module; };
stub("../../src/lib/supabase/admin", { supabaseAdmin: fakeAdmin(db, { failing }), isAdminClientConfigured: () => true });
stub("../../src/lib/email/config", { ...require("../../src/lib/email/config"), isSupabaseLive: () => true });
stub("../../src/lib/email/send-ecosystem-email", { notifyOAuthClientConnected: async () => undefined });
let sentCode = "";
stub("../../src/lib/email/send-email", { sendEmail: async (mail: { subject: string }) => { sentCode = mail.subject.slice(0, 6); return { success: true }; } });

describe("changes that must be saved", () => {
  beforeEach(() => {
    failing.clear();
    for (const table of Object.keys(db)) delete db[table];
  });

  it("unsubscribing is only confirmed after it was saved, and marketing waits while the list cannot be read", async () => {
    const { suppressEmail, isSuppressed } = await import("../../src/lib/email/suppression");
    failing.add("email_suppressions");
    assert.equal(await suppressEmail("asha@example.com", "unsubscribe"), false);
    assert.equal(await isSuppressed("asha@example.com", "marketing"), true);
    assert.equal(await isSuppressed("asha@example.com", "transactional"), false, "a receipt still goes out");
    failing.clear();
    assert.equal(await isSuppressed("asha@example.com", "marketing"), false);
    assert.equal(await suppressEmail("asha@example.com", "unsubscribe"), true);
    assert.equal(await isSuppressed("asha@example.com", "marketing"), true);
  });

  it("many guesses at the same moment cannot get past the limit of a sign-in code, and a code works once", async () => {
    const { issueSignupCode, checkSignupCode } = (await import("../../src/lib/auth/otp/email-codes")) as unknown as {
      issueSignupCode: (email: string) => Promise<{ ok: boolean }>; checkSignupCode: (email: string, code: string) => Promise<{ ok: boolean; reason?: string }>;
    };
    assert.equal((await issueSignupCode("asha@example.com")).ok, true);
    const wrong = sentCode === "000000" ? "111111" : "000000";
    const answers = await Promise.all(Array.from({ length: 40 }, () => checkSignupCode("asha@example.com", wrong)));
    assert.equal(answers.filter((answer) => answer.reason === "invalid").length, 1, "one guess is counted, the others are not compared at all");
    assert.equal((await checkSignupCode("asha@example.com", sentCode)).ok, true);
    assert.equal((await checkSignupCode("asha@example.com", sentCode)).ok, false);
  });

  it("an app sign-in code gives tokens to one request only", async () => {
    const { POST } = await import("../../src/app/api/oauth/token/route");
    const verifier = "v".repeat(50), code = "code-1";
    db.oauth_auth_codes = [{
      code_hash: crypto.createHash("sha256").update(code).digest("hex"), client_id: "c1", user_id: "u1", redirect_uri: "https://app.test/cb", resource: null, scopes: ["mcp:read"], consumed_at: null,
      code_challenge: crypto.createHash("sha256").update(verifier).digest("base64url"), expires_at: new Date(Date.now() + 60_000).toISOString(),
    }];
    const ask = () => POST(new Request("https://lit.test/api/oauth/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: "c1", redirect_uri: "https://app.test/cb", code_verifier: verifier }),
    }));
    const statuses = (await Promise.all([ask(), ask(), ask()])).map((response) => response.status).sort();
    assert.deepEqual(statuses, [200, 400, 400]);
    assert.equal(db.oauth_tokens.length, 1);
  });
});

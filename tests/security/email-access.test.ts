import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const read = (file: string) => readFileSync(file, "utf8");

test("password and sign-in emails are sent by the website, not by the standard mail of Supabase", () => {
  for (const file of ["src/app/(auth)/login/page.tsx", "src/app/console/ConsoleLanding.tsx", "src/features/logic-ai/desktop/DesktopLogin.tsx"]) {
    const code = read(file);
    assert.doesNotMatch(code, /resetPasswordForEmail|signInWithOtp/, file);
    assert.match(code, /requestAccessEmail\("(reset|code)"/, file);
  }
});

test("the route limits requests before it makes a code, and never tells whether an account exists", () => {
  const code = read("src/app/api/auth/email-access/route.ts");
  const limit = code.indexOf("rateLimit(`email-access:${clientIp"), make = code.indexOf("generateLink(");
  assert.ok(limit > 0 && make > limit, "the limit comes first");
  assert.match(code, /rateLimit\(`email-access:\$\{kind\}:\$\{email\}`/, "also a limit for each address");
  assert.match(code, /if \(error \|\| !link\?\.hashed_token \|\| !user\) return NextResponse\.json\(\{ ok: true \}\)/, "the same answer without an account");
  assert.doesNotMatch(code, /action_link|console\.(log|info|error)/, "no link and no code in the logs");
  assert.match(code, /\/auth\/confirm\?/, "a mail scanner that opens the link must not use it up");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(p, "utf8");

test("the queue sends from the mailbox that was asked for, and marketing mail carries the unsubscribe header", () => {
  const route = read("src/app/api/cron/email-outbox/route.ts");
  // The queue stores the short name ("hello"). Before, it was not recognised, and such mails left from no-reply@.
  assert.match(route, /if \(Object\.hasOwn\(COMPANY\.emails, from\)\) return from as SenderKey;/);
  assert.match(route, /"List-Unsubscribe": `<\$\{unsubscribe\}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click"/);
});

test("the send route checks the person, the lead, the stop list and doubles before it sends", () => {
  const s = read("src/app/api/admin/leads-sheet/send/route.ts");
  const order = ["requireCapabilityApi(request, \"outreach.manage\")", "Body.safeParse", "ours(p.url)", "emailStep(lead) !== step", "isSuppressed(to, \"marketing\")", ">= DAILY_EMAILS", ".insert({ lead_id: lead.id", "await sendEmail({", "STEP_COLUMN[step]"].map((t) => s.indexOf(t));
  assert.ok(order.every((n) => n > 0), String(order));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  assert.match(s, /allowFallbackSender: false/);
  assert.doesNotMatch(s, /countryCode|jurisdiction|approval/i); // no approval for any country (founder, 27 December 2026)
});

test("the sheet is only for the Super Admin, in the page and in the database", () => {
  assert.match(read("src/app/admin/leads-sheet/page.tsx"), /requireCapabilityPage\("outreach\.read"/);
  const sql = read("supabase/migrations/20261227010000_leads_sheet.sql");
  for (const t of ["outreach_leads", "outreach_lead_messages"]) assert.ok(sql.includes(`alter table public.${t} enable row level security`));
  assert.match(sql, /revoke all on public\.outreach_leads, public\.outreach_lead_messages from public, anon, authenticated/);
  assert.equal((sql.match(/is_super_admin\(\)/g) ?? []).length >= 6, true);
  assert.doesNotMatch(sql, /insert into public\.outreach_leads/i); // leads never stand in this public repository
});

test("answers from leads go to the founder, never to the automatic assistant", () => {
  const s = read("src/lib/email/inbox-autoreply.ts");
  assert.ok(s.indexOf("leadOf(from, leads)") > 0 && s.indexOf("leadOf(from, leads)") < s.indexOf("await draftReply(m)"));
  assert.match(s, /if \(!leads\) return/);
});

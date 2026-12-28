/** What the founder writes about his projects, and how the project pages in Admin think. Names and numbers are invented. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { doneShare, filterProjects, linesToRows, projectRows, projectsNamed, reminderText, rowsToLines, rupeesToPaise, sinceText, stepLabel, turnText, type EngagementRecord, type StageRecord } from "../../src/lib/admin/projects-pure";
import { clientProjectAnswer } from "../../src/lib/omnichannel/client-desk-pure";
import { looksLikeFounderAction, needsYes, parseFounderPlan, PLANNER_PROMPT } from "../../src/lib/omnichannel/founder-actions-pure";
import { kindOf, linkFrom, mergeRows, projectOrder, readLink } from "../../src/lib/omnichannel/founder-projects-pure";
import { STEPS } from "../../src/lib/projects/steps";

test("every form from HELP is read without the model", () => {
  const is = (text: string, want: Record<string, unknown>) => { const got = projectOrder(text) as Record<string, unknown> | null; assert.ok(got, text); for (const [k, v] of Object.entries(want)) assert.deepEqual(got[k], v, `${text}: ${k}`); };
  is("projects", { action: "project_list" });
  is("My projects?", { action: "project_list" });
  is("open project Ravi", { action: "project_open", name: "Ravi" });
  is("requirements of Ravi are fine", { action: "project_approve", name: "Ravi", step: "requirements" });
  is("Ravi's agreement is OK", { action: "project_approve", name: "Ravi", step: "agreement" });
  is("ask Ravi to change the logo", { action: "project_ask", name: "Ravi", text: "Please change the logo." });
  is("Ravi 60 percent: header and shop are done, payment comes next", { action: "project_progress", name: "Ravi", percent: 60, done: ["Header", "Shop"], next: ["Payment"], note: "Header and shop are done, payment comes next." });
  is("Ravi Stores 75%", { action: "project_progress", name: "Ravi Stores", percent: 75, note: null });
  is("Ravi 60 percent: header is done, www.example.com/preview", { percent: 60, link: "https://www.example.com/preview" });
  is("Ravi is ready for the check, link https://www.example.com", { action: "project_ready", name: "Ravi", link: "https://www.example.com", note: null });
  is("handover for Ravi: domain, hosting, code", { action: "project_handover", name: "Ravi", items: ["Domain", "Hosting", "Code"] });
  is("finish the project of Ravi", { action: "project_finish", name: "Ravi" });
  is("new price for Ravi 32,000: two more pages", { action: "project_price", name: "Ravi", amount_rupees: 32000, reason: "Two more pages" });
  is("new project for Ravi Stores: online shop, ravi@example.com", { action: "project_new", name: "Ravi Stores", project: "online shop", email: "ravi@example.com" });
  is("write to Ravi: We start on Monday.", { action: "project_message", name: "Ravi", text: "We start on Monday." });
  is("delete the project of Ravi", { action: "project_delete", name: "Ravi" });
  is("send the agreement to Ravi Stores", { action: "project_remind", name: "Ravi Stores" });
});
test("short Tanglish forms work too, and longer ones reach the planner", () => {
  assert.deepEqual(projectOrder("Ravi project enna aachu"), { action: "project_open", name: "Ravi" });
  assert.equal(projectOrder("Ravi requirements seri")?.action, "project_approve");
  assert.equal(projectOrder("Ravi 60 percent mudinjiduchu")?.action, "project_progress");
  assert.equal(projectOrder("Ravi project delete pannu")?.action, "project_delete");
  for (const t of ["Ravi website 60 percent mudinjiduchu, header ready, next payment", "Ravi kitta logo maatha sollu", "Ravi project mudichidu", "yaar project pending"]) assert.ok(looksLikeFounderAction(t), t);
});
test("other sentences are not taken for project orders", () => {
  for (const t of ["hi", "What is a good project management tool?", "20 percent discount for Diwali, good idea?", "send email to Dharani: hello", "leads today", "Ravi Stores said yes", "new price for Ravi: cheaper", "delete lesson 12", "Ravi 140 percent"]) assert.equal(projectOrder(t), null, t);
});
test("looking needs no yes, everything that reaches a client or takes something away does", () => {
  const p = (o: unknown) => parseFounderPlan(JSON.stringify(o));
  assert.ok(!needsYes(p({ action: "project_list" })) && !needsYes(p({ action: "project_open", name: "Ravi" })));
  for (const o of [{ action: "project_approve", name: "Ravi" }, { action: "project_ask", name: "Ravi", text: "Please send the logo." }, { action: "project_progress", name: "Ravi", percent: 60 }, { action: "project_ready", name: "Ravi" }, { action: "project_handover", name: "Ravi", items: ["Domain"] }, { action: "project_finish", name: "Ravi" }, { action: "project_price", name: "Ravi", amount_rupees: 32000, reason: "two more pages" }, { action: "project_new", name: "Ravi", project: "shop" }, { action: "project_message", name: "Ravi", text: "Hello" }, { action: "project_remind", name: "Ravi" }, { action: "project_delete", name: "Ravi" }]) { const plan = p(o); assert.equal(plan.action, o.action); assert.ok(needsYes(plan), o.action); }
  assert.ok(!("sure" in p({ action: "project_delete", name: "Ravi", sure: true })), "the planner cannot answer the second question");
  assert.equal(p({ action: "project_price", name: "Ravi", amount_rupees: -1, reason: "test" }).action, "none");
  assert.equal(p({ action: "project_progress", name: "Ravi", percent: 160 }).action, "none");
  assert.match(PLANNER_PROMPT, /nine steps/);
});
test("a link counts only when he has written it himself", () => {
  assert.equal(linkFrom("Ravi is ready", null), null);
  assert.equal(linkFrom("Ravi is ready", "https://www.example.com/new"), "https://www.example.com/new");
  assert.equal(linkFrom("Ravi is ready", "I read a long article today about shops and prices at https://www.example.com"), null);
  assert.equal(readLink("write to ravi@example.com please").link, null);
  assert.equal(readLink("see example.com.").link, "https://example.com");
});
test("progress: done stays done, the next part moves, nothing is lost", () => {
  const rows = mergeRows([{ title: "Header", details: "", status: "now" }, { title: "Online shop", details: "20 products", status: "later" }, { title: "Test", details: "", status: "later" }], ["Header", "Shop"], ["Payment"]);
  assert.deepEqual(rows.map((r) => [r.title, r.status]), [["Header", "done"], ["Online shop", "done"], ["Test", "later"], ["Payment", "now"]]);
  assert.equal(rows[1].details, "20 products");
  assert.deepEqual([kindOf("online shop"), kindOf("Website"), kindOf("web app"), kindOf("Android app"), kindOf("billing software")], ["shop", "website", "webapp", "mobile", "software"]);
});

const NOW = new Date("2026-12-28T06:00:00Z");
const project = (id: string, over: Partial<EngagementRecord> = {}): EngagementRecord => ({ id, engagement_ref: `ENG-2026-${id}`, project_title: "Online shop", company_name: "Ravi Stores", contact_name: "Ravi Kumar", contact_email: "ravi@example.com", contact_phone: null, status: "active", created_at: "2026-12-01T06:00:00Z", updated_at: "2026-12-20T06:00:00Z", ...over });
const steps = (id: string, done: number, status: string, at = "2026-12-23T06:00:00Z"): StageRecord[] => STEPS.map((s) => ({ engagement_id: id, stage_key: s.key, status: s.number <= done ? "approved" : s.number === done + 1 ? status : "locked", updated_at: at }));

test("the list: his turn first, real progress, and the price only from the accepted quotation", () => {
  const rows = projectRows([project("a"), project("b", { company_name: "Asha Travels", contact_name: "Asha" }), project("c", { status: "completed", company_name: "Hill View" })], [...steps("a", 3, "available"), ...steps("b", 5, "in_progress"), ...steps("c", 9, "")], [{ engagement_id: "a", status: "accepted", total_payable_paise: "2500000" }, { engagement_id: "b", status: "published", total_payable_paise: 900000 }]);
  assert.deepEqual(rows.map((r) => [r.id, r.turn, r.step.number, doneShare(r)]), [["b", "mine", 6, 56], ["a", "client", 4, 33], ["c", "finished", 9, 100]]);
  assert.deepEqual(rows.map((r) => r.paise), [null, 2500000, null]);
  assert.equal(stepLabel(rows[1].step), "Step 4 of 9: Advance payment");
  assert.equal(turnText(rows[1]), "The client's turn: pay the first half");
  assert.deepEqual(filterProjects(rows, "mine", "").map((r) => r.id), ["b"]);
  assert.deepEqual(filterProjects(rows, "all", "stores shop").map((r) => r.id), ["a"]);
  assert.equal(sinceText("2026-12-23T06:00:00Z", NOW), "for 5 days");
  assert.equal(sinceText("2026-12-27T20:00:00Z", NOW), "since today", "days are counted in India");
});
test("names: one hit, two hits lead to a question, running projects win", () => {
  const rows = projectRows([project("a"), project("b", { contact_name: "Ravi Shankar", company_name: "Shankar Homes" }), project("c", { status: "completed", company_name: "Asha Travels", contact_name: "Asha" }), project("d", { company_name: "Asha Travels", contact_name: "Asha" })], [...steps("a", 3, "available"), ...steps("b", 3, "available"), ...steps("c", 9, ""), ...steps("d", 0, "available")]);
  assert.equal(projectsNamed(rows, "Ravi").length, 2);
  assert.deepEqual(projectsNamed(rows, "ravi stores").map((r) => r.id), ["a"]);
  assert.deepEqual(projectsNamed(rows, "Asha").map((r) => r.id), ["d"]);
  assert.deepEqual(projectsNamed(rows, "ENG-2026-c").map((r) => r.id), ["c"]);
  assert.equal(projectsNamed(rows, "Priya").length, 0);
  assert.deepEqual(projectsNamed(rows, "Asha website").map((r) => r.id), ["d"]);
});
test("prices and lists that he types", () => {
  assert.deepEqual(["32,000", "₹32,000.50", "Rs 500", "0", "cheap", "-5", "1,2,3x"].map(rupeesToPaise), [3200000, 3200050, 50000, null, null, null, null]);
  const rows = linesToRows("- Web address: in your account\n\n• Code\n");
  assert.deepEqual(rows, [{ title: "Web address", details: "in your account" }, { title: "Code", details: "" }]);
  assert.equal(rowsToLines(rows), "Web address: in your account\nCode");
  assert.match(reminderText("Ravi Kumar", "Online shop", STEPS[2]), /^Hello Ravi, .*Agreement.*sign the agreement/);
});
test("a client who asks how his project is gets the step, whose turn it is, and the right button", () => {
  const page = "https://lit.test/client/projects/ENG-1";
  const [text, button, url] = clientProjectAnswer("Online shop", "active", steps("a", 3, "available"), page);
  assert.match(text, /Step 4 of 9: Advance payment/); assert.match(text, /It is your turn/); assert.equal(button, "Open this step"); assert.equal(url, `${page}/advance-payment`);
  const mine = clientProjectAnswer("Online shop", "active", steps("a", 5, "in_progress"), page);
  assert.match(mine[0], /It is our turn/); assert.equal(mine[2], `${page}/development`);
  assert.match(clientProjectAnswer("Online shop", "completed", steps("a", 9, ""), page)[0], /All 9 steps are done/);
});
test("no old words and no forbidden words on the project pages and in the chat", () => {
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const full = path.join(dir, f); return statSync(full).isDirectory() ? files(full) : [full]; });
  for (const file of [...files("src/app/admin/projects"), "src/lib/admin/projects-pure.ts", "src/lib/omnichannel/founder-projects.ts", "src/lib/omnichannel/founder-projects-pure.ts", "src/lib/omnichannel/client-desk-pure.ts", "src/components/workspaces/ProjectSteps.tsx"]) {
    const visible = [...readFileSync(file, "utf8").matchAll(/>([^<>{}]*[a-z][^<>{}]*)<|"([^"\n]*)"|`([^`]*)`/gi)].map((m) => m[1] ?? m[2] ?? m[3]).filter((t) => / /.test(t) && !/^[\w@./-]+$/.test(t)).join("\n");
    assert.doesNotMatch(visible, /\bfree\b|Pvt|Private Limited|Cashfree|—|\bEngagements?\b|lifecycle|\b13\b|thirteen/i, file);
    assert.doesNotMatch(visible, /\bSOW\b|\b[Ss]tage \d/, file);
  }
});

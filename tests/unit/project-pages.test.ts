import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { includedIn, joinPoints, joinWhat, looksForNews, newsFrom, payLabel, POINTS, pointsOf, screenOf, splitPoints, splitWhat, todayButton, todayPill } from "../../src/app/client/projects/logic";
import { MORE_DETAILS } from "../../src/app/client/projects/more-details";
import { PACKAGE_PLANS, SERVICE_STARTER_PLANS } from "../../src/config/catalog";
import { requirementsSchema, type ProjectKind } from "../../src/lib/projects/answers";
import { STEPS, stateOf, type StepSlug } from "../../src/lib/projects/steps";

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const full = join(dir, f); return statSync(full).isDirectory() ? files(full) : /\.tsx?$/.test(f) ? [full] : []; });
const SOURCES = [...files("src/app/client"), ...files("src/components/glass")];
const read = (file: string) => readFileSync(file, "utf8");

type Seen = Parameters<typeof screenOf>[0];
/** A project whose step number `at` has this status. */
function project(at: number, status: string, more: Partial<Seen> = {}): Seen {
  const steps = STEPS.map((s) => { const word = s.number < at ? "approved" : s.number > at ? "locked" : status; return { ...s, status: word, state: stateOf(word, s.key), note: null, updatedAt: null, doneAt: null }; });
  return { viewer: "client", steps, quotation: {} as never, agreement: {} as never, payments: { first: {} as never, second: {} as never, creditPaise: 0 }, onboarding: null, plan: [], delivery: {} as never, ...more };
}
const slugOf = (n: number) => STEPS[n - 1].slug;

describe("one step shows one screen", () => {
  it("the form while it is the client's turn, in all steps except development", () => {
    for (const s of STEPS) assert.equal(screenOf(project(s.number, "available"), s.slug), s.slug === "development" ? "progress" : "form", s.slug);
  });
  it("we are working on it, finished, later and not needed", () => {
    assert.equal(screenOf(project(1, "under_review"), "requirements"), "waiting");
    assert.equal(screenOf(project(4, "available"), "quotation"), "done");
    assert.equal(screenOf(project(4, "available"), "delivery"), "locked");
    assert.equal(screenOf(project(1, "not_applicable"), "requirements"), "not_needed");
    assert.equal(screenOf(project(7, "changes_requested"), "delivery"), "waiting", "he asked for a change: our turn");
    assert.equal(screenOf(project(1, "changes_requested"), "requirements"), "form", "we asked for something: his turn");
  });
  it("never an empty form when something is still on its way", () => {
    assert.equal(screenOf(project(2, "available", { quotation: null }), "quotation"), "waiting");
    assert.equal(screenOf(project(3, "available", { agreement: null }), "agreement"), "waiting");
    assert.equal(screenOf(project(4, "available", { payments: { first: null, second: null, creditPaise: 0 } }), "advance-payment"), "waiting");
    assert.equal(screenOf(project(7, "available", { delivery: null }), "delivery"), "waiting");
  });
  it("after the answers of the onboarding comes the plan", () => {
    const sent = { onboarding: {} as never };
    assert.equal(screenOf(project(5, "in_progress", sent), "onboarding"), "waiting");
    assert.equal(screenOf(project(5, "in_progress", { ...sent, plan: [{ title: "Design", details: "", until: null }] }), "onboarding"), "plan");
  });
  it("staff see no prices and no contract", () => {
    const seen = project(8, "available", { viewer: "staff" });
    for (const slug of ["quotation", "agreement", "advance-payment", "final-payment"] as StepSlug[]) assert.equal(screenOf(seen, slug), "private", slug);
    assert.equal(screenOf(seen, "development"), "done");
  });
});

describe("the page looks for news", () => {
  const steps = project(1, "under_review").steps;
  const rows = (first: string, second: string, at = "a") => STEPS.map((s) => ({ stage_key: s.key, status: s.number === 1 ? first : s.number === 2 ? second : "locked", updated_at: at }));
  it("only while something can happen without the client", () => {
    assert.ok(looksForNews("waiting", "requirements") && looksForNews("progress", "development") && looksForNews("form", "advance-payment"));
    assert.ok(!looksForNews("form", "requirements") && !looksForNews("done", "quotation"));
  });
  it("moves on, reads again, or stays", () => {
    const quiet = newsFrom(rows("under_review", "locked"), steps, "requirements", null);
    assert.equal(quiet.act, "none");
    assert.equal(newsFrom(rows("under_review", "locked"), steps, "requirements", quiet.mark).act, "none");
    assert.equal(newsFrom(rows("under_review", "locked", "b"), steps, "requirements", quiet.mark).act, "again");
    assert.equal(newsFrom(rows("changes_requested", "locked"), steps, "requirements", quiet.mark).act, "again");
    assert.equal(newsFrom(rows("approved", "available"), steps, "requirements", quiet.mark).act, "quotation");
  });
  it("a failed look is no news", () => {
    assert.equal(newsFrom([], steps, "requirements", "before").act, "none");
    assert.equal(newsFrom([], steps, "requirements", "before").mark, "before");
  });
});

describe("the form of the requirements", () => {
  it("keeps the three questions and the points apart, both ways", () => {
    const what = { need: "A website.\n\nWith pictures.", business: "Six rooms", customers: "" };
    assert.deepEqual(splitWhat(joinWhat(what)), what);
    assert.deepEqual(splitWhat("Just a text: from the chat"), { need: "Just a text: from the chat", business: "", customers: "" });
    const known = new Set(["Found on Google"]);
    assert.deepEqual(splitPoints(joinPoints("Home, Contact", ["Found on Google"], "A photo wall\n\n A map "), known), { pages: "Home, Contact", ticked: ["Found on Google"], own: "A photo wall\nA map" });
  });
  it("fits what the server accepts", () => {
    const all = MORE_DETAILS.flatMap((g) => [...g.points]);
    assert.ok(requirementsSchema.safeParse({ kind: "website", what: joinWhat({ need: "A website for us", business: "", customers: "" }), points: joinPoints("Home", all, "") }).success);
  });
  it("offers points that really stand in the price list, and never one that is included already", () => {
    const list = new Set([...SERVICE_STARTER_PLANS, ...PACKAGE_PLANS].flatMap((p) => p.baselineScope));
    for (const kind of Object.keys(POINTS) as ProjectKind[]) for (const p of Object.keys(POINTS[kind])) assert.ok(list.has(p), p);
    assert.ok(includedIn("hotel-website").includes("Room gallery"));
    assert.ok(!pointsOf("website", "hotel-website").includes(POINTS.website["Room gallery"]));
  });
  it("has the 50 points of the old checklist in eight groups, each only once", () => {
    const all = MORE_DETAILS.flatMap((g) => [...g.points]);
    assert.equal(MORE_DETAILS.length, 8);
    assert.equal(all.length, 50);
    assert.equal(new Set(all).size, 50);
  });
});

describe("the words of the client's pages", () => {
  it("the buttons", () => {
    assert.equal(payLabel(1250000), "Pay ₹12,500 securely");
    const today = { slug: "advance-payment" as const, number: 4, title: "Advance payment", state: "open" as const };
    assert.equal(todayButton({ status: "active", today }), "Go on with step 4: Advance payment");
    assert.equal(todayButton({ status: "active", today: { ...today, state: "waiting" } }), "See step 4: Advance payment");
    assert.equal(todayPill({ status: "active", today }).word, "Your turn");
  });
  it("no forbidden word reaches the client", () => {
    for (const file of SOURCES) {
      // Imports and comments are not shown, and class names and keys are not words.
      const text = read(file).replace(/^import .*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      const shown = [...text.matchAll(/>([^<>{}]*[A-Za-z][^<>{}]*)</g), ...text.matchAll(/(?:title|description|label|text|main|second|button|sentence|placeholder|hint|body)[=:] ?"([^"]+)"/g)].map((m) => m[1]).join("\n");
      assert.doesNotMatch(shown, /\bfree\b|\bPvt\b|\bLtd\b|cashfree|engagement|\blifecycle\b|\bSOW\b|\bportal\b|statement of work|\bRFC\b|thirteen|\b13\b|—|Stage \d/i, file);
    }
  });
});

describe("the old pages are gone", () => {
  it("nothing of them is left, and nothing leads there", () => {
    assert.ok(!existsSync("src/app/engagement"));
    for (const place of ["src/app/client/(workspace)/change-requests", "src/app/api/client/change-requests"]) assert.ok(!existsSync(place), place);
    assert.match(read("next.config.ts"), /source: '\/client\/change-requests', destination: '\/client\/projects'/);
    for (const file of SOURCES) assert.doesNotMatch(read(file), /["'`]\/engagement|change-requests|identity-correction|createPortal/, file);
    for (const file of ["src/components/layout/footer.tsx", "src/components/motion/initial-loader.tsx", "src/components/shared/client-widgets.tsx"]) {
      assert.doesNotMatch(read(file), /\/engagement/, file);
      assert.match(read(file), /"\/client"/, file);
    }
  });
  it("every page of a project asks who is there, and has no side menu", () => {
    for (const file of files("src/app/client/projects/[ref]").filter((f) => /(page|layout)\.tsx$/.test(f))) assert.match(read(file), /openProjectPage\(/, file);
    assert.ok(!existsSync("src/app/client/layout.tsx"), "the frame with the side menu belongs to the group (workspace)");
  });
});

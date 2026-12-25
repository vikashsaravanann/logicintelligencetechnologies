import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { clauseItems, sectionNumber, tableFirst } from "../../src/lib/agreements/clause-items";
import { ALL_AGREEMENTS, getExtendedAgreement } from "../../src/lib/agreements/extended-catalog";
import { founderConfirmation } from "../../src/lib/agreements/founder-agreement";
import { partyImageKind } from "../../src/lib/agreements/party-image";
import { computeAgreementSha256Hex } from "../../src/lib/agreements/tamper-hash";

const require = createRequire(import.meta.url);
require.cache[require.resolve("server-only")] = { id: "server-only", filename: "server-only", loaded: true, exports: {} } as never;
process.env.NEXT_PUBLIC_SUPABASE_URL ??= "http://localhost:54321";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= "test-anon-key-0000000000000000000000";
process.env.SUPABASE_SERVICE_ROLE_KEY ??= "test-service-key-00000000000000000000";
const { circlePicture } = require("../../src/lib/agreements/party-image-store") as typeof import("../../src/lib/agreements/party-image-store");

const ctx = { referenceCode: "DIG-FND-TEST", recipientName: "Asha Kumar", recipientEmail: "asha@example.com", recipientOrg: "Individual", recipientRole: "Founder", effectiveDate: "2026-12-25", compensationOrFee: "As set out in Section 15", customTerms: "" };
const source = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");

describe("the picture of the second party", () => {
  const kind = (agreement_type: string, agreement_category: string, recipient_org: string) => partyImageKind({ agreement_type, agreement_category, recipient_org });

  it("is a logo for a company and a photo for a person", () => {
    assert.equal(kind("sow-service-agreement", "client_commercial", "Kumar Mills"), "logo");
    assert.equal(kind("sow-service-agreement", "client_commercial", "Individual"), "photo");
    assert.equal(kind("contractor-msa", "contractor_partner", "Design Studio"), "logo");
    assert.equal(kind("full-time-employment", "staff_hr", "Kumar Mills"), "photo");
    assert.equal(kind("founder-ceo-agreement", "executive_leadership", "Logic Intelligence Technologies"), "photo");
  });

  it("is not asked for when the community's logo is on the agreement already", () => {
    assert.equal(kind("csc-technology-partner", "contractor_partner", "Coimbatore Startup Community"), null);
  });

  const picture = (width: number, height: number, colour: string) => {
    const canvas = createCanvas(width, height);
    const c = canvas.getContext("2d");
    c.fillStyle = colour;
    c.fillRect(0, 0, width, height);
    return canvas.toBuffer("image/png");
  };
  const pixels = async (png: Buffer) => {
    const image = await loadImage(png);
    const canvas = createCanvas(image.width, image.height);
    const c = canvas.getContext("2d");
    c.drawImage(image, 0, 0);
    return (x: number, y: number) => [...c.getImageData(Math.round(x * (image.width - 1)), Math.round(y * (image.height - 1)), 1, 1).data];
  };

  it("fills the circle with a photo", async () => {
    const at = await pixels(await circlePicture(picture(300, 200, "#0000ff"), "photo"));
    assert.deepEqual(at(0.5, 0.02).slice(0, 3), [0, 0, 255]);
    assert.equal(at(0, 0)[3], 0, "outside the circle it is transparent");
  });

  it("makes a logo small enough that the circle cuts nothing off", async () => {
    const at = await pixels(await circlePicture(picture(400, 400, "#ff0000"), "logo"));
    // The corners of the square artwork must still be visible inside the circle.
    assert.deepEqual(at(0.5 - 0.33, 0.5 - 0.33).slice(0, 3), [255, 0, 0]);
    assert.deepEqual(at(0.5, 0.03).slice(0, 3), [255, 255, 255]);
  });

  it("can be changed only by the signer, and only before signing", () => {
    const route = source("src/app/api/agreements/[token]/image/route.ts");
    assert.match(route, /signerGate\([^)]*recipient_email\) !== "ok"/);
    assert.match(route, /status === "signed"/);
  });
});

describe("the seal", () => {
  const base = { referenceCode: "R", agreementType: "t", effectiveDate: "2026-12-25", recipientEmail: "a@example.com" };
  const seal = (clause: object) => computeAgreementSha256Hex({ ...base, clauses: [{ id: "1", number: "01", title: "T", body: "B", ...clause }] });

  it("changes when a point or a table changes, not only the introduction", async () => {
    const original = await seal({ bullets: ["Pay ₹100."], table: { headers: ["A"], rows: [["1"]] } });
    assert.notEqual(original, await seal({ bullets: ["Pay ₹900."], table: { headers: ["A"], rows: [["1"]] } }));
    assert.notEqual(original, await seal({ bullets: ["Pay ₹100."], table: { headers: ["A"], rows: [["2"]] } }));
  });

  it("is made from the points when an agreement is signed", () => {
    assert.match(source("src/app/api/agreements/[token]/sign/route.ts"), /bullets: c\.bullets,\s+table: c\.table/);
  });
});

describe("the signing page", () => {
  it("shows a signature only when the server has saved it", () => {
    const page = source("src/components/agreements/AgreementSigning.tsx");
    assert.match(page, /if \(!res\.ok \|\| !answer\.ok\) throw/);
    assert.doesNotMatch(page, /setSigned|setCertificate/);
  });

  it("numbers sections and points as the PDF does", () => {
    assert.deepEqual(clauseItems({ number: "03", bullets: ["First.", "3.2 Second. Text"] }), ["3.1 First.".replace("3.1", "03.1"), "3.2 Second. Text"]);
    assert.equal(sectionNumber({ number: "03" }), "3");
    assert.equal(tableFirst({ body: "The steps are:" }), true);
    assert.equal(tableFirst({ body: "The steps are simple." }), false);
  });
});

describe("the Founder and CEO Agreement", () => {
  const def = getExtendedAgreement("founder-ceo-agreement")!;
  const clauses = def.roleSpecificClauses(ctx);
  const text = JSON.stringify(clauses);

  it("covers every subject a founder's agreement needs", () => {
    assert.ok(clauses.length >= 23, `${clauses.length} sections`);
    for (const subject of ["President", "Ownership", "Work Created", "Rights and Recognition", "Record of the Work", "Incorporation", "Transfer of the Business", "Share Capital", "Vesting", "Transfer of Shares", "Investors", "Board", "Pay", "Intellectual Property", "Confidentiality", "Data Protection", "Taxes", "Conflicts", "Liability", "Death", "Removal", "Disputes", "Signature"])
      assert.ok(clauses.some((c) => c.title.includes(subject)), subject);
    assert.match(clauses.at(-1)!.body, new RegExp(`all ${clauses.length} sections`));
    assert.doesNotMatch(text, /chairman|\{[a-zA-Z]+\}|__COUNT__/i);
  });

  it("points to the right sections", () => {
    const find = (title: string) => clauses.findIndex((c) => c.title.startsWith(title)) + 1;
    assert.ok(text.includes(`as set out in section ${find("Pay")}`) || text.includes(`transfer in Section ${find("Transfer of the Business")}`));
    assert.ok(text.includes(`Sections ${find("Incorporation")} and ${find("Transfer of the Business")}`));
    assert.ok(clauses[find("Transfer of the Business") - 1].bullets![3].startsWith(`${find("Transfer of the Business")}.4 Protection of the tax condition`));
  });

  it("says openly that a sole proprietorship and its owner are one person", () => {
    assert.match(text, /sole proprietorship and its owner are the same person/);
    assert.match(text, /Section 70\(1\)\(zf\) of the Income-tax Act, 2025/);
  });

  it("refers only to sections that exist", () => {
    // References to the agreement's own sections have no law behind them.
    for (const [, numbers] of text.matchAll(/Sections? ((?:\d+(?:\.\d+)?(?:, | and )?)+)(?! ?(?:\(|of the))/g))
      for (const n of numbers.match(/\d+(\.\d+)?/g) ?? []) if (Number.parseInt(n, 10) <= 40) assert.ok(Number.parseInt(n, 10) <= clauses.length, `Section ${n}`);
  });

  it("numbers every point after its own section", () => {
    clauses.forEach((clause, i) => clause.bullets?.forEach((item, k) => assert.ok(item.startsWith(`${i + 1}.${k + 1} `), `${clause.title}: ${item.slice(0, 40)}`)));
  });

  it("never creates a staff workspace for the owner", () => {
    assert.match(source("src/lib/workspaces/role-provisioning.ts"), /NON_ONBOARDING_AGREEMENT_TYPES[\s\S]*?"founder-ceo-agreement"/);
  });

  it("keeps the effective date apart from the day of signing", () => {
    const early = JSON.stringify(def.roleSpecificClauses({ ...ctx, effectiveDate: "2026-02-03" }));
    assert.match(early, /takes effect from 3 February 2026/);
    // Work that was created later must never be stated as a fact of the effective date.
    assert.doesNotMatch(early, /made on 3 February 2026|on the date of this Agreement/i);
    assert.match(early, /On the Date of Signature, the work of the Founder/);
  });

  it("puts private lines at their place and never keeps them in the public code", () => {
    const customTerms = "Record | He continued the work.\nSchedule A | Date of birth of the Founder | 1 January 2000\nSchedule C | Secret Product | An internal product\nA special rule.";
    const list = def.roleSpecificClauses({ ...ctx, customTerms });
    const by = (title: string) => list.find((c) => c.title.startsWith(title))!;
    assert.match(by("Work Created").bullets![0], /27 August 2026\. He continued the work\.$/);
    assert.ok(by("Schedule A").table!.rows.some((r) => r[0] === "Date of birth of the Founder" && r[1] === "1 January 2000"));
    assert.ok(by("Schedule C").table!.rows.some((r) => r[0] === "Secret Product"));
    assert.match(by("General Terms").bullets!.at(-1)!, /Special terms\. A special rule\.$/);
    assert.doesNotMatch(source("src/lib/agreements/founder-agreement.ts"), /voice ?shield|logic glance|age of majority|birth[^"]*\d{4}/i);
  });

  it("speaks of one person in two capacities, not of two parties", () => {
    assert.match(founderConfirmation(38, "he"), /^By signing, the Founder confirms that he has read all 38 sections and schedules, signs both personally and as sole proprietor/);
    assert.doesNotMatch(text, /Pvt\.?|Logic Intelligence Technologies,? (Private|Pvt)/);
    assert.match(text, /Section 71 of the Income-tax Act, 2025/);
  });

  it("is one of the templates", () => assert.ok(ALL_AGREEMENTS.includes(def)));
});

describe("the colours of the documents", () => {
  it("all text and the QR code are black, and the old ink blue is gone", () => {
    for (const file of ["src/lib/pdf/branded/document.ts", "src/lib/pdf/branded/blocks.ts", "src/lib/pdf/agreement-pdf.ts", "src/lib/pdf/quotation-pdf-generator.ts", "src/lib/pdf/proposal-pdf.ts"]) {
      const code = source(file);
      assert.doesNotMatch(code, /0b2a5b|\bNAVY\b|color: (?:SKY|WHITE)/, file);
    }
    assert.match(source("src/lib/pdf/agreement-pdf.ts"), /dark: "#000000"/);
    assert.match(source("src/lib/pdf/branded/document.ts"), /Logic Intelligence Technologies, Coimbatore, Tamil Nadu/);
  });
});

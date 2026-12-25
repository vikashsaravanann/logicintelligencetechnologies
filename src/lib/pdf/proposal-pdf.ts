import "server-only";
import type { AgreementChapter, ProposalDeliverable, ProposalPhase } from "@/lib/engagements/project-record";
import { BLACK, BrandedDocument, newDocument, SKY_FILL } from "./branded/document";
import { factBoxes, parties, sentence, signatures, SIGNATURE_BOX, subject, table, title } from "./branded/blocks";
import { fullDate } from "./branded/kit";

const COMPANY = "Logic Intelligence Technologies";

export interface DocumentClient {
  company: string;
  contact: string;
  email: string;
}

export interface PriceLines {
  rows: [label: string, value: string][];
  total: string;
  payments: [name: string, due: string, amount: string][];
}

export interface ProposalPdfInput {
  reference: string;
  projectTitle: string;
  issuedOn: string | null;
  validUntil?: string;
  timeline?: string;
  client: DocumentClient;
  paragraphs: string[];
  challenges?: string[];
  scope?: string[];
  deliverables: ProposalDeliverable[];
  phases?: ProposalPhase[];
  price: PriceLines | null;
  terms: string[];
  accepted?: { name: string; at: string } | null;
}

const day = (value: string | null | undefined) => (value && !Number.isNaN(Date.parse(value)) ? fullDate(value) : value || "");
const issuedBy = { label: "Issued by", name: COMPANY, lines: ["Vikash Saravanan, Founder & CEO", "Coimbatore, Tamil Nadu, India", "hello@logicintelligencetechnologies.in"] };

function priceSection(r: BrandedDocument, price: PriceLines) {
  r.heading("Price", 110);
  r.facts(price.rows, undefined, true);
  r.y += 6;
  r.ensure(40);
  r.box(43.1, r.y, 509.3, 30, { fill: SKY_FILL });
  r.text("TOTAL", 55, r.y + 18.5, { font: r.f.semi, size: 7.5, color: BLACK, spacing: 0.9 });
  r.right(price.total, 541, r.y + 20, { font: r.f.title, size: 12.5, color: BLACK });
  r.y += 36;
  if (!price.payments.length) return;
  r.heading("Payment schedule", 70);
  table(r, [{ title: "Payment", width: 30, bold: true }, { title: "When it is due", width: 50 }, { title: "Amount", width: 20, align: "right", bold: true }], price.payments);
}

/** A project proposal, built only from what LIT wrote for this client. */
export async function generateProposalPdf(input: ProposalPdfInput): Promise<Buffer> {
  const { doc, f, lit } = await newDocument(input);
  const r = new BrandedDocument(doc, f, lit, [], [COMPANY, input.client.company, input.client.contact].filter(Boolean));
  title(r, "Project Proposal", input.validUntil ? `Valid until ${day(input.validUntil)}` : undefined);
  parties(r, [{ label: "Prepared for", name: input.client.company || input.client.contact, lines: [input.client.company ? input.client.contact : "", input.client.email] }, issuedBy]);
  subject(r, "Project", input.projectTitle);
  factBoxes(r, [["Reference", input.reference], ["Date", day(input.issuedOn) || "Not issued yet"], ["Duration", input.timeline || "As per the plan"], ["Total", input.price?.total ?? "To be agreed"]]);

  const paragraphs = input.paragraphs.filter(Boolean);
  if (paragraphs.length) {
    r.heading("Summary", 30);
    paragraphs.forEach((p) => { r.y += 4; sentence(r, p); });
    r.y += 4;
  }
  const numbered = (name: string, items: string[] | undefined, no: number) => {
    if (!items?.length) return 0;
    r.heading(name, 30);
    items.forEach((item, i) => r.clause(r.layoutClause(`${no}.${i + 1} ${item}`)));
    return 1;
  };
  let no = 1;
  no += numbered("What you need", input.challenges, no);
  no += numbered("Scope of work", input.scope, no);
  if (input.deliverables.length) {
    r.heading("Deliverables", 60);
    table(r, [{ title: "No.", width: 8, bold: true }, { title: "Deliverable", width: 52, lead: true }, { title: "Accepted when", width: 40 }],
      input.deliverables.map((d) => [d.id, [d.title, d.description, d.format ? `Delivered as: ${d.format}` : ""].filter(Boolean).join("\n"), d.acceptance || "As described"]));
  }
  if (input.phases?.length) {
    r.heading("Plan", 60);
    table(r, [{ title: "Phase", width: 24, bold: true }, { title: "Work", width: 48, lead: true }, { title: "Condition", width: 28 }],
      input.phases.map((p) => [p.phase, [p.title, p.desc].filter(Boolean).join("\n"), p.gate || "-"]));
  }
  if (input.price) priceSection(r, input.price);
  numbered("Terms", input.terms, no);

  if (input.accepted) {
    r.heading("Acceptance", 50);
    r.facts([["Accepted by", input.accepted.name], ["Accepted on", day(input.accepted.at)]]);
  }
  r.footers(input.reference);
  doc.setTitle(`Proposal ${input.reference}`);
  doc.setAuthor(COMPANY);
  return Buffer.from(await doc.save());
}

export interface SowPdfInput {
  reference: string;
  projectTitle: string;
  client: DocumentClient;
  chapters: AgreementChapter[];
  total: string;
  signed: { name: string; title: string; at: string; digest: string } | null;
}

/** The statement of work with the same chapters as on the signing page. */
export async function generateSowPdf(input: SowPdfInput): Promise<Buffer> {
  const { doc, f, lit } = await newDocument(input);
  const r = new BrandedDocument(doc, f, lit, [], [COMPANY, input.client.company, input.client.contact].filter(Boolean));
  title(r, "Statement of Work");
  parties(r, [{ ...issuedBy, label: "First party" }, { label: "Second party", name: input.client.company || input.client.contact, lines: [input.client.company ? `Represented by ${input.client.contact}` : "", input.client.email] }]);
  subject(r, "Project", input.projectTitle);
  factBoxes(r, [["Reference", input.reference], ["Date", input.signed ? day(input.signed.at) : "On signing"], ["Total", input.total], ["Status", input.signed ? "Signed" : "Not signed yet"]]);
  for (const chapter of input.chapters) {
    const parts = chapter.body.split(/\n+/).filter((p) => p.trim()).map((p, i, all) => r.layoutClause(all.length > 1 ? `${chapter.num}.${i + 1} ${p.trim()}` : p.trim()));
    r.heading(`${chapter.num}. ${chapter.title}`, Math.min(parts[0]?.height ?? 20, 400));
    parts.forEach((part) => r.clause(part));
  }
  r.heading("Signatures", 40 + SIGNATURE_BOX);
  r.y += 4;
  signatures(r, [
    { party: COMPANY, name: "Vikash Saravanan", role: "Founder & CEO", date: input.signed ? day(input.signed.at) : "", hint: "Issued digitally by the company" },
    { party: input.client.company || input.client.contact, name: input.signed?.name ?? input.client.contact, role: input.signed?.title ?? "Authorised representative", date: input.signed ? day(input.signed.at) : "", ...(input.signed ? { signature: input.signed.name } : { hint: "Not signed yet" }) },
  ]);
  if (input.signed) {
    r.heading("Record of the electronic signature", 80);
    r.facts([["Signed by", [input.signed.name, input.signed.title].filter(Boolean).join(", ")], ["Signed in with", input.client.email], ["Time (UTC)", input.signed.at.slice(0, 19).replace("T", " ")], ["Digest (SHA-256)", input.signed.digest]]);
  }
  r.footers(input.reference);
  doc.setTitle(`Statement of Work ${input.reference}`);
  doc.setAuthor(COMPANY);
  return Buffer.from(await doc.save());
}

import "server-only";
import QRCode from "qrcode";
import type { AgreementClauseSection } from "@/lib/agreements/agreement-catalog";
import { clauseItems, sectionNumber, tableFirst } from "@/lib/agreements/clause-items";
import { BOTTOM, BrandedDocument, builtinLogo, newDocument } from "./branded/document";
import { certificate, factBoxes, parties, sentence, signatures, SIGNATURE_BOX, subject, table, title } from "./branded/blocks";
import { fullDate } from "./branded/kit";

const COMPANY = "Logic Intelligence Technologies";
const VERIFY = "https://www.logicintelligencetechnologies.in/verify";

export interface AgreementPdfInput {
  referenceCode: string;
  title: string;
  subtitle?: string;
  categoryLabel: string;
  effectiveDate: string;
  compensationOrFee: string;
  recipientName: string;
  recipientEmail: string;
  recipientOrg: string;
  recipientRole: string;
  issuedAt: string;
  clauses: AgreementClauseSection[];
  /** The Coimbatore Startup Community is the other party: its logo stands beside the company's. */
  withCscLogo?: boolean;
  /** The logo or photo that the second party added: a round PNG. It stands beside the company's logo on every page. */
  partyImage?: Buffer | null;
  /** The position of the person who represents the company. */
  companyRole?: string;
  /** The sentence above the signatures, when the usual one for two parties does not fit. */
  confirmation?: string;
  /** Names of the two sides, when one person signs in two capacities and there are no two parties. */
  sides?: [string, string];
  /** The words in the company's signature box. */
  issuedHint?: string;
  /** The name of the box for the money: "Fee", or "Pay" for leaders and employees. */
  payLabel?: string;
  signed?: { name: string; role: string; org: string; at: string; hash: string } | null;
}

const longDate = (value: string) => (/^\d{4}-\d{2}-\d{2}/.test(value) && !Number.isNaN(Date.parse(value)) ? fullDate(value) : value);

/** "25 December 2026, 10:30:05 am IST (2026-12-25 05:00:05 UTC)" */
function exactTime(iso: string): string {
  const time = new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true, timeZone: "Asia/Kolkata" });
  return `${fullDate(iso)}, ${time.replace(/\u202f/g, " ")} IST (${new Date(iso).toISOString().slice(0, 19).replace("T", " ")} UTC)`;
}

/** The PDF of a digital agreement, before or after signing. The clauses are exactly those on the signing page. */
export async function generateAgreementPdf(input: AgreementPdfInput): Promise<Buffer> {
  const { doc, f, lit } = await newDocument(input);
  const org = input.recipientOrg && input.recipientOrg !== "Individual" ? input.recipientOrg : "";
  const signed = input.signed ?? null;
  const companyRole = input.companyRole ?? "Founder & CEO";
  const names = [COMPANY, org, input.recipientName, signed?.name ?? ""].filter(Boolean);
  const partners = input.withCscLogo ? [await builtinLogo(doc, "csc")] : input.partyImage ? [{ image: await doc.embedPng(new Uint8Array(input.partyImage)), initials: "" }] : [];
  const r = new BrandedDocument(doc, f, lit, partners, names);

  title(r, input.title, input.subtitle);
  parties(r, [
    { label: input.sides?.[0] ?? "First party", name: COMPANY, lines: ["Represented by Vikash Saravanan", companyRole, "Coimbatore, Tamil Nadu, India"] },
    { label: input.sides?.[1] ?? "Second party", name: org || input.recipientName, lines: [org ? `Represented by ${input.recipientName}` : "", input.recipientRole, input.recipientEmail] },
  ]);
  subject(r, "Category", input.categoryLabel);
  factBoxes(r, [["Reference", input.referenceCode], ["Effective date", longDate(input.effectiveDate)], [input.payLabel ?? "Fee", input.compensationOrFee || "As per Schedule A"], ["Status", signed ? "Signed" : "Not Signed Yet"]]);

  for (const clause of input.clauses) {
    const body = r.layoutClause(clause.body);
    r.heading(`${sectionNumber(clause)}. ${clause.title}`, Math.min(body.height, 400));
    r.clause(body);
    const drawTable = () => {
      if (!clause.table) return;
      const { headers, rows } = clause.table;
      r.y += 6;
      const widths = headers.map((h, i) => Math.min(60, Math.max(h.length, ...rows.map((row) => (row[i] ?? "").length), 8)));
      table(r, headers.map((h, i) => ({ title: h, width: widths[i], bold: i === 0 })), rows);
    };
    if (tableFirst(clause)) drawTable();
    clauseItems(clause).forEach((item) => r.clause(r.layoutClause(item)));
    if (!tableFirst(clause)) drawTable();
  }

  r.heading("Signatures", 40 + SIGNATURE_BOX);
  sentence(r, input.confirmation ?? "By signing, each party confirms that it has read the entire agreement, is authorised to sign it, and agrees to be legally bound by it under Section 10A of the Information Technology Act, 2000 and the Indian Contract Act, 1872.");
  r.y += 9;
  signatures(r, [
    { party: COMPANY, name: "Vikash Saravanan", role: companyRole, date: fullDate(input.issuedAt), hint: input.issuedHint ?? "Issued digitally by the company" },
    {
      party: signed?.org && signed.org !== "Individual" ? signed.org : org || input.recipientName,
      name: signed?.name ?? input.recipientName,
      role: signed?.role ?? input.recipientRole,
      date: signed ? fullDate(signed.at) : "",
      ...(signed ? { signature: signed.name } : { hint: "Not signed yet" }),
    },
  ]);

  if (signed) {
    const qr = await doc.embedPng(new Uint8Array(await QRCode.toBuffer(`${VERIFY}?hash=${signed.hash}`, { margin: 0, width: 300, color: { dark: "#000000", light: "#ffffff" } })));
    r.heading("Certificate of Electronic Signature", 100);
    certificate(r, [
      ["Signed by", [signed.name, signed.role].filter(Boolean).join(", ")],
      ["Signed in with", input.recipientEmail],
      ["Date and time", exactTime(signed.at)],
      ["Acceptance", `All ${input.clauses.length} sections were accepted one by one before signing`],
      ["Seal (SHA-256)", signed.hash],
      ["Check the seal at", VERIFY.replace("https://", "")],
    ], qr);
  } else if (r.y + 16 <= BOTTOM) {
    // Only where there is room: one line must never open a page of its own.
    r.y += 5;
    sentence(r, `The certificate of the electronic signature and the SHA-256 seal are added here when ${input.sides ? input.sides[1].toLowerCase() : "the second party"} signs.`, true);
  }
  r.footers(input.referenceCode);
  doc.setTitle(`${input.title} ${input.referenceCode}`);
  doc.setAuthor(COMPANY);
  return Buffer.from(await doc.save());
}

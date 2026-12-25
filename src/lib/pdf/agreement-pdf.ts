import "server-only";
import QRCode from "qrcode";
import type { AgreementClauseSection } from "@/lib/agreements/agreement-catalog";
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
  const names = [COMPANY, org, input.recipientName, signed?.name ?? ""].filter(Boolean);
  const r = new BrandedDocument(doc, f, lit, input.withCscLogo ? [await builtinLogo(doc, "csc")] : [], names);

  title(r, input.title, input.subtitle);
  parties(r, [
    { label: "First party", name: COMPANY, lines: ["Represented by Vikash Saravanan", "Founder & CEO", "Coimbatore, Tamil Nadu, India"] },
    { label: "Second party", name: org || input.recipientName, lines: [org ? `Represented by ${input.recipientName}` : "", input.recipientRole, input.recipientEmail] },
  ]);
  subject(r, "Category", input.categoryLabel);
  factBoxes(r, [["Reference", input.referenceCode], ["Effective date", longDate(input.effectiveDate)], ["Fee", input.compensationOrFee || "As per Schedule A"], ["Status", signed ? "Signed" : "Not Signed Yet"]]);

  for (const clause of input.clauses) {
    const body = r.layoutClause(clause.body);
    r.heading(`${clause.number}. ${clause.title}`, Math.min(body.height, 400));
    r.clause(body);
    clause.bullets?.forEach((item, i) => r.clause(r.layoutClause(/^\d+(\.\d+)+\s/.test(item) ? item : `${clause.number.replace(/\D+$/, "")}.${i + 1} ${item}`)));
    if (clause.table) {
      r.y += 6;
      const widths = clause.table.headers.map((h, i) => Math.min(60, Math.max(h.length, ...clause.table!.rows.map((row) => (row[i] ?? "").length), 8)));
      table(r, clause.table.headers.map((h, i) => ({ title: h, width: widths[i], bold: i === 0 })), clause.table.rows);
    }
  }

  r.heading("Signatures", 40 + SIGNATURE_BOX);
  sentence(r, "By signing, each party confirms that it has read the entire agreement, is authorised to sign it, and agrees to be legally bound by it under Section 10A of the Information Technology Act, 2000 and the Indian Contract Act, 1872.");
  r.y += 9;
  signatures(r, [
    { party: COMPANY, name: "Vikash Saravanan", role: "Founder & CEO", date: fullDate(input.issuedAt), hint: "Issued digitally by the company" },
    {
      party: signed?.org && signed.org !== "Individual" ? signed.org : org || input.recipientName,
      name: signed?.name ?? input.recipientName,
      role: signed?.role ?? input.recipientRole,
      date: signed ? fullDate(signed.at) : "",
      ...(signed ? { signature: signed.name } : { hint: "Not signed yet" }),
    },
  ]);

  if (signed) {
    const qr = await doc.embedPng(new Uint8Array(await QRCode.toBuffer(`${VERIFY}?hash=${signed.hash}`, { margin: 0, width: 300, color: { dark: "#0b2a5b", light: "#ffffff" } })));
    r.heading("Certificate of Electronic Signature", 100);
    certificate(r, [
      ["Signed by", [signed.name, signed.role].filter(Boolean).join(", ")],
      ["Signed in with", input.recipientEmail],
      ["Date and time", exactTime(signed.at)],
      ["Acceptance", `All ${input.clauses.length} clauses were accepted one by one before signing`],
      ["Seal (SHA-256)", signed.hash],
      ["Check the seal at", VERIFY.replace("https://", "")],
    ], qr);
  } else if (r.y + 16 <= BOTTOM) {
    // Only where there is room: one line must never open a page of its own.
    r.y += 5;
    sentence(r, "The certificate of the electronic signature and the SHA-256 seal are added here when the second party signs.", true);
  }
  r.footers(input.referenceCode);
  doc.setTitle(`${input.title} ${input.referenceCode}`);
  doc.setAuthor(COMPANY);
  return Buffer.from(await doc.save());
}

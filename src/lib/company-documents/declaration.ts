import "server-only";
import { COMPANY } from "@/config/company";
import { fullDate } from "@/lib/pdf/branded/kit";
import { factBoxes, title } from "@/lib/pdf/branded/blocks";
import { addressee, companyDocument, dayCode, particulars, signBoxes, text } from "./parts";
import type { DocumentInput } from "./types";

const EFFECTIVE = "7 May 2026";

/** With the date of birth the day is named from which the proprietor may make contracts. Without it only the fact is stated. */
function capacity(born: string): string {
  const day = /^(\d{4})(-\d{2}-\d{2})$/.exec(born);
  const adult = day ? `I completed eighteen (18) years of age on ${fullDate(`${Number(day[1]) + 18}${day[2]}`)}` : "I have completed eighteen (18) years of age";
  return `${adult} and am competent to make contracts under the Indian Contract Act, 1872.`;
}

/** The proprietor declares for a bank or a partner that the business is his alone. */
export async function declarationPdf(input: DocumentInput, today: Date): Promise<Buffer> {
  const r = await companyDocument(input);
  const founder = COMPANY.founder.name;
  const born = text(input, "dateOfBirth");
  const street = text(input, "street");
  const reference = `LIT-DEC-${dayCode(today)}`;

  title(r, "Sole Proprietorship Declaration", "Declaration of Sole Ownership for Banks, Payment Gateways, Vendors, and Commercial Partners");
  factBoxes(r, [["Legal form", "Sole Proprietorship"], ["Effective date", EFFECTIVE], ["GST", "Not Registered"], ["Udyam", COMPANY.registration.msmeUdyamNumber]]);
  addressee(r, text(input, "addressedTo") || "Whomsoever It May Concern");

  r.heading("1. Particulars", 60);
  particulars(r, [
    ["Name of the Business", COMPANY.legalName],
    ["Legal form", "Sole Proprietorship (Proprietorship Concern)"],
    ["Sole proprietor", founder],
    ["Designation", "Proprietor, Founder & Chief Executive Officer"],
    ["Date of birth of the proprietor", /^\d{4}-\d{2}-\d{2}$/.test(born) ? fullDate(born) : ""],
    ["Udyam (MSME) registration", `${COMPANY.registration.msmeUdyamNumber} (${COMPANY.registration.enterpriseType}, major activity: ${COMPANY.registration.majorActivity})`],
    ["Date of commencement", EFFECTIVE],
    ["GST", "Not registered on the date of this declaration; the turnover is below the limit for registration"],
    ["Registered business address", street ? `${street}, ${COMPANY.address}` : COMPANY.address],
    ["Website", COMPANY.websiteUrl],
    ["Official email", COMPANY.email],
    ["Email of the proprietor", COMPANY.emails.vikash],
    ["Business phone", COMPANY.phone],
  ]);

  r.heading("2. Declaration", 60);
  for (const clause of [
    `2.1 Sole ownership. I, ${founder}, solemnly declare that I am the sole and absolute proprietor and the owner of 100% of ${COMPANY.legalName} ("Business"). No other person holds a partnership share or any other ownership interest in the Business, and no other person has the authority to bind it.`,
    `2.2 Capacity. ${capacity(born)}`,
    "2.3 Nature of the Business. The Business provides software engineering, custom web and mobile application development, artificial intelligence systems, business automation and technology consulting. Its services are delivered online.",
    `2.4 Bank and payment accounts. Current and business bank accounts and merchant accounts with payment gateways, including Cashfree Payments, may be opened and operated in the name of the Business. UPI, NEFT, RTGS, IMPS and SWIFT transactions, cheques and mandates are valid only under the signature of ${founder} as proprietor.`,
    "2.5 Liability. Under Indian law a sole proprietorship is not separate from its proprietor: the Business and I are one legal person. I am personally responsible for the obligations of the Business. This remains so until a company is incorporated and formally takes over the Business.",
    "2.6 Changes. I inform the receiver of this declaration in writing at once if I take in a partner, sell or close the Business, change its legal form, its name or its address, or if another fact in this declaration changes. Until the receiver has confirmed the change in writing, I remain responsible for all obligations.",
    "2.7 Responsibility for this declaration. The receiver may rely on this declaration. I make good any loss that the receiver has because a statement in it is wrong.",
  ]) r.clause(r.layoutClause(clause));

  r.heading("3. Details for the Bank or Partner", 150);
  particulars(r, [
    ["PAN of the proprietor", text(input, "pan").toUpperCase()],
    ["Complete door and street address", street, 1],
    ["Expected yearly turnover (if asked)", text(input, "turnover")],
    ["Other current accounts and loans of the Business (bank, branch) or \"none\"", text(input, "otherAccounts"), 2],
  ]);

  r.heading("4. Verification", 175);
  r.clause(r.layoutClause("4.1 Truth. I declare that the facts above are true and complete to the best of my knowledge and belief, and that nothing important has been left out."));
  r.y += 6;
  particulars(r, [["Place", "Coimbatore, Tamil Nadu"], ["Date", fullDate(today)]]);
  r.y += 10;
  signBoxes(r, [{ title: `For ${COMPANY.legalName}`, name: founder, role: "Proprietor" }, { title: "Stamp / Seal of the Proprietor", stamp: true }], 108);

  r.heading("5. Usually Attached", 60);
  for (const item of [
    "5.1 Business. Udyam Registration Certificate, and a second proof of the Business if the bank asks for two.",
    "5.2 Proprietor. Copy of the PAN card, of an identity and address proof, and a photograph.",
    "5.3 Address. Address Consent Letter (No Objection Certificate) of the owner of the premises with the latest electricity bill.",
  ]) r.clause(r.layoutClause(item));

  r.footers(reference);
  r.doc.setTitle(`Sole Proprietorship Declaration ${COMPANY.legalName}`);
  return Buffer.from(await r.doc.save());
}

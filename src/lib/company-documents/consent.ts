import "server-only";
import { COMPANY } from "@/config/company";
import { title } from "@/lib/pdf/branded/blocks";
import { addressee, checkboxes, companyDocument, dayCode, particulars, signBoxes, text } from "./parts";
import { ARRANGEMENTS, OWNERSHIP_PROOFS, type DocumentInput } from "./types";

/** The owner of the premises allows the business to use the address. It is a form: only the owner can fill it in and sign it. */
export async function consentPdf(input: DocumentInput, today: Date): Promise<Buffer> {
  const owner = text(input, "ownerName");
  const ownerFor = text(input, "ownerFor");
  const premises = text(input, "premises");
  const founder = COMPANY.founder.name;
  const r = await companyDocument(input, [owner, ownerFor]);

  title(r, "No Objection Certificate (Address Consent Letter)", "Consent for Use of Premises as Principal Place of Business");
  addressee(r, "Whomsoever It May Concern (Banks, Government Authorities, Payment Gateways & Business Partners)");

  r.heading("1. Owner of the Premises", 60);
  particulars(r, [
    ["Full name", owner],
    ["Signs for (company, trust or college)", ownerFor],
    ["Father's / spouse's name (private owner)", text(input, "ownerRelative")],
    ["Address of the owner", text(input, "ownerAddress"), 2],
    ["Contact number", text(input, "ownerPhone")],
    ["Email", text(input, "ownerEmail")],
    ["Relationship to the proprietor", text(input, "relationship")],
  ]);

  r.heading("2. Premises", 60);
  particulars(r, [["Complete address", premises, 1], ["Locality, city and PIN", COMPANY.address], ["Electricity service or property tax number", text(input, "serviceNumber")]]);
  checkboxes(r, "Proof of ownership attached", OWNERSHIP_PROOFS, Array.isArray(input.proofs) ? input.proofs : []);
  checkboxes(r, "Arrangement", ARRANGEMENTS, [text(input, "arrangement")]);

  particulars(r, [["To be attached", "Copy of the proof of ownership or the latest electricity bill (not older than two months), and a copy of an identity proof of the person who signs, signed by that person"]]);

  r.heading("3. Business", 60);
  particulars(r, [
    ["Name of the Business", COMPANY.legalName],
    ["Legal form", "Sole Proprietorship"],
    ["Proprietor", founder],
    ["Udyam (MSME) registration", `${COMPANY.registration.msmeUdyamNumber} (${COMPANY.registration.enterpriseType}, ${COMPANY.registration.majorActivity})`],
    ["Email and phone", `${COMPANY.email}  |  ${COMPANY.phone}`],
  ]);

  // The consent, the signatures and the list of attachments belong together on the second page.
  r.newPage();
  r.heading("4. Consent", 60);
  for (const clause of [
    `4.1 Ownership. I declare that I am the absolute and lawful owner of the premises in Section 2, or that I am authorised to sign for the owner named in Section 1.`,
    `4.2 No objection. I give my full and unconditional consent and have no objection that ${founder}, who carries on business under the name ${COMPANY.legalName} (${COMPANY.registration.msmeUdyamNumber}), uses the premises as the principal place of business, the registered address and the address for correspondence of the Business.`,
    "4.3 Use of the premises. The premises are used as the address and for the office work of the Business. Its services are delivered online, and customers do not visit the premises.",
    "4.4 Use of this certificate. This certificate and the attached proof may be used to open bank accounts, to update the Udyam (MSME) registration, for the identity checks of payment gateways, for registrations under the law, and for visits of banks or authorities that check the address.",
    "4.5 No transfer of rights. This consent only allows the use of the address and of the premises for the Business. It does not transfer the title, the ownership or any other right in the property, and it does not create a tenancy.",
    "4.6 Validity. This consent is valid until I withdraw it in writing. I give the proprietor at least thirty (30) days written notice before the withdrawal takes effect.",
  ]) r.clause(r.layoutClause(clause));

  r.heading("5. Signatures", 150);
  particulars(r, [["Place", "Coimbatore, Tamil Nadu"]]);
  r.y += 12;
  signBoxes(r, [
    { title: "Owner of the Premises", ...(owner ? { name: owner } : {}), ...(ownerFor ? { role: `For ${ownerFor}` } : {}), blanks: [...(owner ? [] : ["Name"]), "Date"] },
    { title: "Acknowledged by the Proprietor", name: founder, role: COMPANY.legalName, blanks: ["Date"] },
  ], 128);
  r.y += 10;
  signBoxes(r, [{ title: "Witness", blanks: ["Name", "Address", "Date"] }, { title: "Stamp / Seal of the Owner (if any)", stamp: true }], 142);

  r.footers(`LIT-NOC-${dayCode(today)}`);
  r.doc.setTitle(`Address Consent Letter ${COMPANY.legalName}`);
  return Buffer.from(await r.doc.save());
}

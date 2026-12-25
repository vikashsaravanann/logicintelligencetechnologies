/**
 * The documents about the company itself. Safe to import from any component.
 *
 * This code is public: private details (date of birth, PAN, door number, everything about the owner of the premises) are
 * typed in when a document is made. They are never written here, saved or logged. What is left empty is printed as a line.
 */
export const COMPANY_DOCUMENTS = {
  declaration: { title: "Sole Proprietorship Declaration", use: "For banks, payment gateways, vendors and partners. You sign it yourself.", filename: "LIT-Sole-Proprietorship-Declaration", founderOnly: true },
  consent: { title: "Address Consent Letter (NOC)", use: "The owner of the premises signs it. Banks and authorities ask for it.", filename: "LIT-Address-Consent-Letter", founderOnly: true },
  profile: { title: "Company Profile", use: "For clients, partners and institutions. Only public facts.", filename: "LIT-Company-Profile", founderOnly: false },
  brand: { title: "Brand Book", use: "How the company shows itself: names, logo, colours, fonts and wording. For designers and partners.", filename: "LIT-Brand-Book", founderOnly: false },
} as const;

export type CompanyDocumentKind = keyof typeof COMPANY_DOCUMENTS;
export const isCompanyDocument = (value: string): value is CompanyDocumentKind => Object.hasOwn(COMPANY_DOCUMENTS, value);

export interface DocumentField {
  name: string;
  label: string;
  hint?: string;
  type?: "text" | "date" | "tel" | "choice" | "choices";
  options?: readonly string[];
}

export const OWNERSHIP_PROOFS = ["Electricity bill (EB)", "Property tax receipt", "Sale deed / title deed", "Municipal khata / patta"] as const;
export const ARRANGEMENTS = ["Rent-free permission", "Rental or lease agreement"] as const;

/** What can be typed in before a document is made. Everything may stay empty. */
export const DOCUMENT_FIELDS: Record<CompanyDocumentKind, readonly DocumentField[]> = {
  declaration: [
    { name: "addressedTo", label: "Addressed to", hint: "Name of the bank or partner. Empty: To Whomsoever It May Concern" },
    { name: "dateOfBirth", label: "Date of birth of the proprietor", type: "date" },
    { name: "pan", label: "PAN of the proprietor", hint: "Not saved. Empty: a line to fill in by hand" },
    { name: "street", label: "Door number and street", hint: "Only if the bank asks for it" },
    { name: "turnover", label: "Expected yearly turnover", hint: "Only if the bank asks for it" },
    { name: "otherAccounts", label: "Other current accounts and loans of the business", hint: "Bank and branch, or: none" },
  ],
  consent: [
    { name: "ownerName", label: "Full name of the owner or of the person who signs" },
    { name: "ownerFor", label: "Signs for", hint: "Only when a company, trust or college owns the premises" },
    { name: "ownerRelative", label: "Name of father or spouse", hint: "Only for a private owner" },
    { name: "ownerAddress", label: "Address of the owner" },
    { name: "ownerPhone", label: "Phone number of the owner", type: "tel" },
    { name: "ownerEmail", label: "Email of the owner" },
    { name: "relationship", label: "Relationship to the proprietor", hint: "For example landlord, parent or institution" },
    { name: "premises", label: "Premises: door number, building, street, landmark" },
    { name: "serviceNumber", label: "Electricity service or property tax number" },
    { name: "proofs", label: "Proof of ownership that is attached", type: "choices", options: OWNERSHIP_PROOFS },
    { name: "arrangement", label: "Arrangement", type: "choice", options: ARRANGEMENTS },
  ],
  profile: [],
  brand: [],
};

export type DocumentInput = Record<string, string | string[] | undefined>;

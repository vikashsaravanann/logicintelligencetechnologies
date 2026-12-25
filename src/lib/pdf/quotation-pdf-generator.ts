import crypto from "crypto";
import { BrandedDocument, NAVY, newDocument, WHITE } from "./branded/document";
import { factBoxes, parties, sentence, subject, table, title } from "./branded/blocks";

// Verified LIT Corporate Credentials
export const LIT_QUOTATION_ISSUER = {
  legalEntity: "LOGIC INTELLIGENCE TECHNOLOGIES",
  msmeUdyamNumber: "UDYAM-TN-03-0345274",
  msmeCategory: "Micro Enterprise · Services",
  registeredAddress: "Eachanari, Coimbatore, Tamil Nadu 641021, India",
  officialEmail: "hello@logicintelligencetechnologies.in",
  officialWebsite: "https://www.logicintelligencetechnologies.in",
  founderSignatory: "Vikash Saravanan, Founder",
  unregisteredGstinNotice: "Not registered under GST. No GST is charged.",
  sacCode: "998315",
  sacDescription: "Information Technology & Software Services",
} as const;

export interface QuotationPdfLineItem {
  itemNumber: number;
  serviceCode: string;
  categoryName: string;
  title: string;
  scopeSummary: string;
  deliverables?: string[];
  unit: string;
  quantity: number;
  unitPricePaise: number;
  extendedAmountPaise: number;
  isIncludedNoCharge?: boolean;
}

export interface QuotationPdfData {
  quotationRef: string; // e.g. "LIT-QT-2026-0001"
  versionNumber: number; // e.g. 1
  dateIssued: string; // e.g. "October 15, 2026"
  validUntil: string; // e.g. "November 14, 2026"
  projectTitle: string;
  projectBrief?: string;
  timelineEstimate?: string; // e.g. "2 to 4 weeks"
  currency?: string; // "INR"

  issuer?: {
    legalName?: string;
    msmeUdyam?: string;
    msmeCategory?: string;
    registeredAddress?: string;
    officialEmail?: string;
    officialWebsite?: string;
    founderSignatory?: string;
    gstin?: string;
  };

  client: {
    companyName: string;
    contactName: string;
    contactEmail: string;
    contactPhone?: string;
    billingAddress?: string | string[];
    cityStatePin?: string;
  };

  items: QuotationPdfLineItem[];

  subtotalPaise: number;
  discountPaise: number;
  discountLabel?: string;
  taxPaise: number;
  taxLabel?: string;
  totalPayablePaise: number;

  milestone1Paise: number;
  milestone2Paise: number;

  terms?: string[];
  notes?: string;
}

export interface GeneratedQuotationPdfResult {
  buffer: Buffer;
  bytes: Uint8Array;
  sha256: string;
  pageCount: number;
}

/**
 * Format integer paise into Indian Currency string (INR)
 */
export function formatPaiseToINR(paise: number): string {
  const rupees = Number(paise || 0) / 100;
  return "₹" + rupees.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Convert numerical amount in paise to Indian Rupees words.
 */
export function paiseToIndianRupeesWords(paise: number): string {
  const num = Math.floor(Number(paise || 0) / 100);
  const decimalPart = Number(paise || 0) % 100;
  if (!num && !decimalPart) return "Rupees Zero Only";

  const units = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertTwoDigits(n: number): string {
    if (n < 20) return units[n];
    const unit = n % 10;
    return tens[Math.floor(n / 10)] + (unit > 0 ? "-" + units[unit] : "");
  }

  function convertThreeDigits(n: number): string {
    if (n === 0) return "";
    let str = "";
    if (Math.floor(n / 100) > 0) {
      str += units[Math.floor(n / 100)] + " Hundred";
      if (n % 100 > 0) str += " ";
    }
    if (n % 100 > 0) {
      str += convertTwoDigits(n % 100);
    }
    return str;
  }

  let remaining = num;
  const parts: string[] = [];

  const crores = Math.floor(remaining / 10000000);
  if (crores > 0) {
    parts.push(convertThreeDigits(crores) + " Crore");
    remaining %= 10000000;
  }

  const lakhs = Math.floor(remaining / 100000);
  if (lakhs > 0) {
    parts.push(convertTwoDigits(lakhs) + " Lakh");
    remaining %= 100000;
  }

  const thousands = Math.floor(remaining / 1000);
  if (thousands > 0) {
    parts.push(convertTwoDigits(thousands) + " Thousand");
    remaining %= 1000;
  }

  if (remaining > 0) {
    parts.push(convertThreeDigits(remaining));
  }

  let result = "Rupees " + parts.join(" ").trim();
  if (decimalPart > 0) {
    result += " and Paise " + convertTwoDigits(decimalPart);
  }
  return result.trim() + " Only";
}

const TAX_NOTE = "Not applicable: not registered for GST";

const DEFAULT_TERMS: ReadonlyArray<string> = [
  "Quotation Acceptance: Acceptance confirms the services, the deliverables and the price. It is not a payment.",
  "Scope: Only the services listed above are included. Cloud subscriptions, domains and other third-party costs are separate.",
  "Agreement: Work starts after both parties have signed the digital agreement.",
  "Payments: Both payments are made online through Cashfree and confirmed automatically. The invoice and the receipt come by email.",
];

/** The quotation as a PDF, in the design of the company's agreements. */
export async function generateQuotationPdf(data: QuotationPdfData): Promise<GeneratedQuotationPdfResult> {
  const { doc, f, lit } = await newDocument(data);
  const issuer = { ...LIT_QUOTATION_ISSUER, ...data.issuer };
  const r = new BrandedDocument(doc, f, lit, [], ["Logic Intelligence Technologies", data.client.companyName, data.client.contactName].filter(Boolean));

  title(r, "Project Quotation", `Version ${data.versionNumber}`);
  parties(r, [
    { label: "Prepared for", name: data.client.companyName || data.client.contactName, lines: [data.client.companyName ? data.client.contactName : "", data.client.contactEmail, data.client.contactPhone ?? "", ...[data.client.billingAddress ?? []].flat(), data.client.cityStatePin ?? ""] },
    { label: "Issued by", name: "Logic Intelligence Technologies", lines: [`MSME Udyam: ${issuer.msmeUdyam ?? issuer.msmeUdyamNumber}`, issuer.registeredAddress, issuer.officialEmail] },
  ]);
  subject(r, "Project", data.projectTitle);
  factBoxes(r, [["Reference", data.quotationRef], ["Issue date", data.dateIssued], ["Valid until", data.validUntil], ["Total", formatPaiseToINR(data.totalPayablePaise)]]);

  if (data.projectBrief?.trim()) {
    r.heading("About the project", 24);
    r.y += 3;
    sentence(r, data.projectBrief.trim());
  }
  r.heading("Services and prices", 60);
  table(
    r,
    [{ title: "No.", width: 5 }, { title: "Service and scope", width: 58, lead: true }, { title: "Quantity", width: 9, align: "right" }, { title: "Rate", width: 14, align: "right" }, { title: "Amount", width: 14, align: "right", bold: true }],
    data.items.map((item, i) => [
      String(item.itemNumber || i + 1),
      [`${item.serviceCode ? `${item.serviceCode}  ` : ""}${item.title}`, item.scopeSummary, item.deliverables?.length ? `Includes: ${item.deliverables.join(", ")}` : ""].filter(Boolean).join("\n"),
      String(item.quantity || 1),
      item.isIncludedNoCharge ? "Included" : formatPaiseToINR(item.unitPricePaise),
      item.isIncludedNoCharge ? "Included" : formatPaiseToINR(item.extendedAmountPaise),
    ]),
  );

  const sums: [string, string][] = [["Subtotal", formatPaiseToINR(data.subtotalPaise)]];
  if (data.discountPaise > 0) sums.push([`Discount (${(data.discountLabel || "approved").trim()})`, `- ${formatPaiseToINR(data.discountPaise)}`]);
  sums.push(data.taxPaise > 0 ? [data.taxLabel || "GST", formatPaiseToINR(data.taxPaise)] : ["GST", TAX_NOTE]);
  r.ensure(sums.length * 16 + 60);
  r.facts(sums, undefined, true);
  r.y += 6;
  r.box(43.1, r.y, 509.3, 30, { fill: NAVY });
  r.text("TOTAL PAYABLE", 55, r.y + 18.5, { font: f.semi, size: 7.5, color: WHITE, spacing: 0.9 });
  r.right(formatPaiseToINR(data.totalPayablePaise), 541, r.y + 20, { font: f.title, size: 12.5, color: WHITE });
  r.y += 36;
  sentence(r, `In words: ${paiseToIndianRupeesWords(data.totalPayablePaise)}`, true);

  r.heading("Payment schedule", 70);
  table(
    r,
    [{ title: "Payment", width: 30, bold: true }, { title: "When it is due", width: 50 }, { title: "Amount", width: 20, align: "right", bold: true }],
    [
      ["First payment (50%)", "After the agreement is signed and before the work starts", formatPaiseToINR(data.milestone1Paise)],
      ["Second payment (50%)", "After you accept the delivery and before the final handover", formatPaiseToINR(data.milestone2Paise)],
    ],
  );
  if (data.timelineEstimate) sentence(r, `Estimated duration: ${data.timelineEstimate}`);

  r.heading("Terms", 40);
  const terms = data.terms?.length ? data.terms : DEFAULT_TERMS;
  terms.forEach((term, i) => r.clause(r.layoutClause(`1.${i + 1} ${term.replace(/^\d+[.)]\s*/, "")}`)));
  if (data.notes?.trim()) {
    r.heading("Notes", 24);
    r.y += 3;
    sentence(r, data.notes.trim());
  }
  r.footers(data.quotationRef);
  doc.setTitle(`Quotation ${data.quotationRef}`);
  doc.setAuthor("Logic Intelligence Technologies");
  const bytes = await doc.save();
  return { buffer: Buffer.from(bytes), bytes, sha256: crypto.createHash("sha256").update(bytes).digest("hex"), pageCount: doc.getPageCount() };
}

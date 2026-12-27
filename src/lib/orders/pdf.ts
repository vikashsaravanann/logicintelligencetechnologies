import "server-only";
import { formatPaise } from "@/config/catalog";
import { generateQuotationPdf } from "@/lib/pdf";
import { REPAIR_TERMS } from "@/config/website-intake";
import { howToPay, price, type ServiceOrder } from "./rules";

const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
export const pdfName = (o: Pick<ServiceOrder, "number">) => `Quotation-${o.number}.pdf`;

/** The quotation for a repair as a PDF: the same facts, price and rules as on the page. */
export async function orderPdf(o: ServiceOrder): Promise<Buffer> {
  const from = new Date(o.sent_at ?? o.created_at), rest = o.total_paise - o.first_paise, wrong = o.facts.find(([k]) => k === "What is wrong");
  const { buffer } = await generateQuotationPdf({
    heading: "Quotation", quotationRef: o.number, versionNumber: 1, dateIssued: day(from), validUntil: day(new Date(from.getTime() + 30 * 86_400_000)), projectTitle: o.title,
    projectBrief: wrong ? [wrong[1], wrong[2]].filter(Boolean).join(". ").replace(/\.\./g, ".") : undefined, timelineEstimate: o.duration ? `${o.duration}. The time starts when we have access to your website.` : undefined,
    client: { companyName: o.company_name ?? "", contactName: o.customer_name, contactEmail: o.customer_email ?? "", contactPhone: o.customer_phone ?? undefined, billingAddress: o.billing.address, cityStatePin: [o.billing.city, o.billing.state, o.billing.postalCode].filter(Boolean).join(", ") || undefined },
    items: [{ itemNumber: 1, serviceCode: "", categoryName: "Website repair", title: o.work, scopeSummary: o.steps.join(" "), unit: "project", quantity: 1, unitPricePaise: o.total_paise, extendedAmountPaise: o.total_paise }],
    subtotalPaise: o.total_paise, discountPaise: 0, taxPaise: 0, totalPayablePaise: o.total_paise, milestone1Paise: o.first_paise, milestone2Paise: rest,
    payments: o.first_paise ? [["First half", "Before the start", o.first_paise], ["Second half", "When everything works", rest]] : [["Full amount", "When the repair works, not before", o.total_paise]],
    terms: ["This quotation is valid until the date shown on it.", howToPay(o), "The price includes everything that is listed here. Nothing is added later.", "You invite us to your website, or give us the name of the person who looks after it. We never ask for a password. The time starts when we have access.", ...REPAIR_TERMS.map((t) => t.text), "The invoice and the receipt come by email after each payment."],
    notes: o.price_text ? `Your price is ${price(o)}. The amount in rupees (${formatPaise(o.total_paise)}) is only for our books.` : undefined,
  });
  return buffer;
}

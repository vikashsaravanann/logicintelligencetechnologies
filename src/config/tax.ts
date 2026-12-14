/**
 * GST switch for Logic Intelligence Technologies.
 *
 * LIT is not registered under GST yet (registration expected in late 2027).
 * An unregistered business may not charge GST or issue tax invoices, so while
 * COMPANY.registration.gstin is null:
 *   - no GST is added to any price,
 *   - invoices are titled "Invoice", not "Tax Invoice".
 *
 * When LIT registers, set COMPANY.registration.gstin in src/config/company.ts.
 * Every price, checkout, invoice and quotation then adds 18% GST automatically.
 */
import { COMPANY } from "./company";

const gstin: string | null = COMPANY.registration.gstin;

export const GST_REGISTERED: boolean = Boolean(gstin);
export const GSTIN: string | null = gstin;
export const GST_RATE_BPS: number = GST_REGISTERED ? 1800 : 0;

/** Short note shown next to a price. */
export const GST_PRICE_NOTE: string = GST_REGISTERED ? "+ 18% GST" : "No GST charged";

/** Sentence for checkout, invoices and policies. */
export const GST_STATUS_NOTE: string = GST_REGISTERED
  ? `GSTIN ${gstin}. Prices exclude 18% GST, which is added at checkout.`
  : "Logic Intelligence Technologies is not registered under GST yet, so no GST is charged.";

export const INVOICE_TITLE: string = GST_REGISTERED ? "Tax Invoice" : "Invoice";

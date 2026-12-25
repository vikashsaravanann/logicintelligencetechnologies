import { z } from "zod";
import { GST_RATE_BPS, GST_REGISTERED } from "@/config/tax";
import type { TaxInvoiceData } from "@/lib/pdf/invoice-receipt-generator";

/** One line of an invoice that the founder writes by hand. Money is in whole paise. */
export interface ManualInvoiceItem {
  description: string;
  quantity: number;
  unitPaise: number;
}

export const manualInvoiceItems = z
  .array(
    z.object({
      description: z.string().trim().min(1).max(200),
      quantity: z.number().finite().positive().max(100_000),
      unitPaise: z.number().int().min(0).max(1_000_000_000),
    }),
  )
  .min(1)
  .max(20);

export const lineTotalPaise = (item: ManualInvoiceItem) => Math.round(item.quantity * item.unitPaise);

/** The sums of an invoice. GST is added only while the company is registered for it. */
export function manualInvoiceTotals(items: ManualInvoiceItem[]): { subtotalPaise: number; gstPaise: number; totalPaise: number } {
  const subtotalPaise = items.reduce((sum, item) => sum + lineTotalPaise(item), 0);
  const gstPaise = Math.round((subtotalPaise * GST_RATE_BPS) / 10_000);
  return { subtotalPaise, gstPaise, totalPaise: subtotalPaise + gstPaise };
}

export interface ManualInvoiceRow {
  id: string;
  invoice_code: string | null;
  client_name: string | null;
  client_email: string | null;
  amount: number | string | null;
  description: string | null;
  status: string | null;
  due_date: string | null;
  created_at: string;
  line_items?: unknown;
}

const day = (value: string | null | undefined) =>
  value && !Number.isNaN(Date.parse(value))
    ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })
    : "On receipt";

/** What the invoice PDF prints for a row of the `invoices` table. Older rows have no lines, only a description. */
export function manualInvoiceData(row: ManualInvoiceRow): TaxInvoiceData {
  const totalPaise = Math.round(Number(row.amount || 0) * 100);
  const saved = manualInvoiceItems.safeParse(row.line_items);
  const matches = saved.success && manualInvoiceTotals(saved.data).totalPaise === totalPaise;
  const subtotalPaise = matches
    ? manualInvoiceTotals(saved.data!).subtotalPaise
    : GST_REGISTERED
      ? Math.round((totalPaise * 10_000) / (10_000 + GST_RATE_BPS))
      : totalPaise;
  const taxPaise = totalPaise - subtotalPaise;
  const cgstPaise = Math.floor(taxPaise / 2);
  const rate = GST_RATE_BPS / 100;
  const name = row.description || "Information Technology & Software Services";
  const paid = row.status?.toLowerCase() === "paid";
  return {
    invoiceNumber: row.invoice_code || `LIT-INV-${row.id.slice(0, 8).toUpperCase()}`,
    dateIssued: day(row.created_at),
    dueDate: day(row.due_date),
    placeOfSupply: "Tamil Nadu (Code 33)",
    milestoneRef: name,
    client: { legalName: row.client_name || "Client", billingAddress: [], email: row.client_email || "" },
    items: matches
      ? saved.data!.map((item) => ({ description: item.description, quantity: item.quantity, unitPrice: item.unitPaise / 100, taxRatePercent: rate, amount: lineTotalPaise(item) / 100 }))
      : [{ description: name, quantity: 1, unitPrice: subtotalPaise / 100, taxRatePercent: rate, amount: subtotalPaise / 100 }],
    taxType: GST_REGISTERED ? "INTRA_STATE" : "EXEMPT",
    subtotal: subtotalPaise / 100,
    cgstAmount: cgstPaise / 100,
    sgstAmount: (taxPaise - cgstPaise) / 100,
    totalTaxAmount: taxPaise / 100,
    totalPayable: totalPaise / 100,
    status: paid ? "paid" : "pending",
    amountDue: paid ? 0 : totalPaise / 100,
  };
}

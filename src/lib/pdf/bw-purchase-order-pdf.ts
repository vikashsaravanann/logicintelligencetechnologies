/**
 * 100% Pure Black & White Monochrome Purchase Order PDF Generator (pdf-lib)
 * Zero chromatic ink (#000000 ink on #FFFFFF paper, integer minor-unit precision).
 */

import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import {
  computeInvoiceTotalsMinor,
  computeLineAmountMinor,
  formatMinorCurrency,
  sanitizeWinAnsi,
  type TaxSupplyType,
} from '../money/integer-currency';

export interface BwPurchaseOrderLineItem {
  sku: string;
  description: string;
  quantity: number;
  unitPriceMinor: number;
  taxRatePercent?: number;
}

export interface BwPurchaseOrderInput {
  poNumber: string;
  poDate: string;
  expectedDeliveryDate: string;
  buyerName: string;
  buyerDeliveryAddress: string;
  vendorName: string;
  vendorGstin?: string;
  paymentTerms?: string;
  currency?: 'INR' | 'USD';
  supplyType?: TaxSupplyType;
  items: BwPurchaseOrderLineItem[];
}

export async function generateBwPurchaseOrderPdf(input: BwPurchaseOrderInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Purchase Order ${input.poNumber}`);
  doc.setAuthor(sanitizeWinAnsi(input.buyerName));

  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const black = rgb(0, 0, 0);
  const charcoal = rgb(0.24, 0.24, 0.24);
  const hairline = rgb(0.8, 0.8, 0.8);
  const zebra = rgb(0.96, 0.96, 0.96);
  const white = rgb(1, 1, 1);

  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  const page = doc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - 44;

  const drawTextSafe = (t: string, x: number, ypos: number, size: number, f = fontRegular, c = black) => {
    page.drawText(sanitizeWinAnsi(t), { x, y: ypos, size, font: f, color: c });
  };

  drawTextSafe('PURCHASE ORDER', margin, y, 18, fontBold, black);
  drawTextSafe(
    `PO #: ${input.poNumber}  |  Order Date: ${input.poDate}  |  Delivery By: ${input.expectedDeliveryDate}`,
    margin,
    y - 16,
    8.5,
    fontRegular,
    charcoal
  );
  y -= 34;

  page.drawLine({ start: { x: margin, y }, end: { x: pageWidth - margin, y }, thickness: 1, color: black });
  y -= 16;

  drawTextSafe(`Buyer / Ship To: ${input.buyerName}`, margin, y, 9.5, fontBold, black);
  drawTextSafe(`Vendor: ${input.vendorName}`, margin + contentWidth / 2, y, 9.5, fontBold, black);
  y -= 13;
  drawTextSafe(input.buyerDeliveryAddress, margin, y, 8.5, fontRegular, charcoal);
  drawTextSafe(`Vendor GSTIN: ${input.vendorGstin || 'N/A'}`, margin + contentWidth / 2, y, 8.5, fontRegular, charcoal);
  y -= 14;
  drawTextSafe(`Payment Terms: ${input.paymentTerms || 'Net 30 Days'}`, margin, y, 8.5, fontRegular, charcoal);
  y -= 20;

  page.drawRectangle({ x: margin, y: y - 16, width: contentWidth, height: 18, color: black });
  drawTextSafe('SKU / Item Description', margin + 6, y - 11, 8.5, fontBold, white);
  drawTextSafe('Qty', margin + 310, y - 11, 8.5, fontBold, white);
  drawTextSafe('Unit Cost', margin + 365, y - 11, 8.5, fontBold, white);
  drawTextSafe('Line Total', margin + 455, y - 11, 8.5, fontBold, white);
  y -= 20;

  const currency = input.currency ?? 'INR';
  input.items.forEach((item, idx) => {
    if (idx % 2 === 1) {
      page.drawRectangle({ x: margin, y: y - 14, width: contentWidth, height: 16, color: zebra });
    }
    const lineMinor = computeLineAmountMinor(item.quantity, item.unitPriceMinor);
    drawTextSafe(`[${item.sku}] ${item.description}`, margin + 6, y - 10, 8.5, fontRegular, black);
    drawTextSafe(String(item.quantity), margin + 310, y - 10, 8.5, fontRegular, black);
    drawTextSafe(formatMinorCurrency(item.unitPriceMinor, currency), margin + 365, y - 10, 8.5, fontRegular, black);
    drawTextSafe(formatMinorCurrency(lineMinor, currency), margin + 455, y - 10, 8.5, fontBold, black);
    y -= 18;
  });

  const totals = computeInvoiceTotalsMinor(input.items, input.supplyType ?? 'INTRA_STATE', 18, true);
  y -= 8;
  page.drawLine({ start: { x: margin, y }, end: { x: pageWidth - margin, y }, thickness: 0.75, color: hairline });
  y -= 16;

  drawTextSafe(`Subtotal: ${formatMinorCurrency(totals.subtotalMinor, currency)}`, margin + 315, y, 9, fontRegular, charcoal);
  y -= 14;
  drawTextSafe(`Estimated Tax: ${formatMinorCurrency(totals.totalTaxMinor, currency)}`, margin + 315, y, 9, fontRegular, charcoal);
  y -= 14;
  drawTextSafe(`Authorized PO Total: ${formatMinorCurrency(totals.grandTotalMinor, currency)}`, margin + 315, y, 11, fontBold, black);
  y -= 36;
  page.drawLine({ start: { x: margin, y }, end: { x: margin + 170, y }, thickness: 0.75, color: black });
  drawTextSafe('Authorized Procurement Signature', margin, y - 12, 8, fontRegular, charcoal);

  return doc.save();
}

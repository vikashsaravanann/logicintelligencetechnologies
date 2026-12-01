/**
 * 100% Pure Black & White Monochrome GST Credit Note / Debit Note PDF Generator (pdf-lib)
 * Zero chromatic ink (#000000 primary ink on #FFFFFF paper, grayscale rules only).
 */

import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import {
  computeInvoiceTotalsMinor,
  computeLineAmountMinor,
  formatMinorCurrency,
  minorUnitsToIndianRupeesWords,
  sanitizeWinAnsi,
  type TaxSupplyType,
} from '../money/integer-currency';

export type AdjustmentNoteKind = 'CREDIT_NOTE' | 'DEBIT_NOTE';

export interface BwAdjustmentLineItem {
  description: string;
  hsnSacCode: string;
  quantity: number;
  unitPriceMinor: number;
  taxRatePercent?: number;
}

export interface BwAdjustmentNoteInput {
  noteType: AdjustmentNoteKind;
  noteNumber: string;
  issueDate: string;
  originalInvoiceNumber: string;
  originalInvoiceDate: string;
  reasonCode: 'SALES_RETURN' | 'POST_SALE_DISCOUNT' | 'RATE_REVISION' | 'DEFICIENCY_IN_SERVICE';
  reasonNotes?: string;
  supplyType?: TaxSupplyType;
  currency?: 'INR' | 'USD';
  issuerName: string;
  issuerGstin?: string;
  recipientName: string;
  recipientGstin?: string;
  items: BwAdjustmentLineItem[];
}

export async function generateBwAdjustmentNotePdf(input: BwAdjustmentNoteInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(input.noteType === 'CREDIT_NOTE' ? 'GST Credit Note' : 'GST Debit Note');
  doc.setAuthor(sanitizeWinAnsi(input.issuerName));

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

  const title = input.noteType === 'CREDIT_NOTE' ? 'TAX CREDIT NOTE' : 'TAX DEBIT NOTE';
  drawTextSafe(title, margin, y, 18, fontBold, black);
  drawTextSafe(
    `Note No: ${input.noteNumber}  |  Issued: ${input.issueDate}  |  Orig Inv: ${input.originalInvoiceNumber} (${input.originalInvoiceDate})`,
    margin,
    y - 16,
    8.5,
    fontRegular,
    charcoal
  );
  y -= 34;

  page.drawLine({ start: { x: margin, y }, end: { x: pageWidth - margin, y }, thickness: 1, color: black });
  y -= 16;

  drawTextSafe(`Issuer: ${input.issuerName}`, margin, y, 9.5, fontBold, black);
  drawTextSafe(`Recipient: ${input.recipientName}`, margin + contentWidth / 2, y, 9.5, fontBold, black);
  y -= 13;
  drawTextSafe(`GSTIN: ${input.issuerGstin || 'N/A'}`, margin, y, 8.5, fontRegular, charcoal);
  drawTextSafe(`GSTIN: ${input.recipientGstin || 'N/A'}`, margin + contentWidth / 2, y, 8.5, fontRegular, charcoal);
  y -= 16;
  drawTextSafe(`Reason: ${input.reasonCode}${input.reasonNotes ? ` — ${input.reasonNotes}` : ''}`, margin, y, 8.5, fontRegular, charcoal);
  y -= 20;

  page.drawRectangle({ x: margin, y: y - 16, width: contentWidth, height: 18, color: black });
  drawTextSafe('Description & HSN/SAC', margin + 6, y - 11, 8.5, fontBold, white);
  drawTextSafe('Qty', margin + 300, y - 11, 8.5, fontBold, white);
  drawTextSafe('Rate', margin + 355, y - 11, 8.5, fontBold, white);
  drawTextSafe('Tax %', margin + 420, y - 11, 8.5, fontBold, white);
  drawTextSafe('Amount', margin + 465, y - 11, 8.5, fontBold, white);
  y -= 20;

  const currency = input.currency ?? 'INR';
  input.items.forEach((item, idx) => {
    if (idx % 2 === 1) {
      page.drawRectangle({ x: margin, y: y - 14, width: contentWidth, height: 16, color: zebra });
    }
    const lineMinor = computeLineAmountMinor(item.quantity, item.unitPriceMinor);
    drawTextSafe(`${item.description} (${item.hsnSacCode})`, margin + 6, y - 10, 8.5, fontRegular, black);
    drawTextSafe(String(item.quantity), margin + 300, y - 10, 8.5, fontRegular, black);
    drawTextSafe(formatMinorCurrency(item.unitPriceMinor, currency), margin + 355, y - 10, 8.5, fontRegular, black);
    drawTextSafe(`${item.taxRatePercent ?? 18}%`, margin + 420, y - 10, 8.5, fontRegular, black);
    drawTextSafe(formatMinorCurrency(lineMinor, currency), margin + 465, y - 10, 8.5, fontBold, black);
    y -= 18;
  });

  const breakdown = computeInvoiceTotalsMinor(input.items, input.supplyType ?? 'INTRA_STATE', 18, true);
  y -= 8;
  page.drawLine({ start: { x: margin, y }, end: { x: pageWidth - margin, y }, thickness: 0.75, color: hairline });
  y -= 16;

  drawTextSafe(`Taxable Adjustment: ${formatMinorCurrency(breakdown.subtotalMinor, currency)}`, margin + 280, y, 9, fontRegular, charcoal);
  y -= 14;
  if (breakdown.igstMinor > 0) {
    drawTextSafe(`IGST Adjustment: ${formatMinorCurrency(breakdown.igstMinor, currency)}`, margin + 280, y, 9, fontRegular, charcoal);
    y -= 14;
  } else if (breakdown.totalTaxMinor > 0) {
    drawTextSafe(
      `CGST ${formatMinorCurrency(breakdown.cgstMinor, currency)} + SGST ${formatMinorCurrency(breakdown.sgstMinor, currency)}`,
      margin + 280,
      y,
      9,
      fontRegular,
      charcoal
    );
    y -= 14;
  }

  drawTextSafe(`Net Note Value: ${formatMinorCurrency(breakdown.grandTotalMinor, currency)}`, margin + 280, y, 11, fontBold, black);
  y -= 20;
  if (currency === 'INR') {
    drawTextSafe(`Amount in Words: ${minorUnitsToIndianRupeesWords(breakdown.grandTotalMinor)}`, margin, y, 8.5, fontRegular, charcoal);
  }

  return doc.save();
}

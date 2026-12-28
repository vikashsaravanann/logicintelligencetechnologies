import type { PriceLines } from '@/lib/pdf/proposal-pdf';
import { GST_REGISTERED, GST_STATUS_NOTE } from '@/config/tax';
import type { FinancialBreakdown } from './financials';

export const PROPOSAL_TERMS = [
  'Acceptance: Accepting this proposal confirms the scope and the price. The agreement that follows contains the full terms.',
  'Payments: Both payments are made by online payment and confirmed automatically. The invoice and the receipt come by email.',
  'Warranty: Defects in the delivered work are corrected without charge for 30 days after the handover.',
  'Changes: Work outside this scope needs a written change request with its own price and schedule.',
];

export function priceLines(price: FinancialBreakdown): PriceLines | null {
  if (!price.isPriced) return null;
  const rows: [string, string][] = [['Subtotal', price.subtotalFormatted]];
  if (price.discountAmount > 0) rows.push(['Discount', `- ${price.discountFormatted}`]);
  rows.push(['GST', GST_REGISTERED && price.gstAmount > 0 ? price.gstFormatted : GST_STATUS_NOTE]);
  return {
    rows,
    total: price.totalFormatted,
    payments: [
      ['First payment (50%)', 'After the agreement is signed and before the work starts', price.depositFormatted],
      ['Second payment (50%)', 'After you accept the delivery and before the handover', price.settlementFormatted],
    ],
  };
}

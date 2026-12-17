import { GST_REGISTERED } from "../src/config/tax";
import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import {
  EmailContent,
  EmailGreeting,
  EmailTitle,
  EmailBody,
  EmailInfoGrid,
  EmailInfoRow,
} from "./components/email-content";

export interface OrderPaidEmailProps {
  recipientName?: string;
  orderReference?: string;
  itemName?: string;
  subtotal?: string;
  gst?: string;
  amountPaid?: string;
  paymentDate?: string;
  paymentReference?: string;
  invoiceNumber?: string;
  receiptNumber?: string;
  /** What happens next, in one or two plain sentences. */
  nextSteps?: string;
  actionLabel?: string;
  actionUrl?: string;
}

/** Sent to the client after Cashfree confirms an online payment. Invoice + receipt are attached. */
export default function OrderPaidEmail({
  recipientName = "there",
  orderReference = "LIT-ORD-20261213-ABCD1234",
  itemName = "Paid Consultation",
  subtotal = "₹41.53",
  gst = "₹7.47",
  amountPaid = "₹49.00",
  paymentDate = "13 December 2026",
  paymentReference = "Cashfree payment ID",
  invoiceNumber = "LIT-INV-2026-ABC123",
  receiptNumber = "LIT-REC-2026-ABC123",
  nextSteps = "Our team will contact you within one business day to begin.",
  actionLabel,
  actionUrl,
}: OrderPaidEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="payment"
      preview={`Payment received — ${itemName}`}
      heroHeadline="PAYMENT CONFIRMED"
      heroScriptLine="Cashfree Verified Receipt"
      heroCtaLabel={actionLabel || "OPEN ACCOUNT"}
      heroCtaHref={actionUrl || "https://www.logicintelligencetechnologies.in/logic"}
      sectionScriptHeading="Receipt & Invoice"
      envelopeSlip={{
        title: "PAYMENT VERIFIED",
        rows: [
          { leftLabel: "Order Ref", leftValue: orderReference, rightLabel: "Total Paid", rightValue: amountPaid },
          { leftLabel: "Invoice No.", leftValue: invoiceNumber, rightLabel: "Receipt No.", rightValue: receiptNumber },
        ],
      }}
      envelopeFootnote={`Paid on ${paymentDate} · ${paymentReference}`}
    >
      <EmailHeader subBrand="Payment received" />
      <EmailContent>
        <EmailTitle>Payment received</EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Thank you. We have received your payment. Your invoice and payment receipt are attached to this email.
        </EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Order" value={orderReference} />
          <EmailInfoRow label="Item" value={itemName} />
          {GST_REGISTERED ? <EmailInfoRow label="Amount (before GST)" value={subtotal} /> : null}
          {GST_REGISTERED ? <EmailInfoRow label="GST (18%)" value={gst} /> : null}
          <EmailInfoRow label="Total paid" value={<strong>{amountPaid}</strong>} />
          <EmailInfoRow label="Paid on" value={paymentDate} />
          <EmailInfoRow label="Payment reference" value={paymentReference} />
          <EmailInfoRow label="Invoice / Receipt" value={`${invoiceNumber} · ${receiptNumber}`} isLast />
        </EmailInfoGrid>
        <EmailBody>
          <strong>What happens next:</strong> {nextSteps}
        </EmailBody>
        {actionUrl && actionLabel ? <EmailButton href={actionUrl}>{actionLabel}</EmailButton> : null}
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

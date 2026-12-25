import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface PaymentRefundProcessedEmailProps {
  recipientName?: string;
  orderRef?: string;
  refundAmount?: string;
  refundReason?: string;
  settledWithin?: string;
}

export default function PaymentRefundProcessedEmail({
  recipientName = "Vikash",
  orderRef = "LIT-ORD-2026-0842",
  refundAmount = "₹999.00",
  refundReason = "Plan adjustment",
  settledWithin = "3–5 business days",
}: PaymentRefundProcessedEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="payment"
      preview={`Refund of ${refundAmount} initiated for order ${orderRef}.`}
      eyebrow="Refund"
      title="Your refund is on its way"
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Your refund for the order <strong>{orderRef}</strong> is complete on our side. Cashfree sends the money back to the way you paid.</EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Order" value={orderRef} />
          <EmailInfoRow label="Amount" value={refundAmount} />
          <EmailInfoRow label="Reason" value={refundReason} />
          <EmailInfoRow label="Expected Within" value={settledWithin} />
        </EmailInfoGrid>
        <EmailButton href={`${EMAIL.siteUrl}/settings#billing`}>View Payments</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailInfoGrid,
  EmailInfoRow,
  EmailTitle,
  TemplateAHighlightCard,
} from "./components/email-content";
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
      template="A"
      brandLogo="lit"
      design="payment"
      preview={`Refund of ${refundAmount} initiated for order ${orderRef}.`}
      eyebrow="Logic Intelligence Technologies · Billing & Settlements"
      heroTitle="Your refund has been processed."
      heroCaption={`We initiated a refund of ${refundAmount} back to your original payment method via Cashfree.`}
      photoOverlayTitle="Refund Initiated"
      photoOverlaySubtitle={`${refundAmount} · ${orderRef}`}
      photoOverlayCopy="Your bank settles UPI refunds almost immediately and cards within 3–5 business days."
      photoOverlayCtaLabel="VIEW BILLING"
      photoOverlayCtaHref={`${EMAIL.siteUrl}/settings#billing`}
    >
      <EmailContent>
        <EmailTitle>
          Refund <EmailHighlight>Processed</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We have completed processing your refund for order <strong>{orderRef}</strong>. The funds are returning to your original payment instrument via Cashfree Payments.
        </EmailBody>
        <TemplateAHighlightCard
          headingAbove="Settlement"
          cardTitle={refundAmount}
          accentWordLeft="Verified"
          accentWordRight="Refund"
        >
          Reference <strong>{orderRef}</strong> · Expected bank credit window: <strong>{settledWithin}</strong>.
        </TemplateAHighlightCard>
        <EmailInfoGrid>
          <EmailInfoRow label="Order Reference" value={orderRef} />
          <EmailInfoRow label="Refund Amount" value={refundAmount} />
          <EmailInfoRow label="Reason" value={refundReason} />
          <EmailInfoRow label="Timeline" value={settledWithin} />
        </EmailInfoGrid>
        <EmailButton href={`${EMAIL.siteUrl}/settings#billing`}>View Billing History</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

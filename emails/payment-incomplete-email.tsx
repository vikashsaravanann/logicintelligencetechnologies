import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailTitle, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";

export interface PaymentIncompleteEmailProps {
  recipientName?: string;
  orderReference?: string;
  itemName?: string;
  amount?: string;
  reason?: string;
  resumeUrl?: string;
}

/** Sent once when an online payment fails, is cancelled or expires. No money was taken. */
export default function PaymentIncompleteEmail({
  recipientName = "there",
  orderReference = "LIT-ORD-20261213-ABCD1234",
  itemName = "Paid Consultation",
  amount = "₹49.00",
  reason = "The payment was not completed.",
  resumeUrl = "https://www.logicintelligencetechnologies.in/pay/LIT-ORD-20261213-ABCD1234",
}: PaymentIncompleteEmailProps) {
  return (
    <EmailLayout design="payment" preview={`Your payment for ${itemName} did not go through`}>
      <EmailHeader subBrand="Payment not completed" />
      <EmailContent>
        <EmailTitle>Your payment did not go through</EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We could not complete your payment, so no money has been taken. If an amount was debited by your bank, it is
          reversed automatically, usually within 5–7 working days.
        </EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Order" value={orderReference} />
          <EmailInfoRow label="Item" value={itemName} />
          <EmailInfoRow label="Amount" value={amount} />
          <EmailInfoRow label="Reason" value={reason} isLast />
        </EmailInfoGrid>
        <EmailBody>You can try again with the same order details. It only takes a minute.</EmailBody>
        <EmailButton href={resumeUrl}>Try the payment again</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

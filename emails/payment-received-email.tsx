import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface PaymentReceivedEmailProps {
  fullName?: string;
  amount?: string;
  invoiceNumber?: string;
}

export default function PaymentReceivedEmail({
  fullName = "there",
  amount = "—",
  invoiceNumber = "—",
}: PaymentReceivedEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="payment"
      preview="Payment received — thank you"
      eyebrow="Payment"
      title="Payment received"
      facts={[
        { label: "Amount Received", value: amount },
        { label: "Invoice Ref", value: invoiceNumber },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>
          We received your payment of <strong>{amount}</strong>
          {invoiceNumber !== "—" ? (
            <>
              {" "}
              for invoice <strong>{invoiceNumber}</strong>
            </>
          ) : null}
          . Thank you.
        </EmailBody>
        <EmailButton href={`${EMAIL.siteUrl}/dashboard`}>Open Dashboard</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

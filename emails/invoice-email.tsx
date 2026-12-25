import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface InvoiceEmailProps {
  fullName?: string;
  invoiceNumber?: string;
  amount?: string;
  dueDate?: string;
  /** Where the client sees the invoice after signing in. */
  invoiceUrl?: string;
}

export default function InvoiceEmail({
  fullName = "there",
  invoiceNumber = "INV-000",
  amount = "—",
  dueDate = "Upon receipt",
  invoiceUrl,
}: InvoiceEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="payment"
      preview={`Invoice ${invoiceNumber} from Logic Intelligence Technologies`}
      eyebrow="Invoice"
      title={<>Invoice {invoiceNumber}</>}
      facts={[
        { label: "Invoice No.", value: invoiceNumber },
        { label: "Amount Due", value: amount },
        { label: "Due Date", value: dueDate },
        { label: "Client", value: fullName },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>Your invoice <strong>{invoiceNumber}</strong> is ready and attached as a PDF. Please pay it by <strong>{dueDate}</strong>. For a payment link from Cashfree, reply to this email.</EmailBody>
        <EmailButton href={invoiceUrl || EMAIL.siteUrl}>View Invoice</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

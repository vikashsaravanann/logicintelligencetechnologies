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
  EmailMuted,
} from "./components/email-content";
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
      template="B"
      brandLogo="lit"
      design="payment"
      preview={`Invoice ${invoiceNumber} from Logic Intelligence Technologies`}
      heroHeadline="INVOICE ISSUED"
      heroScriptLine="Billing Notice"
      heroCtaLabel="VIEW INVOICE"
      heroCtaHref={invoiceUrl || EMAIL.siteUrl}
      sectionScriptHeading="Invoice Summary"
      envelopeSlip={{
        title: "OFFICIAL INVOICE SLIP",
        rows: [
          { leftLabel: "Invoice No.", leftValue: invoiceNumber, rightLabel: "Amount Due", rightValue: amount },
          { leftLabel: "Due Date", leftValue: dueDate, rightLabel: "Client", rightValue: fullName },
        ],
      }}
    >
      <EmailHeader />
      <EmailContent>
        <EmailTitle>Invoice {invoiceNumber}</EmailTitle>
        <EmailGreeting name={fullName} />
        <EmailBody>
          Invoice <strong>{invoiceNumber}</strong> for <strong>{amount}</strong> is ready.
          Payment is due by <strong>{dueDate}</strong>. The invoice is attached as a PDF. Reply to this email and we send you a secure Cashfree payment link.
        </EmailBody>
        <EmailButton href={invoiceUrl || EMAIL.siteUrl}>View invoice</EmailButton>
        <EmailMuted>— Logic Intelligence Technologies</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

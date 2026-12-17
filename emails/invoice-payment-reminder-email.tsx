import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailNotice,
  EmailTitle,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface InvoicePaymentReminderEmailProps {
  recipientName?: string;
  invoiceNumber?: string;
  projectTitle?: string;
  amountDue?: string;
  dueDate?: string;
  payUrl?: string;
}

export default function InvoicePaymentReminderEmail({
  recipientName = "Client Partner",
  invoiceNumber = "LIT-INV-2026-104",
  projectTitle = "Platform Engineering & Deployment Milestone",
  amountDue = "₹29,500",
  dueDate = "Due in 3 days",
  payUrl = `${EMAIL.siteUrl}/payments`,
}: InvoicePaymentReminderEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="payment"
      preview={`Friendly reminder: Invoice ${invoiceNumber} (${amountDue}) is due shortly.`}
      heroHeadline="INVOICE REMINDER"
      heroScriptLine="Cashfree & GST settlement"
      heroCtaLabel="PAY INVOICE ONLINE"
      heroCtaHref={payUrl}
      sectionScriptHeading="Settlement Details"
      envelopeSlip={{
        title: "INVOICE SETTLEMENT SLIP",
        rows: [
          { leftLabel: "Invoice", leftValue: invoiceNumber, rightLabel: "Amount Due", rightValue: amountDue },
          { leftLabel: "Milestone", leftValue: projectTitle, rightLabel: "Due Window", rightValue: dueDate },
        ],
      }}
      envelopeFootnote="Instant UPI, NetBanking & Card settlement via Cashfree with automatic GST receipt PDF."
    >
      <EmailContent>
        <EmailTitle>
          Invoice <EmailHighlight>{invoiceNumber}</EmailHighlight> Due
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          This is a courtesy reminder that invoice <strong>{invoiceNumber}</strong> for <strong>{projectTitle}</strong> ({amountDue}) is open for settlement.
        </EmailBody>
        <EmailNotice title="Automated GST Receipt">
          As soon as Cashfree confirms payment, your official GST invoice and dual-document payment receipt PDF will arrive automatically.
        </EmailNotice>
        <EmailButton href={payUrl}>Complete Payment ({amountDue})</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

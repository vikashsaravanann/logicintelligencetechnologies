import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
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
      brandLogo="lit"
      design="payment"
      preview={`Reminder: invoice ${invoiceNumber} (${amountDue}) is due.`}
      eyebrow="Payment Reminder"
      title={`Invoice ${invoiceNumber} is due`}
      facts={[
        { label: "Invoice", value: invoiceNumber },
        { label: "Amount Due", value: amountDue },
        { label: "For", value: projectTitle },
        { label: "Due", value: dueDate },
      ]}
      note="Have you already paid? Then you can ignore this email."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>This is a short reminder: the invoice <strong>{invoiceNumber}</strong> for <strong>{projectTitle}</strong> is not paid yet.</EmailBody>
        <EmailNotice title="How to pay">Pay on our secure payment page with UPI, card or net banking. Your receipt then comes by email.</EmailNotice>
        <EmailButton href={payUrl}>Pay {amountDue}</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

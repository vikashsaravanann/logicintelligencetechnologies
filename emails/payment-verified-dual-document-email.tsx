import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailCard } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

export interface PaymentVerifiedDualDocumentEmailProps {
  recipientName?: string;
  milestoneTitle?: string;
  amountPaid?: string | number;
  paymentDate?: string;
  utrReference?: string;
  bankCreditReference?: string;
  invoiceDownloadUrl?: string;
  receiptDownloadUrl?: string;
  stageNumber?: 6 | 11 | number;
  nextStageUrl?: string;
}

export default function PaymentVerifiedDualDocumentEmail({
  recipientName = "Partner",
  milestoneTitle = "Project Milestone Payment",
  amountPaid,
  paymentDate,
  utrReference,
  bankCreditReference,
  invoiceDownloadUrl,
  receiptDownloadUrl,
  stageNumber = 6,
  nextStageUrl,
}: PaymentVerifiedDualDocumentEmailProps) {
  const formattedAmount =
    typeof amountPaid === "number"
      ? "₹" +
        amountPaid.toLocaleString("en-IN", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : typeof amountPaid === "string" && amountPaid.trim().length > 0
      ? amountPaid.startsWith("₹")
        ? amountPaid
        : `₹${amountPaid}`
      : "As agreed";

  const isStage6 = stageNumber === 6;
  const isStage11 = stageNumber === 11;

  const defaultNextStageUrl = isStage6
    ? "https://www.logicintelligencetechnologies.in/onboarding"
    : "https://www.logicintelligencetechnologies.in/portal";

  const next = isStage6
    ? { title: "Next: onboarding", text: "Your project is active. Please complete the onboarding form, so that we can start the work.", button: "Start Onboarding" }
    : isStage11
      ? { title: "Next: handover", text: "Your final payment is complete. In the next step you receive the code, the accounts and the documents of your project.", button: "Open Handover" }
      : { title: "Your project", text: "You can follow the work and find all your documents in your client portal.", button: "Open Client Portal" };

  const targetNextStageUrl = nextStageUrl || defaultNextStageUrl;

  return (
    <EmailLayout
      brandLogo="lit"
      design="payment"
      preview={`We have received your payment for ${milestoneTitle}.`}
      eyebrow="Payment"
      title="Your payment is verified"
      facts={[
        { label: "Milestone", value: milestoneTitle },
        { label: "Amount Paid", value: formattedAmount },
        { label: "Payment Date", value: paymentDate || "On record" },
        { label: "Payment Reference", value: utrReference || bankCreditReference || "On record" },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Thank you. We have received your payment, and your invoice and your receipt are ready.</EmailBody>
        {invoiceDownloadUrl ? <EmailButton href={invoiceDownloadUrl} align="center">Download Invoice</EmailButton> : null}
        {receiptDownloadUrl ? <EmailButton href={receiptDownloadUrl} variant="secondary" align="center">Download Receipt</EmailButton> : null}
        <EmailCard title={next.title}>{next.text}</EmailCard>
        <EmailButton href={targetNextStageUrl} variant={invoiceDownloadUrl || receiptDownloadUrl ? "secondary" : "primary"} align="center">{next.button}</EmailButton>
        <EmailMuted center>Anyone can check that the invoice and the receipt are genuine at {EMAIL.siteUrl.replace(/^https?:\/\//, "")}/verify.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

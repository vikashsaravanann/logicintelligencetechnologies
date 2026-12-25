import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface QuotationApprovedEmailProps {
  recipientName?: string;
  quotationRef?: string;
  projectTitle?: string;
  nextStepUrl?: string;
}

export default function QuotationApprovedEmail({
  recipientName = "Vikash",
  quotationRef = "QT-2026-109",
  projectTitle = "Custom Enterprise AI Integration",
  nextStepUrl = `${EMAIL.siteUrl}/settings#billing`,
}: QuotationApprovedEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="milestone"
      preview={`Quotation ${quotationRef} is accepted. We are preparing your agreement.`}
      eyebrow="Quotation"
      title="Your quotation is approved"
      facts={[
        { label: "Reference", value: quotationRef },
        { label: "Project", value: projectTitle },
        { label: "Next Step", value: "Agreement" },
        { label: "Status", value: "Approved" },
      ]}
      note="We are now preparing your agreement and send it to you by email."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Thank you. You have accepted the quotation for <strong>{projectTitle}</strong>.</EmailBody>
        <EmailButton href={nextStepUrl}>View Your Project</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

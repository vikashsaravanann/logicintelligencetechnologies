import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface QuotationReminderEmailProps {
  recipientName?: string;
  quotationRef?: string;
  projectTitle?: string;
  validUntil?: string;
  reviewUrl?: string;
}

export default function QuotationReminderEmail({
  recipientName = "Vikash",
  quotationRef = "QT-2026-109",
  projectTitle = "Custom Enterprise AI Integration",
  validUntil = "In 3 days",
  reviewUrl = `${EMAIL.siteUrl}/settings#billing`,
}: QuotationReminderEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="milestone"
      preview={`Your quotation ${quotationRef} for ${projectTitle} is waiting for your answer.`}
      eyebrow="Quotation"
      title="Your quotation is waiting for you"
      note="You can accept the quotation online, or reply to this email if you want to change something."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>This is a short reminder: your quotation for <strong>{projectTitle}</strong> is waiting for your answer.</EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Reference" value={quotationRef} />
          <EmailInfoRow label="Project" value={projectTitle} />
          <EmailInfoRow label="Valid Until" value={validUntil} />
        </EmailInfoGrid>
        <EmailButton href={reviewUrl}>Review Quotation</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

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
} from "./components/email-content";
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
      template="A"
      brandLogo="lit"
      design="milestone"
      preview={`Friendly reminder: Quotation ${quotationRef} for ${projectTitle} awaits your review.`}
      eyebrow="Logic Intelligence Technologies · Commercial Desk"
      heroTitle="Your project quotation awaits review."
      heroCaption={`Quotation ${quotationRef} for ${projectTitle} remains valid until ${validUntil}.`}
      photoOverlayTitle="Quotation Ready"
      photoOverlaySubtitle={quotationRef}
      photoOverlayCopy="Approve directly inside your portal or reply to adjust scope milestones before locking start dates."
      photoOverlayCtaLabel="REVIEW QUOTATION"
      photoOverlayCtaHref={reviewUrl}
    >
      <EmailContent>
        <EmailTitle>
          Quotation <EmailHighlight>Follow-Up</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We are checking in regarding quotation <strong>{quotationRef}</strong> for <strong>{projectTitle}</strong>. Your reserved engineering kickoff slot remains open.
        </EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Quotation Ref" value={quotationRef} />
          <EmailInfoRow label="Project" value={projectTitle} />
          <EmailInfoRow label="Valid Until" value={validUntil} />
        </EmailInfoGrid>
        <EmailButton href={reviewUrl}>Review &amp; Approve Quotation</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

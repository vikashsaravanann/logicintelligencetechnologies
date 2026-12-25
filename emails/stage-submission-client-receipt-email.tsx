import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface StageDetailItem {
  label: string;
  value: string;
}

export interface StageSubmissionClientReceiptEmailProps {
  recipientName?: string;
  companyName: string;
  engagementRef: string;
  stageOrdinal: number;
  stageTitle: string;
  submittedSummary: string;
  detailsList?: StageDetailItem[];
  portalUrl: string;
  nextStageTitle?: string;
}

export default function StageSubmissionClientReceiptEmail({
  recipientName = "there",
  companyName,
  engagementRef,
  stageOrdinal,
  stageTitle,
  submittedSummary,
  detailsList = [],
  portalUrl,
  nextStageTitle,
}: StageSubmissionClientReceiptEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="transactional"
      preview={`We have received your information for Stage ${stageOrdinal}: ${stageTitle}.`}
      eyebrow="Project Progress"
      title="We have received your submission"
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Thank you. Your information for <strong>Stage {stageOrdinal}: {stageTitle}</strong> is saved.</EmailBody>
        <EmailInfoGrid title="Your submission">
          <EmailInfoRow label="Organization" value={companyName} />
          <EmailInfoRow label="Project Reference" value={engagementRef} />
          <EmailInfoRow label="Summary" value={submittedSummary} />
          {detailsList.map((item, index) => <EmailInfoRow key={index} label={item.label} value={item.value} />)}
        </EmailInfoGrid>
        <EmailNotice title="What happens next">
          {stageOrdinal === 13
            ? "We read your feedback. Your support remains available in your client portal."
            : nextStageTitle
              ? `We check your submission and write to you. After the approval, Stage ${stageOrdinal + 1}: ${nextStageTitle} opens in your client portal.`
              : "We check your submission and write to you."}
        </EmailNotice>
        <EmailButton href={portalUrl} align="center">Open Client Portal</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

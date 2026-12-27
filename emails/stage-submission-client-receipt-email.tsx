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
      preview={`We have received it: ${stageTitle}.`}
      eyebrow="Project Progress"
      title="We have received it, thank you"
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Thank you. This step of your project has reached us: <strong>{stageTitle}</strong>.</EmailBody>
        <EmailInfoGrid title="What you sent">
          <EmailInfoRow label="Business" value={companyName} />
          <EmailInfoRow label="Project" value={engagementRef} />
          <EmailInfoRow label="Summary" value={submittedSummary} />
          {detailsList.map((item, index) => <EmailInfoRow key={index} label={item.label} value={item.value} />)}
        </EmailInfoGrid>
        <EmailNotice title="What happens next">
          {stageOrdinal === 13
            ? "We read your message and write to you. Our support stays open on your project page."
            : nextStageTitle
              ? `We look at it and write to you. The next step is ${nextStageTitle}.`
              : "We look at it and write to you."}
        </EmailNotice>
        <EmailButton href={portalUrl} align="center">Open my project</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

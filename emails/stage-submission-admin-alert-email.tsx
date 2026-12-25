import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface StageDetailItem {
  label: string;
  value: string;
}

export interface StageSubmissionAdminAlertEmailProps {
  companyName: string;
  contactName: string;
  contactEmail: string;
  engagementRef: string;
  stageOrdinal: number;
  stageTitle: string;
  submittedSummary: string;
  detailsList?: StageDetailItem[];
  adminPortalUrl: string;
}

export default function StageSubmissionAdminAlertEmail({
  companyName,
  contactName,
  contactEmail,
  engagementRef,
  stageOrdinal,
  stageTitle,
  submittedSummary,
  detailsList = [],
  adminPortalUrl,
}: StageSubmissionAdminAlertEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="notification"
      preview={`${companyName} has sent Stage ${stageOrdinal} (${stageTitle}) for review.`}
      eyebrow="Client Submission"
      title="A client has sent a stage for review"
    >
      <EmailContent>
        <EmailBody>Please check the submission. When you approve it, the client is informed and the next stage opens.</EmailBody>
        <EmailInfoGrid title="Submission">
          <EmailInfoRow label="Company" value={companyName} />
          <EmailInfoRow label="Contact" value={`${contactName} (${contactEmail})`} />
          <EmailInfoRow label="Project Reference" value={engagementRef} />
          <EmailInfoRow label="Stage" value={`${stageOrdinal}: ${stageTitle}`} />
          <EmailInfoRow label="Summary" value={submittedSummary} />
          {detailsList.map((item, index) => <EmailInfoRow key={index} label={item.label} value={item.value} />)}
        </EmailInfoGrid>
        <EmailButton href={adminPortalUrl} align="center">Review Submission</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

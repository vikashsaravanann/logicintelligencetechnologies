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
  stageTitle,
  submittedSummary,
  detailsList = [],
  adminPortalUrl,
}: StageSubmissionAdminAlertEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="notification"
      preview={`${companyName} has sent something: ${stageTitle}.`}
      eyebrow="Project"
      title="A client has sent something"
    >
      <EmailContent>
        <EmailBody>Please look at it. When you press “Approve” in Admin, the client is told and the next step opens. A signed agreement for an accepted quotation up to ₹50,000 is confirmed by itself.</EmailBody>
        <EmailInfoGrid title="What came in">
          <EmailInfoRow label="Company" value={companyName} />
          <EmailInfoRow label="Contact" value={`${contactName} (${contactEmail})`} />
          <EmailInfoRow label="Project" value={engagementRef} />
          <EmailInfoRow label="Step" value={stageTitle} />
          <EmailInfoRow label="Summary" value={submittedSummary} />
          {detailsList.map((item, index) => <EmailInfoRow key={index} label={item.label} value={item.value} />)}
        </EmailInfoGrid>
        <EmailButton href={adminPortalUrl} align="center">Open the project</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

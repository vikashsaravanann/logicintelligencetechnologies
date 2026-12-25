import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailCard } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface StageApprovedClientEmailProps {
  recipientName?: string;
  companyName: string;
  engagementRef: string;
  approvedStageOrdinal: number;
  approvedStageTitle: string;
  nextStageOrdinal?: number | null;
  nextStageTitle: string;
  nextStageUrl: string;
  adminNotes?: string;
}

export default function StageApprovedClientEmail({
  recipientName = "there",
  companyName,
  engagementRef,
  approvedStageOrdinal,
  approvedStageTitle,
  nextStageOrdinal,
  nextStageTitle,
  nextStageUrl,
  adminNotes,
}: StageApprovedClientEmailProps) {
  const isFinalCompletion = approvedStageOrdinal === 13 || !nextStageOrdinal;

  return (
    <EmailLayout
      brandLogo="lit"
      design="milestone"
      preview={isFinalCompletion ? `Stage ${approvedStageOrdinal} is approved. Your project is complete.` : `Stage ${approvedStageOrdinal} is approved. Next: ${nextStageTitle}.`}
      eyebrow="Project Progress"
      title={isFinalCompletion ? "Your project is complete" : "Your stage is approved"}
      facts={[
        { label: "Project Reference", value: engagementRef },
        { label: "Organization", value: companyName },
        { label: "Approved Stage", value: `${approvedStageOrdinal}: ${approvedStageTitle}` },
        { label: isFinalCompletion ? "Status" : "Next Stage", value: isFinalCompletion ? nextStageTitle : `${nextStageOrdinal}: ${nextStageTitle}` },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We have checked and approved your submission for <strong>Stage {approvedStageOrdinal}: {approvedStageTitle}</strong>.{" "}
          {isFinalCompletion ? "All stages of your project are complete. Your documents and support remain available in your client portal." : "You can now continue with the next stage."}
        </EmailBody>
        {adminNotes ? <EmailCard title="A note from our team">{adminNotes}</EmailCard> : null}
        <EmailButton href={nextStageUrl} align="center">{isFinalCompletion ? "Open Client Portal" : `Continue to Stage ${nextStageOrdinal}`}</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

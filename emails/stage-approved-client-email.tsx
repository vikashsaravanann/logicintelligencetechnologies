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

const first = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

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
      preview={isFinalCompletion ? "Your project is complete." : `Done: ${approvedStageTitle}. Next: ${nextStageTitle}.`}
      eyebrow="Project Progress"
      title={isFinalCompletion ? "Your project is complete" : "Your project goes on"}
      facts={[
        { label: "Project", value: engagementRef },
        { label: "Business", value: companyName },
        { label: "Done", value: first(approvedStageTitle) },
        { label: isFinalCompletion ? "Status" : "Next", value: isFinalCompletion ? "Complete" : first(nextStageTitle) },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          This step of your project is done: <strong>{approvedStageTitle}</strong>.{" "}
          {isFinalCompletion ? "Your project is complete. Your documents and our support stay on your project page." : <>The next step is <strong>{nextStageTitle}</strong>. You find it on your project page.</>}
        </EmailBody>
        {adminNotes ? <EmailCard title="A note from our team">{adminNotes}</EmailCard> : null}
        <EmailButton href={nextStageUrl} align="center">{isFinalCompletion ? "Open my project" : "Open the next step"}</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

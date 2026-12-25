import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted } from "./components/email-content";

interface Props {
  fullName?: string;
  downloadUrl?: string;
}

export default function ChecklistDownloadEmail({
  fullName = "there",
  downloadUrl = "https://www.logicintelligencetechnologies.in/checklist",
}: Props) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="documents"
      preview="Your 50-point enterprise deployment checklist is ready"
      eyebrow="Checklist"
      title="Your deployment checklist is ready"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>Thank you for your interest in our 50-Point Enterprise Deployment Checklist. The PDF is attached to this email.</EmailBody>
        <EmailButton href={downloadUrl}>Download Checklist</EmailButton>
        <EmailMuted center>It has 50 points in eight phases, from the plan and the database to the release.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface CareerApplicationUpdateEmailProps {
  recipientName?: string;
  roleTitle?: string;
  stageLabel?: string;
  note?: string;
}

export default function CareerApplicationUpdateEmail({
  recipientName = "Candidate",
  roleTitle = "AI Systems Engineer",
  stageLabel = "Portfolio & Technical Review",
  note = "Thank you for applying to Logic Intelligence Technologies. We have read your application and would like to talk with you.",
}: CareerApplicationUpdateEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="onboarding"
      preview={`Update on your ${roleTitle} application at Logic Intelligence Technologies.`}
      eyebrow="Careers"
      title="News about your application"
      note="You can reply to this email if you want to send us more information."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        {note.split(/\n{2,}/).map((part, index) => <EmailBody key={index}><span style={{ whiteSpace: "pre-wrap" }}>{part}</span></EmailBody>)}
        <EmailInfoGrid>
          <EmailInfoRow label="Role" value={roleTitle} />
          <EmailInfoRow label="Status" value={stageLabel} />
        </EmailInfoGrid>
        <EmailButton href={`${EMAIL.siteUrl}/jobs`}>View Open Roles</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

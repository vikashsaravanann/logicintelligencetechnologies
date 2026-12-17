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
  note = "Thank you for applying to Logic Intelligence Technologies. Our hiring engineering team has advanced your application.",
}: CareerApplicationUpdateEmailProps) {
  return (
    <EmailLayout
      template="A"
      brandLogo="lit"
      design="onboarding"
      preview={`Update on your ${roleTitle} application at Logic Intelligence Technologies.`}
      eyebrow="Logic Intelligence Technologies · Careers"
      heroTitle="An update on your application."
      heroCaption={`${roleTitle} · Current Stage: ${stageLabel}`}
      photoOverlayTitle="Careers Desk"
      photoOverlaySubtitle={stageLabel}
      photoOverlayCopy="Reply directly to this email anytime if you would like to share updated repositories or work samples."
      photoOverlayCtaLabel="VIEW CAREERS"
      photoOverlayCtaHref={`${EMAIL.siteUrl}/careers`}
    >
      <EmailContent>
        <EmailTitle>
          Application <EmailHighlight>Update</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>{note}</EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Role" value={roleTitle} />
          <EmailInfoRow label="Current Stage" value={stageLabel} />
          <EmailInfoRow label="Company" value="Logic Intelligence Technologies" />
        </EmailInfoGrid>
        <EmailButton href={`${EMAIL.siteUrl}/careers`}>Explore Open Roles</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

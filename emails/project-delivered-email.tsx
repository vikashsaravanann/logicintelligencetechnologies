import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import {
  EmailContent,
  EmailGreeting,
  EmailTitle,
  EmailBody,
  EmailMuted,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface ProjectDeliveredEmailProps {
  fullName?: string;
  projectName?: string;
  liveUrl?: string;
}

export default function ProjectDeliveredEmail({
  fullName = "there",
  projectName = "Your Project",
  liveUrl,
}: ProjectDeliveredEmailProps) {
  return (
    <EmailLayout
      template="A"
      brandLogo="lit"
      design="milestone"
      preview={`Project delivered: ${projectName}`}
      eyebrow="Production Delivery Complete"
      heroTitle={`${projectName} Is Live.`}
      photoOverlayCtaLabel="VIEW LIVE PROJECT"
      photoOverlayCtaHref={liveUrl || EMAIL.siteUrl}
    >
      <EmailHeader />
      <EmailContent>
        <EmailTitle>Project delivered</EmailTitle>
        <EmailGreeting name={fullName} />
        <EmailBody>
          <strong>{projectName}</strong> is live. Review the delivery and share
          any feedback with our team.
        </EmailBody>
        <EmailButton href={liveUrl || EMAIL.siteUrl}>View live project</EmailButton>
        <EmailMuted>— Logic Intelligence Technologies</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

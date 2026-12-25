import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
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
      brandLogo="lit"
      design="milestone"
      preview={`Project delivered: ${projectName}`}
      eyebrow="Project"
      title="Your project is delivered"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody><strong>{projectName}</strong> is online. Please look at the result and tell us what you think.</EmailBody>
        <EmailButton href={liveUrl || EMAIL.siteUrl}>View Your Project</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

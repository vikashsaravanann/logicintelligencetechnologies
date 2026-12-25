import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface ProjectKickoffEmailProps {
  fullName?: string;
  projectName?: string;
}

export default function ProjectKickoffEmail({
  fullName = "there",
  projectName = "Your Project",
}: ProjectKickoffEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="onboarding"
      preview={`Project kickoff: ${projectName}`}
      eyebrow="Project"
      title="Your project has started"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>We have started to work on <strong>{projectName}</strong>. We will write to you soon about the next steps and the timeline.</EmailBody>
        <EmailButton href={`${EMAIL.siteUrl}/dashboard`}>Open Dashboard</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

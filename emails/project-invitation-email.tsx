import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface ProjectInvitationEmailProps {
  recipientName?: string;
  recipientEmail?: string;
  projectTitle?: string;
  requestedRole?: string;
  invitationUrl?: string;
  inviterName?: string;
  expiresInDays?: number;
}

export default function ProjectInvitationEmail({
  recipientName = "Team Member",
  recipientEmail = "member@logicintelligencetechnologies.in",
  projectTitle = "Enterprise Client Project",
  requestedRole = "Technical Collaborator",
  invitationUrl = "https://www.logicintelligencetechnologies.in/admin/invitations/sample-token/accept",
  inviterName = "Project Lead",
  expiresInDays = 7,
}: ProjectInvitationEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="workspace"
      preview={`${inviterName} invites you to work on ${projectTitle}.`}
      eyebrow="Project"
      title="Your invitation to a project"
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody><strong>{inviterName}</strong> invites you to the team of a project.</EmailBody>
        <EmailInfoGrid title="Project">
          <EmailInfoRow label="Project" value={projectTitle} />
          <EmailInfoRow label="Your Role" value={requestedRole} />
          <EmailInfoRow label="Your Account" value={recipientEmail} />
          <EmailInfoRow label="Valid For" value={`${expiresInDays} days`} />
        </EmailInfoGrid>
        <EmailButton href={invitationUrl} align="center" showFallbackUrl>Join the Project</EmailButton>
        <EmailNotice title="Please note">Sign in with {recipientEmail} to accept. The link works once. Your own workspace and your documents stay private, and only the Super Admin sees prices and payments.</EmailNotice>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

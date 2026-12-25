import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailNotice, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

export interface StaffWorkspaceInvitationEmailProps {
  recipientName?: string;
  recipientEmail?: string;
  jobTitle?: string;
  department?: string;
  systemRole?: string;
  workspaceUrl?: string;
  verificationUrl?: string;
  workspaceUuid?: string;
}

export default function StaffWorkspaceInvitationEmail({
  recipientName = "Team Member",
  recipientEmail = "member@logicintelligencetechnologies.in",
  jobTitle = "Software Engineer",
  department = "Engineering",
  systemRole = "developer",
  workspaceUrl = "https://www.logicintelligencetechnologies.in/login?next=/staff/setup-password",
  verificationUrl,
  workspaceUuid = "e0000000-0000-0000-0000-000000000001",
}: StaffWorkspaceInvitationEmailProps) {
  const primaryActionUrl = verificationUrl || workspaceUrl;
  return (
    <EmailLayout
      brandLogo="lit"
      design="workspace"
      preview={`Your staff workspace (${jobTitle}) is ready.`}
      eyebrow="Staff Workspace"
      title="Your staff workspace is ready"
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Welcome to Logic Intelligence Technologies. Your private staff workspace is ready.</EmailBody>
        <EmailInfoGrid title="Your account">
          <EmailInfoRow label="Account" value={recipientEmail} />
          <EmailInfoRow label="Position" value={`${jobTitle} (${department})`} />
          <EmailInfoRow label="Access Role" value={systemRole.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())} />
          <EmailInfoRow label="Workspace ID" value={workspaceUuid} />
        </EmailInfoGrid>
        <EmailButton href={primaryActionUrl} align="center">Activate My Workspace</EmailButton>
        <EmailBody>First you see your role and your permissions. Then you choose your own password, and your workspace opens. The link works once.</EmailBody>
        <EmailNotice variant="warning" title="For your security">We never send passwords by email and never ask for yours. Please do not forward this email. If the link has expired, ask the founder for a new one.</EmailNotice>
        <EmailMuted center>After the activation, sign in here: <a href={workspaceUrl} style={{ color: EMAIL.colors.text, fontWeight: 600 }}>Staff Sign-In</a></EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

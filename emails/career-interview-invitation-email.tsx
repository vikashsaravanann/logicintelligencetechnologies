import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface CareerInterviewInvitationEmailProps {
  candidateName?: string;
  roleTitle?: string;
  interviewStage?: string;
  scheduledDate?: string;
  meetingUrl?: string;
  interviewerName?: string;
}

export default function CareerInterviewInvitationEmail({
  candidateName = "Candidate",
  roleTitle = "Full-Stack AI Systems Engineer",
  interviewStage = "Technical Architecture Conversation (45 mins)",
  scheduledDate = "Flexible — Confirm preferred slot",
  meetingUrl = `${EMAIL.siteUrl}/jobs`,
  interviewerName = "Vikash Saravanan & Engineering Team",
}: CareerInterviewInvitationEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="onboarding"
      preview={`Interview invitation for ${roleTitle} at Logic Intelligence Technologies.`}
      eyebrow="Careers"
      title="Invitation to an interview"
    >
      <EmailContent>
        <EmailGreeting name={candidateName} />
        <EmailBody>Thank you for your application for <strong>{roleTitle}</strong>. We have read it and would like to talk with you.</EmailBody>
        <EmailNotice title="Please choose a time">Reply to this email with two times that suit you (Indian time). We then send you the invitation.</EmailNotice>

        <EmailInfoGrid>
          <EmailInfoRow label="Role" value={roleTitle} />
          <EmailInfoRow label="Stage" value={interviewStage} />
          <EmailInfoRow label="Time" value={scheduledDate} />
          <EmailInfoRow label="With" value={interviewerName} />
        </EmailInfoGrid>

        <EmailButton href={meetingUrl}>View the Role</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

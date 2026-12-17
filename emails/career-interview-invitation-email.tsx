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
  TemplateAHighlightCard,
} from "./components/email-content";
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
  meetingUrl = `${EMAIL.siteUrl}/careers`,
  interviewerName = "Vikash Saravanan & Engineering Team",
}: CareerInterviewInvitationEmailProps) {
  return (
    <EmailLayout
      template="A"
      brandLogo="lit"
      design="onboarding"
      preview={`Interview invitation for ${roleTitle} at Logic Intelligence Technologies.`}
      eyebrow="Logic Intelligence Technologies · Careers & Hiring"
      heroTitle="Let’s build together."
      heroCaption={`Thank you for applying to ${roleTitle}. Our Coimbatore engineering team would love to invite you to the next conversation.`}
      photoOverlayTitle="Careers at LIT"
      photoOverlaySubtitle={roleTitle}
      photoOverlayCopy="We ship production websites, voice agents, SaaS portals, and multimodal intelligence from Coimbatore, India."
      photoOverlayCtaLabel="VIEW CAREERS PORTAL"
      photoOverlayCtaHref={meetingUrl}
    >
      <EmailContent>
        <EmailTitle>
          Interview Invite — <EmailHighlight>{roleTitle}</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={candidateName} />
        <EmailBody>
          We reviewed your application and portfolio closely, and we are excited to invite you to the <strong>{interviewStage}</strong> stage.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Schedule"
          cardTitle={interviewStage}
          accentWordLeft="LIT"
          accentWordRight="Careers"
        >
          Reply to this email with two convenient time windows (IST), and we will lock in your calendar invite right away.
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Role" value={roleTitle} />
          <EmailInfoRow label="Stage" value={interviewStage} />
          <EmailInfoRow label="Schedule" value={scheduledDate} />
          <EmailInfoRow label="Panel" value={interviewerName} />
        </EmailInfoGrid>

        <EmailButton href={meetingUrl}>Confirm Slot / View Role</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

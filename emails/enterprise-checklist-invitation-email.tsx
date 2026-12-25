import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailCard, EmailStepList } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

export interface EnterpriseChecklistInvitationEmailProps {
  recipientName?: string;
  company?: string;
  inviteUrl?: string;
  expiresAt?: string;
}

export default function EnterpriseChecklistInvitationEmail({
  recipientName = "there",
  company,
  inviteUrl = EMAIL.siteUrl,
  expiresAt,
}: EnterpriseChecklistInvitationEmailProps) {
  const expiryFormatted = expiresAt
    ? new Date(expiresAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <EmailLayout
      brandLogo="lit"
      design="onboarding"
      preview="Review the checklist and select the points for your project."
      eyebrow="Checklist"
      title="Your 50-point deployment checklist"
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We have prepared our 50-Point Enterprise Deployment Checklist{company ? ` for ${company}` : ""}. It has 50 technical points in eight phases. Please select the points that matter for your project.
        </EmailBody>
        <EmailButton href={inviteUrl} align="center">Review Your Checklist</EmailButton>
        <EmailCard title="How it works">
          <EmailStepList
            steps={[
              { title: "Open", desc: "Open your private link with the button above." },
              { title: "Read", desc: "Read the 50 points on the page or in the PDF." },
              { title: "Select", desc: "Select the points for your project." },
              { title: "Send", desc: "Send your selection and receive a reference number. Our team then contacts you about the next step." },
            ]}
          />
        </EmailCard>
        {expiryFormatted ? <EmailMuted center>Your link is valid until {expiryFormatted}.</EmailMuted> : null}
        <EmailMuted center>Your selection is not a contract and not a certificate. If you did not expect this email, please ignore it.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

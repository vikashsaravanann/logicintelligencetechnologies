import * as React from "react";
import { COMPANY } from "@/config/company";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailNotice } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

export interface OnboardingInvitationEmailProps {
  recipientName?: string;
  companyName?: string;
  projectTitle?: string;
  onboardingUrl?: string;
  expiresAt?: string;
}

export default function OnboardingInvitationEmail({
  recipientName = "Client Partner",
  companyName = "Your Organization",
  projectTitle = "Enterprise Digital Architecture",
  onboardingUrl = `${EMAIL.siteUrl}/onboard`,
  expiresAt,
}: OnboardingInvitationEmailProps) {
  const expiryFormatted = expiresAt
    ? new Date(expiresAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "14 days";

  return (
    <EmailLayout
      brandLogo="lit"
      design="onboarding"
      preview={`Please complete the onboarding for ${projectTitle}.`}
      eyebrow="Onboarding"
      title="Let us start your project"
      facts={[
        { label: "Organization", value: companyName },
        { label: "Project", value: projectTitle },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Welcome. Your project <strong>{projectTitle}</strong> is ready for onboarding. On this page you tell us the technical details, the members of your team and the access we need.</EmailBody>
        <EmailButton href={onboardingUrl} align="center">Start Onboarding</EmailButton>
        <EmailNotice title="Your private link">The link is valid {expiresAt ? `until ${expiryFormatted}` : `for ${expiryFormatted}`} and works once. Please do not forward this email.</EmailNotice>
        <EmailMuted center>Do you need help? Reply to this email or write to {COMPANY.supportEmail}.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailStepList } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface BetaAccessApprovedEmailProps {
  recipientName?: string;
  featureName?: string;
  trackLabel?: string;
  accessUrl?: string;
  referenceId?: string;
}

export default function BetaAccessApprovedEmail({
  recipientName = "Vikash",
  featureName = "iOS TestFlight & Early Access Beta",
  trackLabel = "Beta Track · Logic SI",
  accessUrl = `${EMAIL.siteUrl}/downloads`,
  referenceId = "BETA-2026-0412",
}: BetaAccessApprovedEmailProps) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="onboarding"
      preview={`You are approved for ${featureName} on Logic Super Intelligence.`}
      eyebrow="Beta Program"
      title="Your beta access is ready"
            note={`Reference: ${referenceId}`}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Your account now has early access to <strong>{featureName}</strong>. You need no code. Please sign in with this email address.</EmailBody>

        <EmailStepList
          steps={[
            { title: "Open", desc: "Open the downloads page and sign in." },
            { title: "Start", desc: "Start or install the test version there." },
            { title: "Tell us", desc: "Tell us what works and what does not: Settings, Report a Problem." },
          ]}
        />

        <EmailButton href={accessUrl}>Open Downloads</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

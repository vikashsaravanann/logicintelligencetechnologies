import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface AccountDeletionRequestedEmailProps {
  recipientName?: string;
  graceUntil?: string;
  requestId?: string;
}

export default function AccountDeletionRequestedEmail({
  recipientName = "Vikash",
  graceUntil = "14 days from today",
  requestId = "DEL-2026-9012",
}: AccountDeletionRequestedEmailProps) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="security"
      preview="Your Logic account deletion request has been scheduled with a 14-day safety window."
      eyebrow="Your Account"
      title="Your account will be deleted"
      facts={[
        { label: "Request", value: requestId },
        { label: "Period", value: graceUntil },
        { label: "Status", value: "You can still cancel" },
      ]}
      note="Sign in before the period ends if you want to keep your account."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>We received your request to delete your account at Logic Intelligence Technologies. We delete it after this period: <strong>{graceUntil}</strong>.</EmailBody>
        <EmailNotice variant="warning" title="Was this not you?">Please sign in at once, open Settings, Privacy Hub, and cancel the request. Then change your password.</EmailNotice>
        <EmailButton href={`${EMAIL.siteUrl}/settings#privacy`}>Open Privacy Hub</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface SubscriptionCancelledEmailProps {
  recipientName?: string;
  planName?: string;
  accessUntil?: string;
  retentionWindow?: string;
  reactivateUrl?: string;
}

export default function SubscriptionCancelledEmail({
  recipientName = "Vikash",
  planName = "Logic SI Pro",
  accessUntil = "End of current billing period",
  retentionWindow = "Chat & project data preserved",
  reactivateUrl = `${EMAIL.siteUrl}/pricing`,
}: SubscriptionCancelledEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="payment"
      preview={`Your ${planName} subscription cancellation is confirmed.`}
      eyebrow="Your Plan"
      title="Your plan was cancelled"
      facts={[
        { label: "Plan", value: planName },
        { label: "Active Until", value: accessUntil },
        { label: "Your Data", value: retentionWindow },
        { label: "Renewal", value: "Off" },
      ]}
      note="Your account changes to the free plan when the paid period ends."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>We have cancelled your plan <strong>{planName}</strong>. You can use it until <strong>{accessUntil}</strong>. Nothing more is charged.</EmailBody>
        <EmailNotice title="Your data stays">Your conversations and your files stay in your account. You can download or delete them at any time.</EmailNotice>
        <EmailButton href={reactivateUrl}>View Plans</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

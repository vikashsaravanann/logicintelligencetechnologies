import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface AdminDlqCircuitAlertEmailProps {
  recipientName?: string;
  subsystem?: string;
  failureCount?: number;
  summaryText?: string;
}

export default function AdminDlqCircuitAlertEmail({
  recipientName = "Admin Team",
  subsystem = "Email Outbox / Webhook Delivery",
  failureCount = 5,
  summaryText = "Dead-letter threshold reached during automated background retry window.",
}: AdminDlqCircuitAlertEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="notification"
      preview={`${failureCount} messages in ${subsystem} could not be delivered.`}
      eyebrow="System Alert"
      title="Some messages could not be delivered"
      facts={[
        { label: "Part", value: subsystem },
        { label: "Failed", value: String(failureCount) },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody><strong>{failureCount}</strong> messages in <strong>{subsystem}</strong> could not be delivered. {summaryText}</EmailBody>
        <EmailNotice variant="warning" title="Please check">Open Admin, Emails. Read the reason, correct it and send the messages again.</EmailNotice>
        <EmailButton href={`${EMAIL.siteUrl}/admin`}>Open Admin Area</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

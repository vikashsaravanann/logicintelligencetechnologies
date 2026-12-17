import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailNotice,
  EmailTitle,
} from "./components/email-content";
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
      template="B"
      brandLogo="lit"
      design="notification"
      preview={`Operational Alert: ${subsystem} triggered dead-letter threshold (${failureCount}).`}
      heroHeadline="SYSTEM ALERT"
      heroScriptLine={subsystem}
      heroCtaLabel="OPEN ADMIN CONSOLE"
      heroCtaHref={`${EMAIL.siteUrl}/admin`}
      sectionScriptHeading="Operations Watch"
      envelopeSlip={{
        title: "CIRCUIT TELEMETRY",
        rows: [
          { leftLabel: "Subsystem", leftValue: subsystem, rightLabel: "DLQ Count", rightValue: String(failureCount) },
          { leftLabel: "Action", leftValue: "Admin Inspection", rightLabel: "Priority", rightValue: "Elevated" },
        ],
      }}
      envelopeFootnote="Automated email and webhook circuit breakers protect upstream quotas until inspected."
    >
      <EmailContent>
        <EmailTitle>
          Dead-Letter <EmailHighlight>Alert</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          <strong>{subsystem}</strong> flagged <strong>{failureCount}</strong> failed items requiring review. {summaryText}
        </EmailBody>
        <EmailNotice title="Recommended Action">
          Open Admin &rsaquo; Operations / Email Outbox to inspect failure codes and trigger a clean replay after fixing downstream credentials.
        </EmailNotice>
        <EmailButton href={`${EMAIL.siteUrl}/admin`}>Open Admin Console</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

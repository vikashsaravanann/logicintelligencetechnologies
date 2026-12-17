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
      template="B"
      brandLogo="logic-si"
      design="security"
      preview="Your Logic account deletion request has been scheduled with a 14-day safety window."
      heroHeadline="DELETION SCHEDULED"
      heroScriptLine="14-day safety hold active"
      heroCtaLabel="CANCEL DELETION"
      heroCtaHref={`${EMAIL.siteUrl}/settings#privacy`}
      sectionScriptHeading="Account Governance"
      envelopeSlip={{
        title: "PRIVACY REQUEST",
        rows: [
          { leftLabel: "Request ID", leftValue: requestId, rightLabel: "Window", rightValue: graceUntil },
          { leftLabel: "Status", leftValue: "Reversible Hold", rightLabel: "Scope", rightValue: "Full Workspace" },
        ],
      }}
      envelopeFootnote="Sign in anytime before the window closes to restore your chats, assistants, and keys immediately."
    >
      <EmailContent>
        <EmailTitle>
          Account Deletion <EmailHighlight>Scheduled</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We received your request to permanently delete your Logic Intelligence Technologies and Logic Super Intelligence account. Your workspace enters a protective grace window until <strong>{graceUntil}</strong>.
        </EmailBody>
        <EmailNotice title="Didn't Request This?">
          Sign in immediately and open Settings &rsaquo; Privacy Hub to cancel this request and secure your credentials.
        </EmailNotice>
        <EmailButton href={`${EMAIL.siteUrl}/settings#privacy`}>Review Deletion Status</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

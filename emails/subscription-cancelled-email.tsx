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
      template="B"
      brandLogo="lit"
      design="payment"
      preview={`Your ${planName} subscription cancellation is confirmed.`}
      heroHeadline="PLAN CANCELLED"
      heroScriptLine="No future renewals"
      heroCtaLabel="REACTIVATE ANYTIME"
      heroCtaHref={reactivateUrl}
      sectionScriptHeading="Cancellation Record"
      envelopeSlip={{
        title: "SUBSCRIPTION RECORD",
        rows: [
          { leftLabel: "Cancelled Plan", leftValue: planName, rightLabel: "Active Through", rightValue: accessUntil },
          { leftLabel: "Workspace Data", leftValue: retentionWindow, rightLabel: "Auto-Renew", rightValue: "Disabled" },
        ],
      }}
      envelopeFootnote="Your account transitions gracefully to the Included Free plan once the paid window concludes."
    >
      <EmailContent>
        <EmailTitle>
          Subscription <EmailHighlight>Cancelled</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We have cancelled future recurring billing for <strong>{planName}</strong> as requested. You keep full access until <strong>{accessUntil}</strong>.
        </EmailBody>
        <EmailNotice title="Your Data Stays Safe">
          Your conversations, uploaded files, and workspace exports remain accessible under our Data Retention policy, or you can export/delete them anytime.
        </EmailNotice>
        <EmailButton href={reactivateUrl}>Explore Plans Anytime</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

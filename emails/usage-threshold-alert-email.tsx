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

export interface UsageThresholdAlertEmailProps {
  recipientName?: string;
  currentPlan?: string;
  usedPercent?: number;
  resetWindow?: string;
  upgradeUrl?: string;
}

export default function UsageThresholdAlertEmail({
  recipientName = "Vikash",
  currentPlan = "Included (Free)",
  usedPercent = 85,
  resetWindow = "Resets Sunday 00:00 IST",
  upgradeUrl = `${EMAIL.siteUrl}/pricing`,
}: UsageThresholdAlertEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="logic-si"
      design="notification"
      preview={`You have used ${usedPercent}% of your Logic Super Intelligence token allowance.`}
      heroHeadline="USAGE THRESHOLD"
      heroScriptLine="Token quota notice"
      heroCtaLabel="EXPLORE PLANS"
      heroCtaHref={upgradeUrl}
      sectionScriptHeading="Quota Snapshot"
      envelopeSlip={{
        title: "TOKEN QUOTA SUMMARY",
        rows: [
          { leftLabel: "Current Plan", leftValue: currentPlan, rightLabel: "Consumed", rightValue: `${usedPercent}%` },
          { leftLabel: "Reset Cycle", leftValue: resetWindow, rightLabel: "Next Step", rightValue: "Plus / Pro / Max" },
        ],
      }}
      envelopeFootnote="Token usage resets cleanly each cycle with zero surprise overage charges."
    >
      <EmailContent>
        <EmailTitle>
          Token Usage at <EmailHighlight>{usedPercent}%</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your <strong>{currentPlan}</strong> workspace has consumed <strong>{usedPercent}%</strong> of its token budget for the current window.
        </EmailBody>
        <EmailNotice title="Uninterrupted Reasoning">
          Upgrade to Plus, Pro, or Max to unlock higher weekly token throughput across Logic Opus 0.1, Cadence 0.1, and Symphony 0.1.
        </EmailNotice>
        <EmailButton href={upgradeUrl}>View Plans &amp; Quotas</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

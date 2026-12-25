import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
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
      brandLogo="logic-si"
      design="notification"
      preview={`You have used ${usedPercent}% of your Logic Super Intelligence token allowance.`}
      eyebrow="Your Usage"
      title={`You have used ${usedPercent}% of your allowance`}
      facts={[
        { label: "Plan", value: currentPlan },
        { label: "Used", value: `${usedPercent}%` },
        { label: "New Period", value: resetWindow },
      ]}
      note="Your allowance starts again in the next period. Nothing is charged automatically."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>You have used <strong>{usedPercent}%</strong> of the allowance of your plan for this period.</EmailBody>
        <EmailNotice title="Do you need more?">With Plus, Pro or Max you can use Logic Super Intelligence more often.</EmailNotice>
        <EmailButton href={upgradeUrl}>View Plans</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

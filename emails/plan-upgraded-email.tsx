import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow, EmailBulletList } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface PlanUpgradedEmailProps {
  recipientName?: string;
  planName?: "Plus" | "Pro" | "Max" | "Enterprise";
  monthlyQuota?: string;
  billingCycle?: string;
  amountPaid?: string;
  workspaceUrl?: string;
}

export default function PlanUpgradedEmail({
  recipientName = "Vikash",
  planName = "Pro",
  monthlyQuota = "High-priority token allowance + Pro Modes",
  billingCycle = "Monthly",
  amountPaid = "₹1,499",
  workspaceUrl = `${EMAIL.siteUrl}/logic`,
}: PlanUpgradedEmailProps) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="payment"
      preview={`Your Logic Super Intelligence workspace is now upgraded to ${planName}.`}
      eyebrow="Your Plan"
      title={`You now have the ${planName} plan`}
      intro="Your new limits are active now."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Thank you. Your new plan works on every device on which you sign in.</EmailBody>

        <EmailInfoGrid>
          <EmailInfoRow label="Plan" value={planName} />
          <EmailInfoRow label="Allowance" value={monthlyQuota} />
          <EmailInfoRow label="Period" value={billingCycle} />
          <EmailInfoRow label="Amount" value={amountPaid} />
        </EmailInfoGrid>
        <EmailBulletList items={["More use each week and each month", "All five models: Logic Swift 1.0, Core 1.0, Prism 1.0, Forge 1.0 and Apex 1.0", "Memory across your chats, and your own instructions"]} />

        <EmailButton href={workspaceUrl}>Open Your Workspace</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailBulletList,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailInfoGrid,
  EmailInfoRow,
  EmailTitle,
  TemplateAHighlightCard,
} from "./components/email-content";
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
      template="A"
      brandLogo="logic-si"
      design="payment"
      preview={`Your Logic Super Intelligence workspace is now upgraded to ${planName}.`}
      eyebrow="Logic Super Intelligence · Plan Activated"
      heroTitle={`Welcome to Logic SI ${planName}.`}
      heroCaption="Your expanded token limits, full three-model lineup, and advanced modes are active immediately across web, desktop, mobile, and CLI."
      photoOverlayTitle={`Logic SI ${planName} Active`}
      photoOverlaySubtitle="Swift · Core · Prism · Forge · Apex"
      photoOverlayCopy="Full access to Personal Intelligence memory, Task scheduling, Browser research, natural Voice mode, and Canvas artifacts."
      photoOverlayCtaLabel="OPEN PRO WORKSPACE"
      photoOverlayCtaHref={workspaceUrl}
    >
      <EmailContent>
        <EmailTitle>
          Upgraded to <EmailHighlight>{planName} Plan</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Thank you for upgrading your Logic Super Intelligence workspace. Your new allowance and capabilities are live across every device you sign into.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Unlocked"
          cardTitle={`${planName} Capabilities`}
          accentWordLeft="Speed"
          accentWordRight="Depth"
        >
          Expanded weekly &amp; monthly token allowance plus full access to all five models (Swift, Core, Prism, Forge and Apex), Personal Intelligence, and multi-device sync.
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Active Plan" value={`Logic SI ${planName}`} />
          <EmailInfoRow label="Allowance" value={monthlyQuota} />
          <EmailInfoRow label="Billing Cycle" value={billingCycle} />
          <EmailInfoRow label="Amount" value={amountPaid} />
        </EmailInfoGrid>

        <EmailBulletList
          items={[
            "Logic Swift 1.0, Logic Core 1.0, and Logic Apex 1.0 unlocked",
            "Personal Intelligence cross-chat memory and custom assistant instructions",
            "Priority MCP, CLI, API key quotas, and native Desktop/Mobile sync",
          ]}
        />

        <EmailButton href={workspaceUrl}>Start Working in {planName}</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface ProductOnboardingEmailProps {
  recipientName?: string;
  productName?: "Logic Voice" | "Groundline" | "Campus Drivers" | "Health Care";
  workspaceUrl?: string;
  accountCode?: string;
}

export default function ProductOnboardingEmail({
  recipientName = "Partner",
  productName = "Logic Voice",
  workspaceUrl = `${EMAIL.siteUrl}/logicvoice`,
  accountCode = "LIT-PRD-2026-01",
}: ProductOnboardingEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="onboarding"
      preview={`Your access to ${productName} is ready.`}
      note="Do you need help? Reply to this email."
      eyebrow="Welcome"
      title={`Welcome to ${productName}`}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Your access to <strong>{productName}</strong> is ready.</EmailBody>

        <EmailInfoGrid>
          <EmailInfoRow label="Product" value={productName} />
          <EmailInfoRow label="Reference" value={accountCode} />
          <EmailInfoRow label="Address" value={workspaceUrl} />
        </EmailInfoGrid>

        <EmailButton href={workspaceUrl}>Open {productName}</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

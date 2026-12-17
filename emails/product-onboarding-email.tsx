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
      template="A"
      brandLogo="lit"
      design="onboarding"
      preview={`Get started with ${productName} by Logic Intelligence Technologies.`}
      eyebrow={`LIT Product Suite · ${productName}`}
      heroTitle={`Welcome to ${productName}.`}
      heroCaption={`Your dedicated ${productName} environment by Logic Intelligence Technologies is provisioned and ready for rollout.`}
      photoOverlayTitle={productName}
      photoOverlaySubtitle="Production Suite · LIT Coimbatore"
      photoOverlayCopy="Full technical documentation, SLA monitoring, and direct engineering consultation included."
      photoOverlayCtaLabel={`OPEN ${productName.toUpperCase()}`}
      photoOverlayCtaHref={workspaceUrl}
    >
      <EmailContent>
        <EmailTitle>
          Provisioned <EmailHighlight>{productName}</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We prepared your onboarding environment for <strong>{productName}</strong> inside the Logic Intelligence Technologies ecosystem.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Product"
          cardTitle={productName}
          accentWordLeft="Ready"
          accentWordRight="Scale"
        >
          Built alongside Logic Voice, Groundline, Campus Drivers, and Health Care for dependable real-world operations.
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Product" value={productName} />
          <EmailInfoRow label="Reference ID" value={accountCode} />
          <EmailInfoRow label="Portal URL" value={workspaceUrl} />
        </EmailInfoGrid>

        <EmailBulletList
          items={[
            "Dedicated environment routing with HTTPS encryption and audit logs",
            "Unified credentials compatible with your Logic Intelligence Technologies portal",
            "Direct support escalation to our Coimbatore engineering team",
          ]}
        />

        <EmailButton href={workspaceUrl}>Launch {productName}</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

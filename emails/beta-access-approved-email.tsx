import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailInfoGrid,
  EmailInfoRow,
  EmailStepList,
  EmailTitle,
  TemplateAHighlightCard,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface BetaAccessApprovedEmailProps {
  recipientName?: string;
  featureName?: string;
  trackLabel?: string;
  accessUrl?: string;
  referenceId?: string;
}

export default function BetaAccessApprovedEmail({
  recipientName = "Vikash",
  featureName = "iOS TestFlight & Early Access Beta",
  trackLabel = "Beta Track · Logic SI",
  accessUrl = `${EMAIL.siteUrl}/downloads`,
  referenceId = "BETA-2026-0412",
}: BetaAccessApprovedEmailProps) {
  return (
    <EmailLayout
      template="A"
      brandLogo="logic-si"
      design="onboarding"
      preview={`You are approved for ${featureName} on Logic Super Intelligence.`}
      eyebrow="Logic Super Intelligence · Beta Invitation"
      heroTitle="Your Beta access is approved."
      heroCaption={`You can now activate ${featureName} directly from your Logic Intelligence Technologies account.`}
      photoOverlayTitle="Early Access Unlocked"
      photoOverlaySubtitle={featureName}
      photoOverlayCopy="Share feedback or bug screenshots anytime from Logic Settings > Report a Problem."
      photoOverlayCtaLabel="ACTIVATE BETA ACCESS"
      photoOverlayCtaHref={accessUrl}
    >
      <EmailContent>
        <EmailTitle>
          Welcome to <EmailHighlight>{featureName}</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Great news — our engineering team has enabled your account for early preview access to{" "}
          <strong>{featureName}</strong>.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Early Access"
          cardTitle="Beta Onboarding"
          accentWordLeft="Preview"
          accentWordRight="Access"
        >
          Your invitation is tied to your verified account email. No separate coupon or external code is needed to activate.
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Program" value={featureName} />
          <EmailInfoRow label="Track" value={trackLabel} />
          <EmailInfoRow label="Reference ID" value={referenceId} />
        </EmailInfoGrid>

        <EmailStepList
          steps={[
            { title: "Open Logic Downloads", desc: "Visit the Downloads or Logic Connectors page while signed in with this email." },
            { title: "Activate Preview", desc: "Launch or install the beta build / connector directly from the unlocked card." },
            { title: "Share Feedback", desc: "Use Settings → Report a Problem anytime to send diagnostics directly to engineering." },
          ]}
        />

        <EmailButton href={accessUrl}>Open Downloads &amp; Beta Hub</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

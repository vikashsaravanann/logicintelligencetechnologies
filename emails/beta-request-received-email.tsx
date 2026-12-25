import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface BetaRequestReceivedEmailProps {
  recipientName?: string;
  featureName?: string;
  platform?: string;
  sourcePage?: string;
  downloadsUrl?: string;
}

export default function BetaRequestReceivedEmail({
  recipientName = "Partner",
  featureName = "TestFlight iOS Beta & Connectors",
  platform = "iOS 14 Pro",
  sourcePage = "/downloads",
  downloadsUrl = `${EMAIL.siteUrl}/downloads`,
}: BetaRequestReceivedEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="onboarding"
      preview={`We received your beta request for ${featureName}.`}
      eyebrow="Beta Program"
      title="We have received your beta request"
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Thank you. We have received your request for <strong>{featureName}</strong>. When a place is free, we send you an invitation.</EmailBody>
        <EmailNotice title="Until then">You can already use Logic Super Intelligence on the web and put it on your home screen.</EmailNotice>

        <EmailInfoGrid>
          <EmailInfoRow label="Request" value={featureName} />
          <EmailInfoRow label="Device" value={platform} />
        </EmailInfoGrid>

        <EmailButton href={downloadsUrl}>Open Downloads</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

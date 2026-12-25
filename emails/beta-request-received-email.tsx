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
  EmailTitle,
  TemplateAHighlightCard,
} from "./components/email-content";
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
      template="A"
      brandLogo="lit"
      design="onboarding"
      preview={`We received your beta request for ${featureName}.`}
      eyebrow="Logic Intelligence Technologies · Beta Program"
      heroTitle="You’re on the Beta waitlist."
      heroCaption="We have received your beta request. Our engineering team reviews early-access requests in order and will send your activation link shortly."
      photoOverlayTitle="Beta Release Track"
      photoOverlaySubtitle={featureName}
      photoOverlayCopy="Need immediate access while in queue? Install the standalone Safari WebClip (.mobileconfig) or Desktop DMG directly."
      photoOverlayCtaLabel="OPEN DOWNLOADS HUB"
      photoOverlayCtaHref={downloadsUrl}
    >
      <EmailContent>
        <EmailTitle>
          Beta request <EmailHighlight>confirmed</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We recorded your early-access request for <strong>{featureName}</strong>. As soon as your seat opens, you will receive an activation invite automatically.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Queue"
          cardTitle="Registered Request"
          accentWordLeft="Early"
          accentWordRight="Access"
        >
          While our team prepares your beta build, our web workspace and Safari Home Screen launcher are ready immediately.
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Requested Feature" value={featureName} />
          <EmailInfoRow label="Target Platform" value={platform} />
          <EmailInfoRow label="Origin" value={sourcePage} />
        </EmailInfoGrid>

        <EmailButton href={downloadsUrl}>View Instant Installers</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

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

export interface ConnectorEnabledEmailProps {
  recipientName?: string;
  connectorName?: string;
  connectorCategory?: string;
  permissionsSummary?: string;
  settingsUrl?: string;
}

export default function ConnectorEnabledEmail({
  recipientName = "Vikash",
  connectorName = "GitHub Connector (Beta)",
  connectorCategory = "Connectors & Plugins",
  permissionsSummary = "Read repositories, issues, and pull request diffs",
  settingsUrl = `${EMAIL.siteUrl}/settings/connectors`,
}: ConnectorEnabledEmailProps) {
  return (
    <EmailLayout
      template="A"
      brandLogo="logic-si"
      design="onboarding"
      preview={`${connectorName} is enabled in your Logic Super Intelligence workspace.`}
      eyebrow="Logic Super Intelligence · Connectors & Plugins"
      heroTitle={`${connectorName} enabled.`}
      heroCaption="Your workspace can now reference context and execute workflows through this connected integration."
      photoOverlayTitle="Plasmatic Connectors"
      photoOverlaySubtitle={connectorName}
      photoOverlayCopy="Toggle permissions or disconnect integrations anytime inside Logic Settings > Connectors & Plugins."
      photoOverlayCtaLabel="MANAGE CONNECTORS"
      photoOverlayCtaHref={settingsUrl}
    >
      <EmailContent>
        <EmailTitle>
          Enabled <EmailHighlight>{connectorName}</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          You linked <strong>{connectorName}</strong> to your Logic Super Intelligence account.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Integration"
          cardTitle="Active Scopes"
          accentWordLeft="Logic"
          accentWordRight="Sync"
        >
          {permissionsSummary}
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Connector" value={connectorName} />
          <EmailInfoRow label="Section" value={connectorCategory} />
          <EmailInfoRow label="Access" value={permissionsSummary} />
        </EmailInfoGrid>

        <EmailButton href={settingsUrl}>Open Connectors Settings</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

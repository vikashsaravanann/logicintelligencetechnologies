import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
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
      brandLogo="logic-si"
      design="onboarding"
      preview={`${connectorName} is enabled in your Logic Super Intelligence workspace.`}
      eyebrow="Connectors"
      title={`${connectorName} is connected`}
            note="You can change or remove this connection at any time in Settings, Connectors."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>You have connected <strong>{connectorName}</strong> to Logic Super Intelligence. You can now use it in your chats.</EmailBody>

        <EmailInfoGrid>
          <EmailInfoRow label="Connector" value={connectorName} />
          <EmailInfoRow label="Type" value={connectorCategory} />
          <EmailInfoRow label="Permission" value={permissionsSummary} />
        </EmailInfoGrid>

        <EmailButton href={settingsUrl}>Open Connectors</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

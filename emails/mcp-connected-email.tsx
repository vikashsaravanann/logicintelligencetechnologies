import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface McpConnectedEmailProps {
  recipientName?: string;
  appName?: string;
  clientId?: string;
  endpointUrl?: string;
  scopes?: string[];
  connectedAt?: string;
  manageUrl?: string;
}

export default function McpConnectedEmail({
  recipientName = "Vikash",
  appName = "Claude Desktop",
  clientId = "lit_mcp_claude_desktop",
  endpointUrl = `${EMAIL.siteUrl}/api/mcp`,
  scopes = ["mcp:read", "mcp:ask", "mcp:memory:read"],
  connectedAt = "Just now",
  manageUrl = `${EMAIL.siteUrl}/logic`,
}: McpConnectedEmailProps) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="security"
      preview={`${appName} is now connected to Logic Super Intelligence.`}
      eyebrow="Connected Apps"
      title={`${appName} is connected`}
      note="You can remove this app at any time in Settings. If you did not connect it, please remove it at once."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>The app <strong>{appName}</strong> can now use Logic Super Intelligence with your account. What it asks counts towards your allowance.</EmailBody>

        <EmailInfoGrid>
          <EmailInfoRow label="App" value={appName} />
          <EmailInfoRow label="Address" value={endpointUrl} />
          <EmailInfoRow label="Client ID" value={clientId} />
          <EmailInfoRow label="Permissions" value={scopes.join(", ")} />
          <EmailInfoRow label="Connected" value={connectedAt} />
        </EmailInfoGrid>

        <EmailButton href={manageUrl}>Manage Connected Apps</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

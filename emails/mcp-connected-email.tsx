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
  EmailMuted,
  EmailTitle,
  TemplateAHighlightCard,
} from "./components/email-content";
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
      template="A"
      brandLogo="logic-si"
      design="security"
      preview={`${appName} is now connected to Logic Super Intelligence via MCP (OAuth 2.1).`}
      eyebrow="Logic Super Intelligence · Universal MCP Bridge"
      heroTitle={`${appName} is connected to Logic SI.`}
      heroCaption={`Your ${appName} client now has verified OAuth 2.1 PKCE access to Logic Super Intelligence tools, live web research, and your Personal Intelligence workspace.`}
      photoOverlayTitle="Universal MCP Active"
      photoOverlaySubtitle={`${appName} · 7 Verified Tools`}
      photoOverlayCopy="Disconnect any connected MCP application anytime from your Logic Super Intelligence Settings > Public Keys & Connectors."
      photoOverlayCtaLabel="MANAGE CONNECTIONS"
      photoOverlayCtaHref={manageUrl}
    >
      <EmailContent>
        <EmailTitle>
          MCP connected for <EmailHighlight>{appName}</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          A new Model Context Protocol (MCP) integration was authorized for your Logic Super Intelligence account via OAuth 2.1 S256 PKCE.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Connection"
          cardTitle={appName}
          accentWordLeft="Logic"
          accentWordRight="MCP"
        >
          Your connected client can invoke{" "}
          <strong>logic_ask</strong>, <strong>logic_web_research</strong>,{" "}
          <strong>logic_search_lit</strong>, and{" "}
          <strong>logic_analyze_document</strong> cleanly under your account quota.
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Connected App" value={appName} />
          <EmailInfoRow label="MCP Endpoint" value={endpointUrl} />
          <EmailInfoRow label="Client ID" value={clientId} />
          <EmailInfoRow label="Granted Scopes" value={scopes.join(", ")} />
          <EmailInfoRow label="Authorized At" value={connectedAt} />
        </EmailInfoGrid>

        <EmailButton href={manageUrl}>Manage Connected Apps</EmailButton>
        <EmailMuted center>
          If you did not authorize {appName}, open Logic Settings and revoke this connection immediately.
        </EmailMuted>
      </EmailContent>
    </EmailLayout>
  );
}

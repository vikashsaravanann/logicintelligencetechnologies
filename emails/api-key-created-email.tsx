import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailNotice,
  EmailTitle,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface ApiKeyCreatedEmailProps {
  recipientName?: string;
  keyName?: string;
  keyLast4?: string;
  scopes?: string[];
  createdAt?: string;
  consoleUrl?: string;
}

export default function ApiKeyCreatedEmail({
  recipientName = "Vikash",
  keyName = "Production MCP Key",
  keyLast4 = "9F4A",
  scopes = ["messages", "mcp:ask", "files"],
  createdAt = "Just now",
  consoleUrl = `${EMAIL.siteUrl}/console`,
}: ApiKeyCreatedEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="logic-si"
      design="security"
      preview={`New API key "${keyName}" (ending in ${keyLast4}) was created in Logic Console.`}
      heroHeadline="API KEY GENERATED"
      heroScriptLine="Developer credential alert"
      heroCtaLabel="OPEN DEVELOPER CONSOLE"
      heroCtaHref={consoleUrl}
      sectionScriptHeading="Credential Summary"
      envelopeSlip={{
        title: "NEW API KEY RECORD",
        rows: [
          { leftLabel: "Key Label", leftValue: keyName, rightLabel: "Suffix", rightValue: `lsi_live_••••${keyLast4}` },
          { leftLabel: "Scopes", leftValue: scopes.join(", "), rightLabel: "Created", rightValue: createdAt },
        ],
      }}
      envelopeFootnote="Full secret values are hashed immediately and cannot be displayed again."
    >
      <EmailContent>
        <EmailTitle>
          New API Key <EmailHighlight>Created</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          A new secret API key (<code>lsi_live_••••{keyLast4}</code>) was generated under your Developer Console &amp; API Settings.
        </EmailBody>
        <EmailNotice title="Key Handling Rule">
          Store your API key in environment variables only — never commit <code>lsi_live_</code> credentials into Git repositories or client bundles.
        </EmailNotice>
        <EmailButton href={consoleUrl}>Manage API Keys</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

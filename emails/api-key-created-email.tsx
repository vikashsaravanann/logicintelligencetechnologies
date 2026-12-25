import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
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
      brandLogo="logic-si"
      design="security"
      preview={`New API key "${keyName}" (ending in ${keyLast4}) was created in Logic Console.`}
      eyebrow="Security"
      title="A new API key was created"
      facts={[
        { label: "Name", value: keyName },
        { label: "Key", value: `lsi_live_••••${keyLast4}` },
        { label: "Permissions", value: scopes.join(", ") },
        { label: "Created", value: createdAt },
      ]}
      note="The full key is shown only once. If you did not create it, please delete it at once."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>A new API key was created in your Developer Console.</EmailBody>
        <EmailNotice title="Keep it safe">Save the key only in the settings of your server. Never put it into a website, an app or a public repository.</EmailNotice>
        <EmailButton href={consoleUrl}>Manage API Keys</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

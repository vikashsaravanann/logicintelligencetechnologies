import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface ApiKeyRevokedEmailProps {
  recipientName?: string;
  keyName?: string;
  keyLast4?: string;
  revokedAt?: string;
  consoleUrl?: string;
}

export default function ApiKeyRevokedEmail({
  recipientName = "Vikash",
  keyName = "Staging Key",
  keyLast4 = "2C81",
  revokedAt = "Just now",
  consoleUrl = `${EMAIL.siteUrl}/console`,
}: ApiKeyRevokedEmailProps) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="security"
      preview={`API key "${keyName}" ending in ${keyLast4} has been revoked.`}
      eyebrow="Security"
      title="An API key was revoked"
      facts={[
        { label: "Name", value: keyName },
        { label: "Key", value: `lsi_live_••••${keyLast4}` },
        { label: "Status", value: "Revoked" },
        { label: "Time", value: revokedAt },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>The API key <strong>{keyName}</strong> no longer works.</EmailBody>
        <EmailNotice title="Do you still need it?">Programs that used this key have no access now. Create a new key for them in the Developer Console.</EmailNotice>
        <EmailButton href={consoleUrl}>Open Developer Console</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

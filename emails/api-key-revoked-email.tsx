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
      template="B"
      brandLogo="logic-si"
      design="security"
      preview={`API key "${keyName}" ending in ${keyLast4} has been revoked.`}
      heroHeadline="API KEY REVOKED"
      heroScriptLine="Credential deactivated"
      heroCtaLabel="OPEN CONSOLE"
      heroCtaHref={consoleUrl}
      sectionScriptHeading="Revocation Confirmation"
      envelopeSlip={{
        title: "REVOKED CREDENTIAL",
        rows: [
          { leftLabel: "Key Label", leftValue: keyName, rightLabel: "Suffix", rightValue: `lsi_live_••••${keyLast4}` },
          { leftLabel: "Status", leftValue: "Revoked", rightLabel: "Effective", rightValue: revokedAt },
        ],
      }}
      envelopeFootnote="Any scripts or MCP clients still using this token will receive HTTP 401."
    >
      <EmailContent>
        <EmailTitle>
          API Key <EmailHighlight>Revoked</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We permanently deactivated API key <strong>{keyName}</strong> (<code>lsi_live_••••{keyLast4}</code>). Existing requests using this key will no longer authenticate.
        </EmailBody>
        <EmailNotice title="Rotation Tip">
          If this key ran automated cron scripts or MCP bridges, replace it with a freshly issued key from your Developer Console.
        </EmailNotice>
        <EmailButton href={consoleUrl}>Issue Replacement Key</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

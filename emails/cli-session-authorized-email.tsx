import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailMuted,
  EmailNotice,
  EmailTitle,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface CliSessionAuthorizedEmailProps {
  recipientName?: string;
  cliVersion?: string;
  machineLabel?: string;
  ipAddress?: string;
  authorizedAt?: string;
  securityUrl?: string;
}

export default function CliSessionAuthorizedEmail({
  recipientName = "Vikash",
  cliVersion = "@logic-intelligence/cli",
  machineLabel = "macOS Terminal · PKCE Session",
  ipAddress = "Verified Loopback / Browser Consent",
  authorizedAt = "Just now",
  securityUrl = `${EMAIL.siteUrl}/settings/login-history`,
}: CliSessionAuthorizedEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="logic-si"
      design="security"
      preview={`New Logic CLI terminal session authorized for ${machineLabel}.`}
      heroHeadline="CLI SESSION AUTHORIZED"
      heroScriptLine="Terminal access active"
      heroCtaLabel="REVIEW SESSIONS"
      heroCtaHref={securityUrl}
      sectionScriptHeading="Terminal Details"
      envelopeSlip={{
        title: "CLI AUTHORIZATION SLIP",
        rows: [
          { leftLabel: "Client", leftValue: cliVersion, rightLabel: "Authorized", rightValue: authorizedAt },
          { leftLabel: "Environment", leftValue: machineLabel, rightLabel: "Source", rightValue: ipAddress },
        ],
      }}
      envelopeFootnote="PKCE S256 credential minted to ~/.logic/credentials.json. Revoke anytime in Settings."
      espressoRows={[
        { num: "(01)", text: "RUN `logic status` TO CHECK TOKEN QUOTA", href: `${EMAIL.siteUrl}/docs/cli` },
        { num: "(02)", text: "CONNECT `logic mcp` TO YOUR EDITOR", href: `${EMAIL.siteUrl}/docs/mcp` },
        { num: "(03)", text: "REVOKE UNRECOGNIZED SESSIONS IMMEDIATELY", href: securityUrl },
      ]}
    >
      <EmailContent>
        <EmailTitle>
          CLI Session <EmailHighlight>Active</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your Logic Super Intelligence CLI session (<code>logic login</code>) was authorized via Google / LIT OAuth 2.1.
        </EmailBody>
        <EmailNotice title="Session Protection">
          Never share your local <code>~/.logic/credentials.json</code> file. Run <code>logic logout</code> on shared workstations when finished.
        </EmailNotice>
        <EmailButton href={securityUrl}>Inspect Login History</EmailButton>
        <EmailMuted center>
          If you did not run logic login, revoke active sessions immediately.
        </EmailMuted>
      </EmailContent>
    </EmailLayout>
  );
}

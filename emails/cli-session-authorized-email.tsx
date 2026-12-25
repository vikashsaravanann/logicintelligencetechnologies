import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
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
      brandLogo="logic-si"
      design="security"
      preview={`New Logic CLI terminal session authorized for ${machineLabel}.`}
      eyebrow="Security"
      title="The command line is signed in"
      facts={[
        { label: "Program", value: cliVersion },
        { label: "Time", value: authorizedAt },
        { label: "Computer", value: machineLabel },
        { label: "Confirmed In", value: ipAddress },
      ]}
      note="You can end this session at any time in Settings."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>The command-line program of Logic Super Intelligence is now signed in to your account.</EmailBody>
        <EmailNotice variant="warning" title="Was this not you?">Please end this session at once in Settings. On a shared computer, sign out with <strong>logic logout</strong> when you have finished.</EmailNotice>
        <EmailButton href={securityUrl}>See Your Sign-Ins</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

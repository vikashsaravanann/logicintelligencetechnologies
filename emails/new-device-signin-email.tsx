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

export interface NewDeviceSigninEmailProps {
  recipientName?: string;
  deviceLabel?: string;
  locationLabel?: string;
  signedInAt?: string;
}

export default function NewDeviceSigninEmail({
  recipientName = "Vikash",
  deviceLabel = "macOS · Chrome / Logic Desktop",
  locationLabel = "Coimbatore, IN",
  signedInAt = "Just now (IST)",
}: NewDeviceSigninEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="logic-si"
      design="security"
      preview={`Security alert: New sign-in on ${deviceLabel}.`}
      heroHeadline="NEW SIGN-IN"
      heroScriptLine={deviceLabel}
      heroCtaLabel="REVIEW SESSIONS"
      heroCtaHref={`${EMAIL.siteUrl}/settings#login-history`}
      sectionScriptHeading="Security Notice"
      envelopeSlip={{
        title: "SESSION TELEMETRY",
        rows: [
          { leftLabel: "Device", leftValue: deviceLabel, rightLabel: "Location", rightValue: locationLabel },
          { leftLabel: "Time", leftValue: signedInAt, rightLabel: "Status", rightValue: "Authenticated" },
        ],
      }}
      envelopeFootnote="If this was you, no action is needed. Always keep recovery credentials private."
    >
      <EmailContent>
        <EmailTitle>
          New Device <EmailHighlight>Sign-In</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your Logic Super Intelligence account was just signed in from <strong>{deviceLabel}</strong> near <strong>{locationLabel}</strong> ({signedInAt}).
        </EmailBody>
        <EmailNotice title="Unrecognized Sign-In?">
          Open Settings &rsaquo; Login History immediately to revoke active sessions and rotate any API keys.
        </EmailNotice>
        <EmailButton href={`${EMAIL.siteUrl}/settings#login-history`}>Inspect Login History</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

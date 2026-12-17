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

export interface EmailChangeConfirmationEmailProps {
  recipientName?: string;
  newEmail?: string;
  confirmUrl?: string;
}

export default function EmailChangeConfirmationEmail({
  recipientName = "Vikash",
  newEmail = "member@company.com",
  confirmUrl = `${EMAIL.siteUrl}/settings#account`,
}: EmailChangeConfirmationEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="security"
      preview={`Confirm your Logic account email update to ${newEmail}.`}
      heroHeadline="EMAIL UPDATE"
      heroScriptLine="Security confirmation required"
      heroCtaLabel="CONFIRM EMAIL"
      heroCtaHref={confirmUrl}
      sectionScriptHeading="Identity Protection"
      envelopeSlip={{
        title: "CHANGE REQUEST",
        rows: [
          { leftLabel: "Requested Email", leftValue: newEmail, rightLabel: "Valid Window", rightValue: "60 minutes" },
          { leftLabel: "Impact", leftValue: "Login & Receipts", rightLabel: "Protection", rightValue: "Two-Sided Alert" },
        ],
      }}
      envelopeFootnote="Both your previous and new addresses are alerted whenever an email change is initiated."
    >
      <EmailContent>
        <EmailTitle>
          Confirm New <EmailHighlight>Email Address</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We received a request to update your primary Logic Intelligence Technologies email address to <strong>{newEmail}</strong>.
        </EmailBody>
        <EmailNotice title="Did Not Request This Change?">
          Ignore this email and immediately review Login History in Settings to revoke unfamiliar sessions.
        </EmailNotice>
        <EmailButton href={confirmUrl}>Confirm Email Change</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

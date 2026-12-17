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

export interface DataExportReadyEmailProps {
  recipientName?: string;
  exportFormat?: string;
  conversationCount?: number;
  expiresIn?: string;
  exportUrl?: string;
}

export default function DataExportReadyEmail({
  recipientName = "Vikash",
  exportFormat = "JSON Privacy Archive",
  conversationCount = 42,
  expiresIn = "Available in Privacy Hub",
  exportUrl = `${EMAIL.siteUrl}/settings/privacy`,
}: DataExportReadyEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="logic-si"
      design="documents"
      preview="Your Logic Super Intelligence personal data export is ready."
      heroHeadline="DATA EXPORT READY"
      heroScriptLine="Privacy Hub Archive"
      heroCtaLabel="OPEN PRIVACY HUB"
      heroCtaHref={exportUrl}
      sectionScriptHeading="Archive Details"
      envelopeSlip={{
        title: "PRIVACY ARCHIVE SLIP",
        rows: [
          { leftLabel: "Format", leftValue: exportFormat, rightLabel: "Conversations", rightValue: `${conversationCount} threads` },
          { leftLabel: "Access", leftValue: expiresIn, rightLabel: "Scrubbing", rightValue: "Secrets masked" },
        ],
      }}
      envelopeFootnote="Exports include your conversations, memories, and account metadata while keeping API secrets protected."
    >
      <EmailContent>
        <EmailTitle>
          Privacy Export <EmailHighlight>Prepared</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your requested Logic Super Intelligence workspace archive is ready in your authenticated Privacy Hub settings.
        </EmailBody>
        <EmailNotice title="Account Privacy Controls">
          Only your signed-in session can download this archive. You can also manage training export opt-outs from the Privacy Hub anytime.
        </EmailNotice>
        <EmailButton href={exportUrl}>Download in Privacy Hub</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

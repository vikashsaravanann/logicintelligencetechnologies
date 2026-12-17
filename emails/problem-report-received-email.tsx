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

export interface ProblemReportReceivedEmailProps {
  recipientName?: string;
  reportRef?: string;
  category?: string;
  summary?: string;
  hasScreenshot?: boolean;
  reportUrl?: string;
}

export default function ProblemReportReceivedEmail({
  recipientName = "Vikash",
  reportRef = "LIT-BUG-20261217-A1B2",
  category = "Desktop App / UI Diagnostics",
  summary = "Composer focus alignment on mobile screen",
  hasScreenshot = true,
  reportUrl = `${EMAIL.siteUrl}/settings/report`,
}: ProblemReportReceivedEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="notification"
      preview={`Problem report ${reportRef} received by LIT Engineering.`}
      heroHeadline="REPORT RECEIVED"
      heroScriptLine="Engineering diagnostics queued"
      heroCtaLabel="TRACK REPORT"
      heroCtaHref={reportUrl}
      sectionScriptHeading="Ticket Details"
      envelopeSlip={{
        title: "DIAGNOSTIC SLIP",
        rows: [
          { leftLabel: "Reference", leftValue: reportRef, rightLabel: "Category", rightValue: category },
          { leftLabel: "Screenshot", leftValue: hasScreenshot ? "Attached" : "Text only", rightLabel: "Status", rightValue: "Under Review" },
        ],
      }}
      envelopeFootnote="Our engineering desk inspects diagnostics in Coimbatore and responds via Support."
    >
      <EmailContent>
        <EmailTitle>
          Report <EmailHighlight>{reportRef}</EmailHighlight> Logged
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Thank you for submitting <strong>&ldquo;{summary}&rdquo;</strong>. Our engineering team received your report and diagnostic metadata.
        </EmailBody>
        <EmailNotice title="Next Steps">
          You can view real-time engineering status notes directly inside Logic Settings → Report a Problem.
        </EmailNotice>
        <EmailButton href={reportUrl}>View Report Status</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

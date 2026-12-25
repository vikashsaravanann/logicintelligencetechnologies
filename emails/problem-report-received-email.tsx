import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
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
      brandLogo="lit"
      design="notification"
      preview={`Problem report ${reportRef} received by LIT Engineering.`}
      eyebrow="Support"
      title="We have received your report"
      facts={[
        { label: "Reference", value: reportRef },
        { label: "Category", value: category },
        { label: "Screenshot", value: hasScreenshot ? "Attached" : "Text only" },
        { label: "Status", value: "Under Review" },
      ]}
      note="We check your report and answer by email."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Thank you for your report: &ldquo;{summary}&rdquo;.</EmailBody>
        <EmailNotice title="What happens next">You can follow the status in Settings, Report a Problem.</EmailNotice>
        <EmailButton href={reportUrl}>View Status</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

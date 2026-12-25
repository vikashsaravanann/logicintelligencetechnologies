import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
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
      brandLogo="logic-si"
      design="documents"
      preview="Your Logic Super Intelligence personal data export is ready."
      eyebrow="Your Data"
      title="Your data is ready to download"
      facts={[
        { label: "Format", value: exportFormat },
        { label: "Conversations", value: String(conversationCount) },
        { label: "Available", value: expiresIn },
      ]}
      note="The file contains your conversations, memories and account details. Secret keys are not included."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>The copy of your data is ready. You find it in Settings, in the Privacy Hub.</EmailBody>
        <EmailNotice title="Only for you">You can download the file only when you are signed in.</EmailNotice>
        <EmailButton href={exportUrl}>Open Privacy Hub</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

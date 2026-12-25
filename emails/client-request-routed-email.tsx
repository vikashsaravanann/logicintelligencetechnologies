import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface ClientRequestRoutedEmailProps {
  staffName?: string;
  requestType?: string;
  summary?: string;
  clientEmail?: string;
  actionUrl?: string;
}

export default function ClientRequestRoutedEmail({
  staffName = "Team Member",
  requestType = "CLIENT MESSAGE",
  summary = "Client submitted an inquiry regarding project delivery.",
  clientEmail = "client@example.com",
  actionUrl = "https://www.logicintelligencetechnologies.in/admin/command-center",
}: ClientRequestRoutedEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="support"
      preview={`New request from ${clientEmail}: ${requestType}`}
      eyebrow="Client Request"
      title="A client request for you"
    >
      <EmailContent>
        <EmailGreeting name={staffName} />
        <EmailBody>A client has sent a request for a project that you work on. Please answer it in the Admin Control Center.</EmailBody>
        <EmailInfoGrid title="Request">
          <EmailInfoRow label="Category" value={requestType} />
          <EmailInfoRow label="Client" value={clientEmail} />
          <EmailInfoRow label="Summary" value={summary} />
        </EmailInfoGrid>
        <EmailButton href={actionUrl} align="center" showFallbackUrl>Open Request</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

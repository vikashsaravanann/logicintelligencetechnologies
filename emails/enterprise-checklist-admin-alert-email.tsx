import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailBody, EmailMuted, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface EnterpriseChecklistAdminAlertEmailProps {
  recipientName: string;
  recipientEmail: string;
  company?: string;
  confirmationReference: string;
  selectedCount: number;
  adminUrl: string;
  clientNotes?: string;
}

export default function EnterpriseChecklistAdminAlertEmail({
  recipientName,
  recipientEmail,
  company = "—",
  confirmationReference,
  selectedCount,
  adminUrl,
  clientNotes = "None",
}: EnterpriseChecklistAdminAlertEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="notification"
      preview={`${company}: ${selectedCount} of 50 checkpoints selected.`}
      eyebrow="New Checklist"
      title="New checklist from a client"
    >
      <EmailContent>
        <EmailBody>A client has completed the 50-Point Enterprise Deployment Checklist.</EmailBody>
        <EmailInfoGrid title="Submission">
          <EmailInfoRow label="Reference" value={confirmationReference} />
          <EmailInfoRow label="Name" value={recipientName} />
          <EmailInfoRow label="Company" value={company} />
          <EmailInfoRow label="Email" value={recipientEmail} />
          <EmailInfoRow label="Checkpoints" value={`${selectedCount} of 50`} />
          {clientNotes && clientNotes !== "None" ? <EmailInfoRow label="Notes" value={clientNotes} /> : null}
        </EmailInfoGrid>
        <EmailButton href={adminUrl} align="center">Open Checklist</EmailButton>
        <EmailMuted center>Please check the selected points and prepare a proposal when the scope is clear.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

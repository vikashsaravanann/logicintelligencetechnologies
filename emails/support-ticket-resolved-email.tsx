import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailCard, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface SupportTicketResolvedEmailProps {
  recipientName?: string;
  ticketRef?: string;
  subject?: string;
  resolutionSummary?: string;
  resolvedBy?: string;
  supportUrl?: string;
}

export default function SupportTicketResolvedEmail({
  recipientName = "Client",
  ticketRef = "LIT-SUP-2026-0194",
  subject = "Theme inversion & mobile PDF upload behavior",
  resolutionSummary = "Verified and resolved cleanly on production.",
  resolvedBy = "LIT Engineering Support",
  supportUrl = `${EMAIL.siteUrl}/support`,
}: SupportTicketResolvedEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="notification"
      preview={`Support ticket ${ticketRef} has been resolved.`}
      eyebrow="Support"
      title={`Ticket ${ticketRef} is resolved`}
      note="If something is still not right, just reply to this email."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>We have finished the work on your request about <strong>{subject}</strong>.</EmailBody>

        <EmailCard title="What we did">
          {resolutionSummary}
        </EmailCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Ticket" value={ticketRef} />
          <EmailInfoRow label="Topic" value={subject} />
          <EmailInfoRow label="Handled By" value={resolvedBy} />
        </EmailInfoGrid>

        <EmailButton href={supportUrl}>View Your Ticket</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

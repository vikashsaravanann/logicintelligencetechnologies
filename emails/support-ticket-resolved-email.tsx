import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailInfoGrid,
  EmailInfoRow,
  EmailTitle,
  TemplateAHighlightCard,
} from "./components/email-content";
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
      template="A"
      brandLogo="lit"
      design="notification"
      preview={`Support ticket ${ticketRef} has been resolved.`}
      eyebrow="Logic Intelligence Technologies · Support Resolution"
      heroTitle="Your support ticket is resolved."
      heroCaption="Our engineering team closed your ticket after deploying and verifying the resolution."
      photoOverlayTitle="Engineering Support"
      photoOverlaySubtitle={ticketRef}
      photoOverlayCopy="Need further adjustments? Reply directly to this thread or open a follow-up inside Support."
      photoOverlayCtaLabel="OPEN SUPPORT DESK"
      photoOverlayCtaHref={supportUrl}
    >
      <EmailContent>
        <EmailTitle>
          Ticket <EmailHighlight>{ticketRef}</EmailHighlight> resolved
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We completed work on your support request regarding <strong>{subject}</strong>.
        </EmailBody>

        <TemplateAHighlightCard
          headingAbove="Summary"
          cardTitle="Resolution Notes"
          accentWordLeft="Verified"
          accentWordRight="Fixed"
        >
          {resolutionSummary}
        </TemplateAHighlightCard>

        <EmailInfoGrid>
          <EmailInfoRow label="Ticket ID" value={ticketRef} />
          <EmailInfoRow label="Topic" value={subject} />
          <EmailInfoRow label="Handled By" value={resolvedBy} />
        </EmailInfoGrid>

        <EmailButton href={supportUrl}>View Ticket History</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

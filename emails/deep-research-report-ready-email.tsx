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
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface DeepResearchReportReadyEmailProps {
  recipientName?: string;
  topic?: string;
  sourceCount?: number;
  reportUrl?: string;
}

export default function DeepResearchReportReadyEmail({
  recipientName = "Vikash",
  topic = "Enterprise AI Architecture Benchmark",
  sourceCount = 14,
  reportUrl = `${EMAIL.siteUrl}/logic`,
}: DeepResearchReportReadyEmailProps) {
  return (
    <EmailLayout
      template="A"
      brandLogo="logic-si"
      design="workspace"
      preview={`Your Deep Research brief on "${topic}" is ready with ${sourceCount} cited sources.`}
      eyebrow="Logic Super Intelligence · Deep Research"
      heroTitle="Your Deep Research report is ready."
      heroCaption={`Logic Symphony 0.1 finished multi-step verification across ${sourceCount} live sources.`}
      photoOverlayTitle="Research Ready"
      photoOverlaySubtitle={`${sourceCount} Verified Sources`}
      photoOverlayCopy="Open your workspace to inspect citations, export cleanly to PDF, or ask follow-up questions."
      photoOverlayCtaLabel="OPEN REPORT"
      photoOverlayCtaHref={reportUrl}
    >
      <EmailContent>
        <EmailTitle>
          Research Brief <EmailHighlight>Complete</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your Deep Research run for <strong>{topic}</strong> has completed synthesis and verification.
        </EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Topic" value={topic} />
          <EmailInfoRow label="Verified Sources" value={`${sourceCount} citations`} />
          <EmailInfoRow label="Model" value="Logic Symphony 0.1" />
        </EmailInfoGrid>
        <EmailButton href={reportUrl}>Open Research Report</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

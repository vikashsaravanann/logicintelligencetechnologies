import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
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
      brandLogo="logic-si"
      design="workspace"
      preview={`Your Deep Research brief on "${topic}" is ready with ${sourceCount} cited sources.`}
      eyebrow="Deep Research"
      title="Your research report is ready"
      note="You can open the sources, save the report as a PDF, or ask more questions."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Your report about <strong>{topic}</strong> is ready.</EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Topic" value={topic} />
          <EmailInfoRow label="Sources" value={String(sourceCount)} />
          <EmailInfoRow label="Model" value="Logic Apex 1.0" />
        </EmailInfoGrid>
        <EmailButton href={reportUrl}>Open Report</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

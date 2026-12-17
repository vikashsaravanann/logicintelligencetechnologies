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

export interface MemoryImportCompletedEmailProps {
  recipientName?: string;
  importedCount?: number;
  sourceLabel?: string;
  scrubbedCount?: number;
  memoryUrl?: string;
}

export default function MemoryImportCompletedEmail({
  recipientName = "Vikash",
  importedCount = 18,
  sourceLabel = "Workspace Profile & Preferences",
  scrubbedCount = 18,
  memoryUrl = `${EMAIL.siteUrl}/settings/personal-intelligence`,
}: MemoryImportCompletedEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="logic-si"
      design="onboarding"
      preview={`${importedCount} Personal Intelligence memories imported safely.`}
      heroHeadline="MEMORY IMPORTED"
      heroScriptLine="Personal Intelligence synced"
      heroCtaLabel="REVIEW MEMORIES"
      heroCtaHref={memoryUrl}
      sectionScriptHeading="Import Receipt"
      envelopeSlip={{
        title: "MEMORY SYNC SLIP",
        rows: [
          { leftLabel: "Imported Items", leftValue: `${importedCount} facts`, rightLabel: "Source", rightValue: sourceLabel },
          { leftLabel: "PII Safety Scan", leftValue: `${scrubbedCount} verified`, rightLabel: "Isolation", rightValue: "User-scoped" },
        ],
      }}
      envelopeFootnote="All Personal Intelligence facts stay isolated to your account and can be edited or erased anytime."
    >
      <EmailContent>
        <EmailTitle>
          Memory Import <EmailHighlight>Complete</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We successfully imported <strong>{importedCount}</strong> verified preferences into your Personal Intelligence memory store across Logic Opus 0.1, Cadence 0.1, and Symphony 0.1.
        </EmailBody>
        <EmailNotice title="Strict Privacy Boundary">
          Secrets and payment tokens are filtered automatically during import. Manage or delete individual facts anytime in Personal Intelligence settings.
        </EmailNotice>
        <EmailButton href={memoryUrl}>Inspect Personal Intelligence</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

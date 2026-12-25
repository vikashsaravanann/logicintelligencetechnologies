import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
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
      brandLogo="logic-si"
      design="onboarding"
      preview={`${importedCount} Personal Intelligence memories imported safely.`}
      eyebrow="Memory"
      title="Your memories were imported"
      facts={[
        { label: "Imported", value: String(importedCount) },
        { label: "Source", value: sourceLabel },
        { label: "Checked", value: String(scrubbedCount) },
      ]}
      note="Only you can see these memories. You can change or delete them at any time."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>We have imported <strong>{importedCount}</strong> memories. Logic Super Intelligence now uses them in its answers.</EmailBody>
        <EmailNotice title="Your privacy">Passwords, keys and payment details are removed during the import.</EmailNotice>
        <EmailButton href={memoryUrl}>View Your Memories</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface AccountDeletedConfirmationEmailProps {
  recipientName?: string;
  deletedAt?: string;
  certificateRef?: string;
}

export default function AccountDeletedConfirmationEmail({
  recipientName = "Former Member",
  deletedAt = "Just now (IST)",
  certificateRef = "PURGE-2026-4410",
}: AccountDeletedConfirmationEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="security"
      preview="Your Logic Super Intelligence account and workspace data have been permanently erased."
      eyebrow="Your Account"
      title="Your account has been deleted"
      note="Only the payment records that Indian tax law asks us to keep remain stored."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>We have deleted your account, your conversations, your memories, your files and your API keys.</EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Reference" value={certificateRef} />
          <EmailInfoRow label="Completed" value={deletedAt} />
        </EmailInfoGrid>
        <EmailButton href={`${EMAIL.siteUrl}/privacy`}>Read the Privacy Policy</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

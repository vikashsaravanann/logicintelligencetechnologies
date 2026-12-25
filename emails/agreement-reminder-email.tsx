import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface AgreementReminderEmailProps {
  recipientName?: string;
  agreementTitle?: string;
  signUrl?: string;
  dueLabel?: string;
}

export default function AgreementReminderEmail({
  recipientName = "Vikash",
  agreementTitle = "Master Services Agreement · Logic Intelligence Technologies",
  signUrl = `${EMAIL.siteUrl}/settings#billing`,
  dueLabel = "Pending Signature",
}: AgreementReminderEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="documents"
      preview="Your agreement is waiting for your signature."
      eyebrow="Agreement"
      title="Your agreement is waiting for your signature"
      note="After you sign, you receive the signed PDF by email."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>This is a short reminder: your agreement is waiting for your signature.</EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Agreement" value={agreementTitle} />
          <EmailInfoRow label="Status" value={dueLabel} />
        </EmailInfoGrid>
        <EmailButton href={signUrl}>Review &amp; Sign</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

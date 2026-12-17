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
      template="A"
      brandLogo="lit"
      design="documents"
      preview="Reminder: Your digital service agreement is ready for e-signature."
      eyebrow="Logic Intelligence Technologies · Agreements Desk"
      heroTitle="Your agreement awaits signature."
      heroCaption="Sign electronically in under 60 seconds so our engineering team can begin Sprint 1 cleanly."
      photoOverlayTitle="Awaiting Signature"
      photoOverlaySubtitle={dueLabel}
      photoOverlayCopy="Once signed, you receive an immutable SHA-256 verified PDF copy directly in your inbox and portal."
      photoOverlayCtaLabel="SIGN AGREEMENT"
      photoOverlayCtaHref={signUrl}
    >
      <EmailContent>
        <EmailTitle>
          Agreement <EmailHighlight>Signature Reminder</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your digital agreement <strong>{agreementTitle}</strong> is waiting for your e-signature.
        </EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Document" value={agreementTitle} />
          <EmailInfoRow label="Status" value={dueLabel} />
        </EmailInfoGrid>
        <EmailButton href={signUrl}>Review &amp; Sign Now</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

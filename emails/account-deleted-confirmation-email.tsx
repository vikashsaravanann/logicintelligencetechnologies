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
      template="A"
      brandLogo="lit"
      design="security"
      preview="Your Logic Super Intelligence account and workspace data have been permanently erased."
      eyebrow="Logic Intelligence Technologies · Privacy & Erasure"
      heroTitle="Your account has been erased."
      heroCaption="All conversations, Personal Intelligence memories, uploaded files, and active API tokens have been permanently removed."
      photoOverlayTitle="Erasure Complete"
      photoOverlaySubtitle={certificateRef}
      photoOverlayCopy="Only statutory GST/financial ledger records required by Indian tax law remain archived cleanly."
      photoOverlayCtaLabel="PRIVACY POLICY"
      photoOverlayCtaHref={`${EMAIL.siteUrl}/privacy`}
    >
      <EmailContent>
        <EmailTitle>
          Erasure <EmailHighlight>Confirmed</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          This notice confirms that your Logic Intelligence Technologies account deletion completed on <strong>{deletedAt}</strong>.
        </EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Certificate Ref" value={certificateRef} />
          <EmailInfoRow label="Completed At" value={deletedAt} />
          <EmailInfoRow label="Chats & Memories" value="Permanently Erased" />
          <EmailInfoRow label="Rejoin Anytime" value="logicintelligencetechnologies.in" />
        </EmailInfoGrid>
        <EmailButton href={`${EMAIL.siteUrl}/privacy`}>View Data Retention Policy</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

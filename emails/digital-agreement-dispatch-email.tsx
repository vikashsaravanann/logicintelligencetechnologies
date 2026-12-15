import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import {
  EmailContent,
  EmailGreeting,
  EmailTitle,
  EmailBody,
  EmailMuted,
  EmailNotice,
  EmailInfoGrid,
  EmailInfoRow,
  EmailBulletList,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";
import { COMPANY } from "@/config/company";

export interface DigitalAgreementDispatchEmailProps {
  recipientName?: string;
  agreementTitle?: string;
  referenceCode?: string;
  recipientRole?: string;
  recipientOrg?: string;
  effectiveDate?: string;
  compensationOrFee?: string;
  signUrl?: string;
  /** Optional personal note shown under the greeting. */
  personalNote?: string;
  /** Optional plain-English summary of the key terms. */
  highlights?: string[];
  /** Name and role of the person issuing the agreement for LIT. */
  issuedBy?: string;
}

export default function DigitalAgreementDispatchEmail({
  recipientName = "Partner",
  agreementTitle = "Master Services & Engagement Agreement",
  referenceCode = "LIT-AGR-2026-0001",
  recipientRole = "Authorized Signatory",
  recipientOrg = "Client Organization",
  effectiveDate = "Effective Upon Signature",
  compensationOrFee = "Per Executed Schedule",
  signUrl = `${EMAIL.siteUrl}/agreement`,
  personalNote,
  highlights,
  issuedBy,
}: DigitalAgreementDispatchEmailProps) {
  return (
    <EmailLayout
      design="documents"
      preview={`Digital Agreement ready for review and signature: ${agreementTitle} (${referenceCode})`}
    >
      <EmailHeader subBrand="Digital Agreements & Legal Studio" />
      <EmailContent>
        <EmailTitle>Digital Agreement Ready for Signature</EmailTitle>
        <EmailGreeting name={recipientName} />

        <EmailBody>
          {COMPANY.legalName} has prepared your digital agreement{" "}
          <strong>{agreementTitle}</strong> for formal review and cryptographic
          electronic execution.
        </EmailBody>

        {personalNote ? <EmailBody>{personalNote}</EmailBody> : null}
        {highlights && highlights.length ? (
          <>
            <EmailBody>
              <strong>Key terms at a glance</strong>
            </EmailBody>
            <EmailBulletList items={highlights} />
          </>
        ) : null}
        <EmailNotice variant="info">
          Execution seals your signature with a SHA-256 tamper-evident digest and
          verified UTC timestamp.
        </EmailNotice>

        <EmailInfoGrid>
          <EmailInfoRow
            label="Reference Code"
            value={
              <code
                style={{
                  backgroundColor: "#F1E1D6",
                  padding: "2px 7px",
                  borderRadius: "4px",
                  fontFamily: EMAIL.fontMono,
                  fontSize: "12px",
                }}
              >
                {referenceCode}
              </code>
            }
          />
          <EmailInfoRow label="Agreement" value={agreementTitle} />
          <EmailInfoRow label="Role / Capacity" value={recipientRole} />
          {recipientOrg ? <EmailInfoRow label="Organization" value={recipientOrg} /> : null}
          {issuedBy ? <EmailInfoRow label="Issued by" value={issuedBy} /> : null}
          <EmailInfoRow label="Effective Date" value={effectiveDate} />
          <EmailInfoRow label="Schedule / Fee" value={compensationOrFee} isLast />
        </EmailInfoGrid>

        <EmailButton href={signUrl} showFallbackUrl>
          Review &amp; Sign Digital Agreement
        </EmailButton>

        <EmailMuted>
          If you have any questions before signing, reply to this email or contact{" "}
          {COMPANY.email}.
        </EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

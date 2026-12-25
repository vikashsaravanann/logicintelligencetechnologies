import * as React from "react";
import { COMPANY } from "@/config/company";
import { readableDate } from "@/lib/agreements/readable-date";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailCard, EmailInfoGrid, EmailInfoRow, EmailStepList, EmailBulletList } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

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
      brandLogo="lit"
      design="documents"
      preview={`Your agreement is ready to sign: ${agreementTitle} (${referenceCode})`}
      eyebrow="Signature Request"
      title="Your agreement is ready to sign"
      facts={[
        { label: "Reference", value: referenceCode },
        { label: "Effective Date", value: readableDate(effectiveDate) },
        { label: "Signatory", value: recipientName },
        { label: "Organization", value: recipientOrg },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>{personalNote || `${COMPANY.legalName} has prepared the ${agreementTitle} for you. You can read and sign it online, on any phone or computer.`}</EmailBody>
        <EmailButton href={signUrl} align="center">Review &amp; Sign</EmailButton>
        {highlights && highlights.length ? (
          <EmailCard title="What this agreement covers">
            <EmailBulletList items={highlights} />
          </EmailCard>
        ) : null}
        <EmailCard title="How to sign">
          <EmailStepList
            steps={[
              { title: "Read", desc: "Every section of the agreement is on the page. Please take the time you need." },
              { title: "Sign", desc: `Sign in with the email address that received this message, and sign as ${recipientRole}.` },
              { title: "Receive your copy", desc: "Both sides receive the signed copy by email. It has a SHA-256 seal that anyone can check on our website." },
            ]}
          />
        </EmailCard>
        <EmailInfoGrid title="Details">
          <EmailInfoRow label="Agreement" value={agreementTitle} />
          {issuedBy ? <EmailInfoRow label="Issued By" value={issuedBy} /> : null}
          <EmailInfoRow label="Fees" value={compensationOrFee} />
        </EmailInfoGrid>
        <EmailMuted center>Do you have a question before you sign? Reply to this email or write to {COMPANY.email}.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

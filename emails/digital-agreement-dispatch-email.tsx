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
  EmailInfoGrid,
  EmailInfoRow,
  EmailBulletList,
  EmailBand,
  EmailSection,
  EmailCard,
  EmailStepList,
  EmailHeroImage,
  EmailHighlight,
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
  /** Optional picture for the hero (defaults to the document picture). */
  heroSrc?: string;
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
  heroSrc,
}: DigitalAgreementDispatchEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="documents"
      preview={`Your agreement is ready to sign: ${agreementTitle} (${referenceCode})`}
      heroHeadline="SIGNATURE REQUEST"
      heroScriptLine="Digital Agreement Ready"
      heroCtaLabel="REVIEW & SIGN"
      heroCtaHref={signUrl}
      sectionScriptHeading="Agreement Terms"
      envelopeSlip={{
        title: "DIGITAL AGREEMENT SLIP",
        rows: [
          { leftLabel: "Reference", leftValue: referenceCode, rightLabel: "Effective", rightValue: effectiveDate },
          { leftLabel: "Signatory", leftValue: recipientName, rightLabel: "Organization", rightValue: recipientOrg },
        ],
      }}
      envelopeFootnote="Review online and sign cleanly from any phone or computer with SHA-256 verification."
    >
      <EmailHeader />

      <EmailContent>
        <EmailTitle>
          Your agreement is <EmailHighlight>ready to sign</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          {personalNote ||
            `${COMPANY.legalName} has prepared the ${agreementTitle} for you. Read it online and sign in a couple of minutes, from any phone or computer.`}
        </EmailBody>
        <EmailButton href={signUrl}>Review &amp; sign</EmailButton>
      </EmailContent>

      <EmailHeroImage
        src={heroSrc || `${EMAIL.siteUrl}/images/email/hero-documents.jpg?v=20261218`}
        alt={`${agreementTitle} overview`}
      />

      {highlights && highlights.length ? (
        <EmailBand title="What this agreement covers">
          <EmailBulletList items={highlights} onBand />
          <EmailButton href={signUrl} variant="light">
            Read the full agreement
          </EmailButton>
        </EmailBand>
      ) : null}

      <EmailSection title={<>Before you <EmailHighlight>sign</EmailHighlight></>} center>
        <EmailCard>
          <EmailStepList
            steps={[
              {
                title: "Read it in full",
                desc: `Every clause of the ${agreementTitle} is on the page, with nothing hidden in attachments.`,
              },
              {
                title: "Sign online",
                desc: `Sign as ${recipientRole}${recipientOrg ? `, ${recipientOrg}` : ""}. It takes a couple of minutes.`,
              },
              {
                title: "Get your sealed copy",
                desc: "Both parties receive the signed copy by email, sealed with a SHA-256 code that anyone can check on our website.",
              },
            ]}
          />
        </EmailCard>
        <EmailInfoGrid>
          <EmailInfoRow label="Reference" value={referenceCode} />
          {issuedBy ? <EmailInfoRow label="Issued by" value={issuedBy} /> : null}
          <EmailInfoRow label="Effective date" value={effectiveDate} />
          <EmailInfoRow label="Fees" value={compensationOrFee} isLast />
        </EmailInfoGrid>
        <EmailButton href={signUrl} align="center">
          Review &amp; sign
        </EmailButton>
        <EmailMuted center>
          Questions before signing? Reply to this email or write to {COMPANY.email}.
        </EmailMuted>
      </EmailSection>

      <EmailFooter />
    </EmailLayout>
  );
}

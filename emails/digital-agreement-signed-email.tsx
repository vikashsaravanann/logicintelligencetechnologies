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
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";
import { COMPANY } from "@/config/company";

export interface DigitalAgreementSignedEmailProps {
  mode?: "internal" | "signer";
  agreementTitle?: string;
  referenceCode?: string;
  signedName?: string;
  signedRole?: string;
  signedOrg?: string;
  recipientEmail?: string;
  signedAtUtc?: string;
  sha256Hash?: string;
  workspaceStatus?: string;
  actionUrl?: string;
}

export default function DigitalAgreementSignedEmail({
  mode = "signer",
  agreementTitle = "Digital Engagement Agreement",
  referenceCode = "LIT-AGR-2026-0001",
  signedName = "Authorized Signatory",
  signedRole = "Signatory",
  signedOrg = "Organization",
  recipientEmail,
  signedAtUtc = new Date().toISOString(),
  sha256Hash = "SHA256-SEALED",
  workspaceStatus,
  actionUrl,
}: DigitalAgreementSignedEmailProps) {
  const isInternal = mode === "internal";
  const resolvedActionUrl =
    actionUrl || `${EMAIL.siteUrl}${isInternal ? "/admin/agreements" : "/agreement"}`;

  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="documents"
      preview={
        isInternal
          ? `${signedName} digitally signed ${agreementTitle} (${referenceCode}).`
          : `Your electronic signature on ${agreementTitle} (${referenceCode}) is confirmed and SHA-256 sealed.`
      }
      heroHeadline={isInternal ? "AGREEMENT EXECUTED" : "SIGNATURE CONFIRMED"}
      heroScriptLine="SHA-256 Tamper-Evident Seal"
      heroCtaLabel={isInternal ? "OPEN AGREEMENTS ADMIN" : "VIEW SIGNED AGREEMENT"}
      heroCtaHref={resolvedActionUrl}
      sectionScriptHeading="Certificate Slip"
      envelopeSlip={{
        title: "EXECUTION CERTIFICATE",
        rows: [
          { leftLabel: "Reference Code", leftValue: referenceCode, rightLabel: "Signatory", rightValue: signedName },
          { leftLabel: "Organization", leftValue: signedOrg, rightLabel: "Integrity", rightValue: sha256Hash.slice(0, 16) },
        ],
      }}
      envelopeFootnote={`Recorded UTC: ${signedAtUtc}`}
    >
      <EmailHeader
        subBrand={
          isInternal
            ? "Executive Legal Execution Alert"
            : "Executed Digital Agreement Receipt"
        }
      />
      <EmailContent>
        <EmailTitle>
          {isInternal
            ? "Digital Agreement Executed"
            : "Electronic Signature Confirmed"}
        </EmailTitle>

        {!isInternal ? <EmailGreeting name={signedName} /> : null}

        <EmailBody>
          {isInternal ? (
            <>
              <strong>{signedName}</strong>
              {recipientEmail ? <> ({recipientEmail})</> : null} has electronically
              executed <strong>{agreementTitle}</strong>.
            </>
          ) : (
            <>
              Your electronic signature on <strong>{agreementTitle}</strong> with{" "}
              {COMPANY.legalName} has been recorded and cryptographically sealed.
            </>
          )}
        </EmailBody>

        <EmailNotice variant="success">
          Cryptographically sealed with SHA-256 tamper-evident integrity and
          immutable UTC audit record.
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
          <EmailInfoRow label="Signed By" value={signedName} />
          <EmailInfoRow
            label="Role / Org"
            value={`${signedRole}${signedOrg ? ` — ${signedOrg}` : ""}`}
          />
          <EmailInfoRow label="Signed At (UTC)" value={signedAtUtc} />
          {workspaceStatus ? (
            <EmailInfoRow label="Staff Workspace" value={workspaceStatus} />
          ) : null}
          <EmailInfoRow
            label="SHA-256 Digest"
            value={
              <code
                style={{
                  fontFamily: EMAIL.fontMono,
                  fontSize: "11px",
                  wordBreak: "break-all",
                }}
              >
                {sha256Hash}
              </code>
            }
            isLast
          />
        </EmailInfoGrid>

        <EmailButton href={resolvedActionUrl} showFallbackUrl={!isInternal}>
          {isInternal ? "Open Digital Agreements Studio" : "View Executed Agreement"}
        </EmailButton>

        <EmailMuted>
          You can revisit or print the executed agreement copy anytime from this link.
          {/^[0-9a-f]{64}$/.test(sha256Hash) ? (
            <>
              {" "}Anyone can confirm this agreement is genuine at{" "}
              <a href={`${EMAIL.siteUrl}/verify?hash=${sha256Hash}`}>{`${EMAIL.siteUrl.replace(/^https?:\/\//, "")}/verify`}</a>.
            </>
          ) : null}
        </EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

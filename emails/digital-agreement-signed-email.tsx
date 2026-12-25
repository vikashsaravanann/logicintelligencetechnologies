import * as React from "react";
import { COMPANY } from "@/config/company";
import { readableDate } from "@/lib/agreements/readable-date";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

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
  const signedAt = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(signedAtUtc) ? `${readableDate(signedAtUtc.slice(0, 10))}, ${signedAtUtc.slice(11, 16)} UTC` : signedAtUtc;
  const resolvedActionUrl =
    actionUrl || `${EMAIL.siteUrl}${isInternal ? "/admin/agreements" : "/agreement"}`;

  return (
    <EmailLayout
      brandLogo="lit"
      design="documents"
      preview={isInternal ? `${signedName} has signed ${agreementTitle} (${referenceCode}).` : `Your signature on ${agreementTitle} (${referenceCode}) is confirmed.`}
      eyebrow="Agreement Signed"
      title={isInternal ? "An agreement was signed" : "Your signature is confirmed"}
    >
      <EmailContent>
        {!isInternal ? <EmailGreeting name={signedName} /> : null}
        <EmailBody>
          {isInternal ? (
            <><strong>{signedName}</strong>{recipientEmail ? <> ({recipientEmail})</> : null} has signed <strong>{agreementTitle}</strong>.</>
          ) : (
            <>Thank you. Your electronic signature on <strong>{agreementTitle}</strong> with {COMPANY.legalName} is saved and sealed.</>
          )}
        </EmailBody>
        <EmailInfoGrid title="Signature">
          <EmailInfoRow label="Reference" value={referenceCode} />
          <EmailInfoRow label="Agreement" value={agreementTitle} />
          <EmailInfoRow label="Signed By" value={signedName} />
          <EmailInfoRow label="Role" value={`${signedRole}${signedOrg ? `, ${signedOrg}` : ""}`} />
          <EmailInfoRow label="Signed At" value={signedAt} />
          {workspaceStatus ? <EmailInfoRow label="Staff Workspace" value={workspaceStatus} /> : null}
          <EmailInfoRow label="SHA-256 Seal" value={<span style={{ fontFamily: EMAIL.mono, fontSize: "12px", wordBreak: "break-all" }}>{sha256Hash}</span>} />
        </EmailInfoGrid>
        <EmailButton href={resolvedActionUrl} align="center" showFallbackUrl={!isInternal}>{isInternal ? "Open Agreements" : "View Signed Agreement"}</EmailButton>
        <EmailMuted center>
          You can open and print the signed agreement at any time.
          {/^[0-9a-f]{64}$/.test(sha256Hash) ? (
            <>
              {" "}Anyone can confirm that it is genuine at{" "}
              <a href={`${EMAIL.siteUrl}/verify?hash=${sha256Hash}`} style={{ color: EMAIL.colors.text }}>{`${EMAIL.siteUrl.replace(/^https?:\/\//, "")}/verify`}</a>.
            </>
          ) : null}
        </EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

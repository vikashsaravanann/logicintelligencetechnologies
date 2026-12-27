import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailCard, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

export interface QuotationEmailProps {
  recipientName?: string;
  companyName?: string;
  projectTitle?: string;
  quotationRef?: string;
  quotationUrl?: string;
  totalFormatted?: string;
  validUntil?: string;
  selectedServicesCount?: number;
  customMessage?: string;
}

export default function QuotationEmail({
  recipientName = "Client Partner",
  companyName = "Your Organization",
  projectTitle = "Enterprise Web & Cloud Engineering",
  quotationRef = "LIT-QT-2026-0001",
  quotationUrl = `${EMAIL.siteUrl}/quotation/sample-token`,
  totalFormatted,
  validUntil = "30 days from issuance",
  selectedServicesCount,
  customMessage,
}: QuotationEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="documents"
      preview={`Your quotation ${quotationRef} for ${projectTitle} is ready.`}
      eyebrow="Quotation"
      title="Your quotation is ready"
      facts={[
        { label: "Reference", value: quotationRef },
        { label: "Total", value: totalFormatted || "See quotation" },
        { label: "Organization", value: companyName },
        { label: "Valid Until", value: validUntil },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          We have prepared your quotation for <strong>{projectTitle}</strong>
          {selectedServicesCount !== undefined ? ` with ${selectedServicesCount} ${selectedServicesCount === 1 ? "service" : "services"}` : ""}. You can read it online, accept it or ask for changes.
        </EmailBody>
        {customMessage ? <EmailCard title="A note from us">{customMessage}</EmailCard> : null}
        <EmailButton href={quotationUrl} align="center">Review Quotation</EmailButton>
        <EmailInfoGrid title="How you pay">
          <EmailInfoRow label="First payment: 50%" value="After you have signed the agreement and before we start the work" />
          <EmailInfoRow label="Second payment: 50%" value="After you have accepted the result and before the handover" />
        </EmailInfoGrid>
        <EmailMuted center>You pay on our secure payment page with UPI, card or net banking. The invoice and the receipt come by email. Questions? Reply to this email.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

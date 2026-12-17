import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailTitle,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface QuotationApprovedEmailProps {
  recipientName?: string;
  quotationRef?: string;
  projectTitle?: string;
  nextStepUrl?: string;
}

export default function QuotationApprovedEmail({
  recipientName = "Vikash",
  quotationRef = "QT-2026-109",
  projectTitle = "Custom Enterprise AI Integration",
  nextStepUrl = `${EMAIL.siteUrl}/settings#billing`,
}: QuotationApprovedEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="milestone"
      preview={`Quotation ${quotationRef} approved — preparing your agreement & project kickoff.`}
      heroHeadline="SCOPE APPROVED"
      heroScriptLine={quotationRef}
      heroCtaLabel="OPEN CLIENT PORTAL"
      heroCtaHref={nextStepUrl}
      sectionScriptHeading="Next Milestone"
      envelopeSlip={{
        title: "APPROVAL RECORD",
        rows: [
          { leftLabel: "Reference", leftValue: quotationRef, rightLabel: "Project", rightValue: projectTitle },
          { leftLabel: "Next Phase", leftValue: "Agreement & Kickoff", rightLabel: "Status", rightValue: "Approved" },
        ],
      }}
      envelopeFootnote="Our delivery lead is preparing your digital service agreement and kickoff checklist."
    >
      <EmailContent>
        <EmailTitle>
          Quotation <EmailHighlight>Approved</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Thank you for approving quotation <strong>{quotationRef}</strong> for <strong>{projectTitle}</strong>. Your engagement workspace is now advancing to digital agreement dispatch.
        </EmailBody>
        <EmailButton href={nextStepUrl}>Track Onboarding Progress</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

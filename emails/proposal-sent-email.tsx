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
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface ProposalSentEmailProps {
  fullName?: string;
  proposalUrl?: string;
  /** false for scope-only proposals (no amounts); pricing follows in the quotation. */
  priced?: boolean;
}

export default function ProposalSentEmail({
  fullName = "there",
  proposalUrl,
  priced = true,
}: ProposalSentEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="documents"
      preview="Project proposal from Logic Intelligence Technologies"
      heroHeadline="PROPOSAL READY"
      heroScriptLine={priced ? "Architecture & Investment" : "Scope & Timeline"}
      heroCtaLabel="VIEW PROPOSAL"
      heroCtaHref={proposalUrl || EMAIL.siteUrl}
      sectionScriptHeading="Proposal Brief"
    >
      <EmailHeader />
      <EmailContent>
        <EmailTitle>Your proposal is ready</EmailTitle>
        <EmailGreeting name={fullName} />
        <EmailBody>
          {priced
            ? "We have prepared a detailed proposal for your project. Review the scope, timeline, and investment below."
            : "We have prepared a proposal for your project with the scope, deliverables and timeline we discussed. Once it looks right to you, we will send your quotation with pricing, maintenance plan options and secure online payment."}
        </EmailBody>
        <EmailButton href={proposalUrl || EMAIL.siteUrl}>View proposal</EmailButton>
        <EmailMuted>— Logic Intelligence Technologies</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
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
      brandLogo="lit"
      design="documents"
      preview="Project proposal from Logic Intelligence Technologies"
      eyebrow="Proposal"
      title="Your proposal is ready"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>
          {priced
            ? "We have prepared the proposal for your project. It shows the scope, the timeline and the price."
            : "We have prepared the proposal for your project with the scope, the results and the timeline that we discussed. When you agree, we send you the quotation with the prices."}
        </EmailBody>
        <EmailButton href={proposalUrl || EMAIL.siteUrl}>View Proposal</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

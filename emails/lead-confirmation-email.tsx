import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import {
  EmailContent,
  EmailGreeting,
  EmailBody,
  EmailMuted,
  TemplateAHighlightCard,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

interface LeadConfirmationEmailProps {
  fullName?: string;
  service?: string;
}

export const LeadConfirmationEmail = ({
  fullName = "there",
  service = "your enquiry",
}: LeadConfirmationEmailProps) => {
  return (
    <EmailLayout
      template="A"
      brandLogo="lit"
      design="transactional"
      preview="We've received your request — Logic Intelligence Technologies"
      eyebrow="Engineering Desk · Intake Logged"
      heroTitle="We've received your request."
      photoOverlayCtaLabel="VIEW PRICING & SERVICES"
      photoOverlayCtaHref={`${EMAIL.siteUrl}/pricing`}
    >
      <EmailHeader />
      <EmailContent>
        <EmailGreeting name={fullName} />
        <TemplateAHighlightCard cardTitle="Enquiry Logged">
          <EmailBody>
            Thank you for contacting Logic Intelligence Technologies. Your request
            regarding <strong>{service}</strong> is now with our engineering team.
          </EmailBody>
          <EmailBody>
            We&apos;ll review your scope and follow up directly by email. Reply anytime if you&apos;d like to share additional documents.
          </EmailBody>
        </TemplateAHighlightCard>
        <EmailMuted center>— Logic Intelligence Technologies</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
};

export default LeadConfirmationEmail;

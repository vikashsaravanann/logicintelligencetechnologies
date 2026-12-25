import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { REPLY_TIME } from "@/config/reply-times";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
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
      brandLogo="lit"
      design="transactional"
      preview="We have received your enquiry and will answer you by email."
      eyebrow="Your Enquiry"
      title="We have received your enquiry"
      action={{ label: "See Services and Prices", href: `${EMAIL.siteUrl}/pricing` }}
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>Thank you for writing to Logic Intelligence Technologies. We have received your enquiry about <strong>{service}</strong>.</EmailBody>
        <EmailBody>We read it and answer you by email {REPLY_TIME.enquiry}. To add something or to send documents, reply to this email.</EmailBody>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
};

export default LeadConfirmationEmail;

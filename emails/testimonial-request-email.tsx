import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface TestimonialRequestEmailProps {
  fullName?: string;
  reviewLink?: string;
}

export default function TestimonialRequestEmail({
  fullName = "there",
  reviewLink,
}: TestimonialRequestEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="support"
      preview="How did we do? We would value your feedback"
      eyebrow="Your Feedback"
      title="We would value your feedback"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>Were you happy with our work? A few words from you help other people to decide.</EmailBody>
        <EmailButton href={reviewLink || `${EMAIL.siteUrl}/contact`}>
          Share Feedback
        </EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

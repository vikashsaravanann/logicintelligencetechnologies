import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailContent, EmailBody } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

interface Props {
  email?: string;
  unsubscribeUrl?: string;
}

export default function NewsletterConfirmationEmail({
  email,
  unsubscribeUrl,
}: Props) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="welcome"
      preview="You're subscribed to Logic Intelligence Technologies"
      eyebrow="Newsletter"
      title="Your subscription is confirmed"
      action={{ label: "Open Logic Super Intelligence", href: `${EMAIL.siteUrl}/logic` }}
    >
      <EmailContent>
        <EmailBody>Thank you. You now receive news about our products and our work{email ? <> at <strong>{email}</strong></> : null}.</EmailBody>
      </EmailContent>
      <EmailFooter unsubscribeUrl={unsubscribeUrl} />
    </EmailLayout>
  );
}

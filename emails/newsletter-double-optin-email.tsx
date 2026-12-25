import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailBody, EmailMuted } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

interface Props {
  email?: string;
  confirmUrl: string;
  requestedAt?: string;
}

export default function NewsletterDoubleOptinEmail({
  email,
  confirmUrl,
  requestedAt,
}: Props) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="verification"
      preview="Confirm your subscription"
      eyebrow="Newsletter"
      title="Confirm your subscription"
      facts={[
        { label: "Subscriber", value: email || "Your Email" },
        { label: "Requested", value: requestedAt || "Today" },
      ]}
    >
      <EmailContent>
        <EmailBody>
          Please confirm that you want to receive updates from Logic Intelligence
          Technologies{email ? <> for <strong>{email}</strong></> : null}.
        </EmailBody>
        {requestedAt ? <EmailMuted>Request time: {requestedAt}</EmailMuted> : null}
        <EmailButton href={confirmUrl || EMAIL.siteUrl}>Confirm subscription</EmailButton>
        <EmailMuted>
          If you did not request this, you can ignore this email.
        </EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

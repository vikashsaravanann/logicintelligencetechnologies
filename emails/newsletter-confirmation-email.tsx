import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailContent, EmailBody, EmailMuted, TemplateAHighlightCard } from "./components/email-content";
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
      template="A"
      brandLogo="logic-si"
      design="welcome"
      preview="You're subscribed to Logic Intelligence Technologies"
      eyebrow="Newsletter & Product Releases"
      heroTitle="Subscription Confirmed."
      photoOverlayTitle="Product Releases"
      photoOverlaySubtitle="Logic Voice · Groundline · Campus Drivers · Health Care"
      photoOverlayCtaLabel="OPEN LOGIC SI"
      photoOverlayCtaHref={`${EMAIL.siteUrl}/logic`}
    >
      <EmailHeader />
      <EmailContent>
        <TemplateAHighlightCard cardTitle="Active Subscription">
          <EmailBody>
            You&apos;re on the list for updates from Logic Intelligence Technologies
            {email ? <> ({email})</> : null}. We&apos;ll only send relevant product and engineering news.
          </EmailBody>
        </TemplateAHighlightCard>
        <EmailMuted center>You can unsubscribe at any time using the link below.</EmailMuted>
      </EmailContent>
      <EmailFooter unsubscribeUrl={unsubscribeUrl} />
    </EmailLayout>
  );
}

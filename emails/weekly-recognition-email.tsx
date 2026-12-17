import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, TemplateAHighlightCard } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

interface Props {
  fullName?: string;
  actionUrl?: string;
  dashboardUrl?: string;
  unsubscribeUrl?: string;
  detail?: string;
}

export function WeeklyRecognitionEmail({
  fullName = "there",
  actionUrl,
  dashboardUrl,
  unsubscribeUrl,
  detail,
}: Props) {
  const target = dashboardUrl || actionUrl || EMAIL.siteUrl;
  return (
    <EmailLayout
      template="A"
      brandLogo="logic-si"
      design="milestone"
      preview="Weekly recognition — Logic Intelligence Technologies"
      eyebrow="Weekly Workspace Highlight"
      heroTitle="Celebrating momentum across your workspace."
      photoOverlayCtaLabel="VIEW DETAILS"
      photoOverlayCtaHref={target}
    >
      <EmailHeader />
      <EmailContent>
        <EmailGreeting name={fullName} />
        <TemplateAHighlightCard
          headingAbove="Our"
          cardTitle="Weekly Recognition"
          accentWordLeft="Team"
          accentWordRight="Impact"
        >
          <EmailBody>A short note of recognition from the engineering team.</EmailBody>
          {detail ? <EmailBody>{detail}</EmailBody> : null}
        </TemplateAHighlightCard>
        <EmailButton href={target}>
          View details
        </EmailButton>
        <EmailMuted center>— Logic Intelligence Technologies</EmailMuted>
      </EmailContent>
      <EmailFooter unsubscribeUrl={unsubscribeUrl} />
    </EmailLayout>
  );
}

export default WeeklyRecognitionEmail;

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailCard } from "./components/email-content";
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
      brandLogo="logic-si"
      design="milestone"
      preview="Weekly recognition — Logic Intelligence Technologies"
      eyebrow="Your Week"
      title="Your week at a glance"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>Thank you for your work this week.</EmailBody>
        {detail ? <EmailCard title="This week">{detail}</EmailCard> : null}
        <EmailButton href={target}>
          View Details
        </EmailButton>
      </EmailContent>
      <EmailFooter unsubscribeUrl={unsubscribeUrl} />
    </EmailLayout>
  );
}

export default WeeklyRecognitionEmail;

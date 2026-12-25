import * as React from "react";
import { REPLY_TIME } from "@/config/reply-times";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailCard, EmailInfoGrid, EmailInfoRow, EmailStepList } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

export interface JobApplicationEmailProps {
  fullName?: string;
  role?: string;
  /** Alias used by careers apply route */
  seat?: string;
  applicationRef?: string;
  city?: string;
}

export default function JobApplicationEmail({
  fullName = "there",
  role,
  seat,
  applicationRef,
  city,
}: JobApplicationEmailProps) {
  const appliedRole = role || seat || "Engineering Seat";

  return (
    <EmailLayout
      brandLogo="lit"
      design="transactional"
      preview={`We have received your application for ${appliedRole}.`}
      eyebrow="Careers"
      title="We have received your application"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>Thank you for your application for <strong>{appliedRole}</strong> at Logic Intelligence Technologies. We read it and contact you <strong>{REPLY_TIME.application}</strong>. You do not need to apply for this role again.</EmailBody>
        <EmailInfoGrid title="Your application">
          {applicationRef ? <EmailInfoRow label="Reference" value={applicationRef} /> : null}
          <EmailInfoRow label="Role" value={appliedRole} />
          {city ? <EmailInfoRow label="City" value={city} /> : null}
          <EmailInfoRow label="Status" value="Received, under review" />
        </EmailInfoGrid>
        <EmailCard title="What happens next">
          <EmailStepList
            steps={[
              { title: "Review", desc: "We look at your work, your projects and your CV." },
              { title: "Conversation", desc: "If your profile fits, we invite you to a call." },
              { title: "Offer", desc: "If we both agree, you receive a digital agreement and your staff workspace." },
            ]}
          />
        </EmailCard>
        <EmailButton href={`${EMAIL.siteUrl}/jobs`} variant="secondary" align="center">View Open Roles</EmailButton>
        <EmailMuted center>To send a newer CV or a link to a project, reply to this email.</EmailMuted>
      </EmailContent>
      <EmailFooter signature="The Hiring Team" />
    </EmailLayout>
  );
}

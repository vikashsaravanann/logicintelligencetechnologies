import * as React from "react";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface StaffPasswordChangedEmailProps {
  recipientName?: string;
  recipientEmail?: string;
  employeeCode?: string | null;
  changedAt?: string;
  eventReference?: string;
  supportUrl?: string;
}

export default function StaffPasswordChangedEmail({
  recipientName = "Team Member",
  recipientEmail = "member@logicintelligencetechnologies.in",
  employeeCode = null,
  changedAt = new Date().toISOString(),
  eventReference = "SEC-0000",
  supportUrl = "https://www.logicintelligencetechnologies.in/login",
}: StaffPasswordChangedEmailProps) {
  const when = (() => {
    try {
      return new Date(changedAt).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return changedAt;
    }
  })();

  return (
    <EmailLayout
      brandLogo="lit"
      design="workspace"
      preview="The password of your staff account was changed."
      eyebrow="Security"
      title="Your password was changed"
      action={{ label: "Open Staff Sign-In", href: supportUrl }}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>The password of your staff account at Logic Intelligence Technologies was changed. If you did this, you need to do nothing more.</EmailBody>
        <EmailInfoGrid title="Change">
          <EmailInfoRow label="Account" value={recipientEmail} />
          {employeeCode ? <EmailInfoRow label="Employee Code" value={employeeCode} /> : null}
          <EmailInfoRow label="Changed At" value={`${when} IST`} />
          <EmailInfoRow label="Reference" value={eventReference} />
        </EmailInfoGrid>
        <EmailNotice variant="warning" title="Was this not you?">Please inform the founder at once, so that your account can be protected.</EmailNotice>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

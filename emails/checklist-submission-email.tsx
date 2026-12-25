import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

interface Props {
  email: string;
  type?: string;
  answers?: string[];
  submissionDate?: string;
}

export default function ChecklistSubmissionEmail({ email, type, answers, submissionDate }: Props) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="notification"
      preview={`Checklist request from ${email}`}
      eyebrow="New Request"
      title="New checklist request"
    >
      <EmailContent>
        <EmailBody>Someone has sent the checklist form on the website.</EmailBody>
        <EmailInfoGrid title="Request">
          <EmailInfoRow label="Email" value={email} />
          {type ? <EmailInfoRow label="Type" value={type} /> : null}
          {submissionDate ? <EmailInfoRow label="Sent" value={submissionDate} /> : null}
          {answers && answers.length > 0 ? <EmailInfoRow label="Answers" value={answers.join(", ")} /> : null}
        </EmailInfoGrid>
        <EmailButton href={`${EMAIL.siteUrl}/admin/leads`} align="center">Open Enquiries</EmailButton>
        <EmailButton href={`${EMAIL.siteUrl}/admin/command-center`} variant="secondary" align="center">Open Admin Dashboard</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

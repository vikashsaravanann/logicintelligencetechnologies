import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailBody, EmailMuted, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

interface NewLeadNotificationEmailProps {
  fullName?: string;
  companyName?: string;
  email?: string;
  phone?: string;
  service?: string;
  requirements?: string;
  submissionDate?: string;
  Budget?: string;
  budget?: string;
  secondaryActionUrl?: string;
  secondaryActionLabel?: string;
}

export const NewLeadNotificationEmail = ({
  fullName,
  companyName,
  email,
  phone,
  service,
  requirements,
  submissionDate,
  Budget,
  budget,
  secondaryActionUrl,
  secondaryActionLabel,
}: NewLeadNotificationEmailProps) => {
  const isCareers = Boolean(service?.startsWith("Jobs —") || secondaryActionUrl?.includes("/admin/careers"));
  const adminDashboardUrl = `${EMAIL.siteUrl}/admin/command-center`;
  const resolvedSecondaryUrl =
    secondaryActionUrl || (isCareers ? `${EMAIL.siteUrl}/admin/careers` : `${EMAIL.siteUrl}/admin/leads`);
  const resolvedSecondaryLabel =
    secondaryActionLabel || (isCareers ? "Open Applications" : "Open Enquiries");

  return (
    <EmailLayout
      brandLogo="lit"
      design="notification"
      preview={`${isCareers ? "New application" : "New enquiry"}: ${fullName || "unknown"}${service ? `, ${service}` : ""}`}
      eyebrow={isCareers ? "Careers" : "New Enquiry"}
      title={isCareers ? "New job application" : "New website enquiry"}
    >
      <EmailContent>
        <EmailBody>{isCareers ? "Someone has applied for a role on the website." : "Someone has sent an enquiry on the website."}</EmailBody>
        <EmailInfoGrid title={isCareers ? "Application" : "Enquiry"}>
          <EmailInfoRow label="Name" value={fullName ?? "—"} />
          <EmailInfoRow label="Email" value={email ?? "—"} />
          {phone ? <EmailInfoRow label="Phone" value={phone} /> : null}
          {companyName ? <EmailInfoRow label={isCareers ? "Role" : "Company"} value={companyName} /> : null}
          {service ? <EmailInfoRow label="Service" value={service} /> : null}
          {Budget || budget ? <EmailInfoRow label="Budget" value={Budget || budget} /> : null}
          {submissionDate ? <EmailInfoRow label="Sent" value={submissionDate} /> : null}
          {requirements ? <EmailInfoRow label="Message" value={requirements} /> : null}
        </EmailInfoGrid>
        <EmailButton href={resolvedSecondaryUrl} align="center">{resolvedSecondaryLabel}</EmailButton>
        <EmailButton href={adminDashboardUrl} variant="secondary" align="center">Open Admin Dashboard</EmailButton>
        <EmailMuted center>Your reply to this email goes to the person who wrote to us.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
};

export default NewLeadNotificationEmail;

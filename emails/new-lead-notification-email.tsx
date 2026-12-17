import { Text, Section, Row, Column } from "@react-email/components";
import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import {
  EmailContent,
  EmailTitle,
  EmailBody,
  EmailMuted,
  softBoxStyle,
} from "./components/email-content";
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
    secondaryActionLabel || (isCareers ? "Open Careers Applications" : "Open Leads");

  return (
    <EmailLayout
      template="A"
      brandLogo="lit"
      design="notification"
      preview={`${isCareers ? "New Careers Application" : "New lead"}: ${fullName || "unknown"}${service ? ` — ${service}` : ""}`}
      eyebrow={isCareers ? "Careers & Talent Intake" : "Internal Lead Intake"}
      heroTitle={isCareers ? "New Careers Application" : "New Website Enquiry"}
      photoOverlayCtaLabel="OPEN COMMAND CENTER"
      photoOverlayCtaHref={adminDashboardUrl}
    >
      <EmailHeader subBrand={isCareers ? "Careers & Talent Intake" : undefined} />
      <EmailContent>
        <EmailTitle>
          {isCareers ? "New Careers Application" : "New website enquiry"}
        </EmailTitle>
        <EmailBody>
          {isCareers
            ? "A candidate submitted an application via the Careers portal."
            : "A new lead was submitted on the website."}
        </EmailBody>
        <Section style={softBoxStyle}>
          <InfoRow label="Name" value={fullName} />
          <InfoRow label="Email" value={email} />
          {phone ? <InfoRow label="Phone" value={phone} /> : null}
          {companyName ? <InfoRow label={isCareers ? "Applied Role" : "Company"} value={companyName} /> : null}
          {service ? <InfoRow label="Service" value={service} /> : null}
          {submissionDate ? (
            <InfoRow label="Submitted" value={submissionDate} />
          ) : null}
          {requirements ? (
            <InfoRow label="Details" value={requirements} />
          ) : null}
          {Budget || budget ? (
            <InfoRow label="Budget" value={Budget || budget} />
          ) : null}
        </Section>
        <EmailButton href={adminDashboardUrl}>Open Admin Dashboard</EmailButton>
        <EmailButton href={resolvedSecondaryUrl} variant="secondary">
          {resolvedSecondaryLabel}
        </EmailButton>
        <EmailMuted>
          Reply-To is set to the customer email when available.
        </EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
};

function InfoRow({ label, value }: { label: string; value?: string }) {
  return (
    <Row style={{ marginBottom: "8px" }}>
      <Column style={{ width: "110px", verticalAlign: "top" as const }}>
        <Text style={labelText}>{label}</Text>
      </Column>
      <Column>
        <Text style={valueText}>{value ?? "—"}</Text>
      </Column>
    </Row>
  );
}

const labelText = {
  color: EMAIL.colors.muted,
  fontSize: "13px",
  margin: "0",
  fontFamily: EMAIL.fontSans,
};
const valueText = {
  color: EMAIL.colors.text,
  fontSize: "13px",
  margin: "0",
  fontFamily: EMAIL.fontSans,
  wordBreak: "break-word" as const,
};

export default NewLeadNotificationEmail;

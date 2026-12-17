import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import {
  EmailContent,
  EmailGreeting,
  EmailTitle,
  EmailBody,
  EmailMuted,
  EmailNotice,
  EmailInfoGrid,
  EmailInfoRow,
  EmailStepList,
} from "./components/email-content";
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
      template="A"
      brandLogo="lit"
      design="transactional"
      preview={`Application received for ${appliedRole} — Logic Intelligence Technologies`}
      eyebrow="Careers & Engineering Talent"
      heroTitle={`Application Received for ${appliedRole}`}
      photoOverlayCtaLabel="VIEW OPEN ROLES"
      photoOverlayCtaHref={`${EMAIL.siteUrl}/jobs`}
    >
      <EmailHeader subBrand="Careers & Engineering Talent" />
      <EmailContent>
        <EmailTitle>Application Received</EmailTitle>
        <EmailGreeting name={fullName} />

        <EmailBody>
          Thank you for applying for <strong>{appliedRole}</strong> at Logic
          Intelligence Technologies. Your application has been logged with our
          engineering leadership team.
        </EmailBody>

        <EmailNotice variant="success">
          Your submission and credentials are queued for technical review.
        </EmailNotice>

        <EmailInfoGrid>
          {applicationRef ? (
            <EmailInfoRow
              label="Reference ID"
              value={
                <code
                  style={{
                    backgroundColor: "#F1E1D6",
                    padding: "2px 7px",
                    borderRadius: "4px",
                    fontFamily: EMAIL.fontMono,
                    fontSize: "12px",
                  }}
                >
                  {applicationRef}
                </code>
              }
            />
          ) : null}
          <EmailInfoRow label="Applied Role" value={appliedRole} />
          {city ? <EmailInfoRow label="Location" value={city} /> : null}
          <EmailInfoRow label="Status" value="Received · Under Review" isLast />
        </EmailInfoGrid>

        <EmailStepList
          steps={[
            {
              title: "Architecture & Portfolio Review",
              desc: "Our hiring leads review your shipped work, systems impact, and CV.",
            },
            {
              title: "Engineering Conversation",
              desc: "Shortlisted applicants are invited for a focused technical & 90-day ownership call.",
            },
            {
              title: "Digital Offer & Onboarding",
              desc: "Approved candidates receive a SHA-256 sealed Digital Agreement & private Staff Workspace.",
            },
          ]}
        />

        <EmailButton href={`${EMAIL.siteUrl}/jobs`} variant="secondary">
          View Open Roles
        </EmailButton>

        <EmailMuted>
          Reply directly to this email if you would like to share an updated CV or
          project link.
        </EmailMuted>
      </EmailContent>
      <EmailFooter signature="Engineering Hiring Team" />
    </EmailLayout>
  );
}

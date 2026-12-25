import * as React from "react";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailNotice, EmailCard, EmailBulletList } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface SelectedPointSummary {
  number: number;
  title: string;
  phase: number | string;
}

export interface EnterpriseChecklistSubmissionReceiptEmailProps {
  recipientName?: string;
  confirmationReference: string;
  selectedCount: number;
  selectedPoints?: SelectedPointSummary[];
}

export default function EnterpriseChecklistSubmissionReceiptEmail({
  recipientName = "there",
  confirmationReference,
  selectedCount,
  selectedPoints = [],
}: EnterpriseChecklistSubmissionReceiptEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="transactional"
      preview={`We have received your ${selectedCount} checkpoints. Reference: ${confirmationReference}`}
      eyebrow="Checklist"
      title="We have received your checklist"
      facts={[
        { label: "Reference", value: confirmationReference },
        { label: "Checkpoints", value: `${selectedCount} of 50` },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Thank you for your selection from the 50-Point Enterprise Deployment Checklist. It is saved.</EmailBody>
        {selectedPoints.length > 0 ? (
          <EmailCard title="Your selected points">
            <EmailBulletList
              items={[
                ...selectedPoints.slice(0, 15).map((point) => `Point ${String(point.number).padStart(2, "0")}: ${point.title}`),
                ...(selectedPoints.length > 15 ? [`and ${selectedPoints.length - 15} more points`] : []),
              ]}
            />
          </EmailCard>
        ) : null}
        <EmailNotice title="What happens next">Our team reads your selection. We then contact you to discuss it, or we send you a written proposal.</EmailNotice>
        <EmailMuted center>Please keep the reference. To change your selection, reply to this email.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}

import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailNotice,
  EmailTitle,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface ConsultationRescheduledEmailProps {
  recipientName?: string;
  bookingReference?: string;
  previousSlot?: string;
  newDateTime?: string;
  meetingLink?: string;
}

export default function ConsultationRescheduledEmail({
  recipientName = "Client",
  bookingReference = "LIT-CON-2026-0891",
  previousSlot = "Original Requested Slot",
  newDateTime = "Friday · 04:00 PM IST",
  meetingLink = `${EMAIL.siteUrl}/book-consultation`,
}: ConsultationRescheduledEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="transactional"
      preview={`Consultation ${bookingReference} rescheduled to ${newDateTime}.`}
      heroHeadline="SESSION RESCHEDULED"
      heroScriptLine="Updated consultation slot"
      heroCtaLabel="OPEN BOOKING DETAILS"
      heroCtaHref={meetingLink}
      sectionScriptHeading="Updated Schedule"
      envelopeSlip={{
        title: "REVISED CONSULTATION SLIP",
        rows: [
          { leftLabel: "Reference", leftValue: bookingReference, rightLabel: "New Slot", rightValue: newDateTime },
          { leftLabel: "Previous", leftValue: previousSlot, rightLabel: "Fee Status", rightValue: "₹49 Paid · Carried" },
        ],
      }}
      envelopeFootnote="No additional ₹49 booking fee applies when rescheduling a confirmed consultation."
    >
      <EmailContent>
        <EmailTitle>
          Consultation <EmailHighlight>Rescheduled</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your ₹49 Engineering Consultation booking (<strong>{bookingReference}</strong>) has been moved to <strong>{newDateTime}</strong>.
        </EmailBody>
        <EmailNotice title="Session Preparation">
          Bring any wireframes, API specs, or project checklists — our Coimbatore engineering lead will review architecture, timeline, and budget with you live.
        </EmailNotice>
        <EmailButton href={meetingLink}>View Updated Session</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

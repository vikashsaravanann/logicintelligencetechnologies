import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice } from "./components/email-content";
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
      brandLogo="lit"
      design="transactional"
      preview={`Consultation ${bookingReference} rescheduled to ${newDateTime}.`}
      eyebrow="Consultation"
      title="Your consultation has a new time"
      facts={[
        { label: "Reference", value: bookingReference },
        { label: "New Time", value: newDateTime },
        { label: "Old Time", value: previousSlot },
        { label: "Fee", value: "₹49, already paid" },
      ]}
      note="The new time costs nothing extra."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Your consultation has moved to <strong>{newDateTime}</strong>.</EmailBody>
        <EmailNotice title="Please prepare">If you have drawings, documents or a list of questions, please bring them to the call.</EmailNotice>
        <EmailButton href={meetingLink}>View Appointment</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}

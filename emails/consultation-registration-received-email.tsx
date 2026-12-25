import * as React from "react";
import { COMPANY } from "@/config/company";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailNotice, EmailCard, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface ConsultationRegistrationReceivedEmailProps {
  fullName?: string;
  consultationType?: string;
  bookingRef?: string;
  slotFormatted?: string;
  timezone?: string;
  duration?: string;
  companyName?: string;
  notes?: string;
}

export const ConsultationRegistrationReceivedEmail = ({
  fullName = "there",
  consultationType = "Technical Discovery Call",
  bookingRef = "LIT-BK-2026",
  slotFormatted = "Requested Slot",
  timezone = "Asia/Kolkata (IST · UTC+05:30)",
  duration = "45 Mins",
  companyName,
  notes,
}: ConsultationRegistrationReceivedEmailProps) => {
  const shortRef = bookingRef.includes("-") && bookingRef.length > 12
    ? bookingRef.slice(0, 8).toUpperCase()
    : bookingRef;

  return (
    <EmailLayout
      brandLogo="lit"
      design="transactional"
      preview={`We have received your consultation request: ${slotFormatted}`}
      eyebrow="Consultation"
      title="We have received your request"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>Thank you for your consultation request. We check the time and then confirm it.</EmailBody>
        <EmailInfoGrid title="Your request">
          <EmailInfoRow label="Topic" value={consultationType} />
          <EmailInfoRow label="Requested Time" value={slotFormatted} />
          <EmailInfoRow label="Time Zone" value={timezone} />
          <EmailInfoRow label="Duration" value={duration} />
          {companyName ? <EmailInfoRow label="Organization" value={companyName} /> : null}
          <EmailInfoRow label="Reference" value={`#${shortRef}`} />
          <EmailInfoRow label="Status" value="Received, not confirmed yet" />
        </EmailInfoGrid>
        {notes ? <EmailCard title="Your notes">{notes}</EmailCard> : null}
        <EmailNotice title="What happens next">After the confirmation you receive an email with the Google Meet link and an invitation for your calendar.</EmailNotice>
        <EmailMuted center>To change the time or to add information, reply to this email or write to {COMPANY.email}.</EmailMuted>
      </EmailContent>
      <EmailFooter signature={COMPANY.legalName} />
    </EmailLayout>
  );
};

export default ConsultationRegistrationReceivedEmail;

import * as React from "react";
import { COMPANY } from "@/config/company";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailMuted, EmailNotice, EmailCard, EmailInfoGrid, EmailInfoRow, EmailStepList } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";

export interface ConsultationBookingConfirmationEmailProps {
  fullName?: string;
  consultationType?: string;
  bookingRef?: string;
  slotFormatted?: string;
  timezone?: string;
  duration?: string;
  meetingUrl?: string;
  calendarAddUrl?: string;
  companyName?: string;
  notes?: string;
}

export const ConsultationBookingConfirmationEmail = ({
  fullName = "there",
  consultationType = "Technical Discovery Call",
  bookingRef = "LIT-BK-2026",
  slotFormatted = "Upcoming Confirmed Slot",
  timezone = "Asia/Kolkata (IST · UTC+05:30)",
  duration = "45 Mins",
  meetingUrl = "https://meet.google.com/lit-arch-briefing",
  calendarAddUrl,
  companyName,
  notes,
}: ConsultationBookingConfirmationEmailProps) => {
  const shortRef = bookingRef.includes("-") && bookingRef.length > 12
    ? bookingRef.slice(0, 8).toUpperCase()
    : bookingRef;

  return (
    <EmailLayout
      brandLogo="lit"
      design="transactional"
      preview={`Your consultation is confirmed: ${slotFormatted}`}
      eyebrow="Consultation"
      title="Your consultation is confirmed"
    >
      <EmailContent>
        <EmailGreeting name={fullName} />
        <EmailBody>Thank you for your booking. We look forward to our conversation.</EmailBody>
        <EmailInfoGrid title="Your appointment">
          <EmailInfoRow label="Topic" value={consultationType} />
          <EmailInfoRow label="Date and Time" value={slotFormatted} />
          <EmailInfoRow label="Time Zone" value={timezone} />
          <EmailInfoRow label="Duration" value={duration} />
          <EmailInfoRow label="Place" value="Google Meet (online)" />
          {companyName ? <EmailInfoRow label="Organization" value={companyName} /> : null}
          <EmailInfoRow label="Reference" value={`#${shortRef}`} />
        </EmailInfoGrid>
        <EmailButton href={meetingUrl} align="center" showFallbackUrl>Join the Meeting</EmailButton>
        {calendarAddUrl ? <EmailButton href={calendarAddUrl} variant="secondary" align="center">Add to Google Calendar</EmailButton> : null}
        <EmailNotice variant="success" title="Calendar">An invitation file (.ics) is attached. Open it to add the meeting to Google Calendar, Apple Calendar or Outlook.</EmailNotice>
        {notes ? <EmailCard title="Your notes">{notes}</EmailCard> : null}
        <EmailCard title="What to expect">
          <EmailStepList
            steps={[
              { title: "Before the call", desc: "We read your requirements, so that we can start directly with your questions." },
              { title: "During the call", desc: "We discuss your goals, possible solutions, and the time and the budget for them." },
              { title: "Confidentiality", desc: "What you tell us stays confidential. We sign a non-disclosure agreement on request." },
              { title: "After the call", desc: "We tell you the next step. If you wish, you receive a written quotation." },
            ]}
          />
        </EmailCard>
        <EmailMuted center>To change the time or to add a colleague, reply to this email or write to us on WhatsApp: {COMPANY.phone}.</EmailMuted>
      </EmailContent>
      <EmailFooter signature={COMPANY.legalName} />
    </EmailLayout>
  );
};

export default ConsultationBookingConfirmationEmail;

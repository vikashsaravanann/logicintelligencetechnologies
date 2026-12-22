/**
 * Pure helpers for the "Connect Google" feature: the scopes we ask for and the
 * Calendar event that carries an auto-created Google Meet link.
 */

export const GOOGLE_SCOPES = [
  "openid",
  "email",
  // Create consultation events with a Meet link and email the invite.
  "https://www.googleapis.com/auth/calendar.events",
  // Read Search Console data and submit sitemaps.
  "https://www.googleapis.com/auth/webmasters",
] as const;

export type MeetBooking = Readonly<{
  id: string;
  name: string;
  email: string;
  consultation_type: string | null;
  slot_time: string;
  notes?: string | null;
  company?: string | null;
}>;

/** Body for Calendar events.insert (with conferenceDataVersion=1). */
export function meetEventBody(b: MeetBooking, durationMinutes: number, timeZone = "Asia/Kolkata") {
  const start = new Date(b.slot_time);
  if (Number.isNaN(start.getTime())) throw new Error("invalid_slot_time");
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) throw new Error("invalid_duration");
  const end = new Date(start.getTime() + durationMinutes * 60_000);
  const topic = b.consultation_type || "Consultation";
  return {
    summary: `LIT Consultation: ${topic} — ${b.name}`,
    description: [
      `Consultation with Logic Intelligence Technologies.`,
      `Client: ${b.name}${b.company ? ` (${b.company})` : ""}`,
      b.notes ? `Agenda: ${b.notes}` : "",
    ].filter(Boolean).join("\n"),
    start: { dateTime: start.toISOString(), timeZone },
    end: { dateTime: end.toISOString(), timeZone },
    attendees: [{ email: b.email, displayName: b.name }],
    // Same booking id → same request id, so a retry never makes a second meeting.
    conferenceData: { createRequest: { requestId: `lit-booking-${b.id}`, conferenceSolutionKey: { type: "hangoutsMeet" } } },
    reminders: { useDefault: true },
  };
}

/** The Meet join link from a Calendar event response, or null. */
export function meetLinkOf(event: { hangoutLink?: string | null; conferenceData?: { entryPoints?: ReadonlyArray<{ entryPointType?: string | null; uri?: string | null }> | null } | null }): string | null {
  const link = event.hangoutLink || event.conferenceData?.entryPoints?.find((e) => e.entryPointType === "video")?.uri || null;
  return link && link.startsWith("https://meet.google.com/") ? link : null;
}

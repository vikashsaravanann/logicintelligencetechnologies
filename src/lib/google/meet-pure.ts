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
  // Save LIT records (agreements, invoices, receipts) to Drive. drive.file only
  // reaches files this app creates, never the rest of the Drive.
  "https://www.googleapis.com/auth/drive.file",
  // Ask Google to (re)index job pages. Google allows the Indexing API only for
  // pages with JobPosting (or BroadcastEvent) markup — see isJobPostingPage.
  "https://www.googleapis.com/auth/indexing",
] as const;

/** True only for LIT /jobs pages whose HTML really carries JobPosting markup. */
export function isJobPostingPage(url: string, html: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.hostname !== "www.logicintelligencetechnologies.in") return false;
  if (u.pathname !== "/jobs" && !u.pathname.startsWith("/jobs/")) return false;
  return /"@type"\s*:\s*"JobPosting"/.test(html);
}

/** Safe Drive file name: "<ref> - <title>.<ext>". */
export function driveFileName(ref: string, title: string, ext: string): string {
  const clean = (v: string) => v.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
  return `${clean(ref)} - ${clean(title)}`.slice(0, 180) + `.${ext}`;
}

export type AgreementRecord = Readonly<{
  title: string;
  reference_code: string;
  signed_name: string | null;
  recipient_email: string;
  signed_role: string | null;
  signed_org: string | null;
  signed_at_utc: string | null;
  sha256_hash: string | null;
}>;

/** Markdown record of a signed agreement, for the Drive archive. */
export function agreementMarkdown(a: AgreementRecord): string {
  return [
    `# ${a.title}`,
    "",
    `- Reference: ${a.reference_code}`,
    `- Signed by: ${a.signed_name ?? "—"}${a.signed_role ? ` (${a.signed_role})` : ""}${a.signed_org ? `, ${a.signed_org}` : ""}`,
    `- Email: ${a.recipient_email}`,
    `- Signed at (UTC): ${a.signed_at_utc ?? "—"}`,
    `- SHA-256: ${a.sha256_hash ?? "—"}`,
    "",
    `Verify at https://www.logicintelligencetechnologies.in/verify`,
    "",
  ].join("\n");
}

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

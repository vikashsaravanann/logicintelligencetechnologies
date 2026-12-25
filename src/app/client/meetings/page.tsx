import type { Metadata } from "next";
import Link from "next/link";
import { CalendarPlus, Video } from "lucide-react";
import BackButton from "@/components/navigation/back-button";
import { AdminEmpty, AdminPageHeader, AdminPill, adminButton, statusTone } from "@/components/portal/ui";
import { COMPANY } from "@/config/company";
import { getPortalContext } from "@/lib/client-portal/data";
import { formatIST } from "@/lib/format/datetime";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { exactIlike } from "@/lib/supabase/exact-ilike";
import { must } from "@/lib/supabase/read";

export const metadata: Metadata = {
  title: "Meetings & Consultations | Client Portal | Logic Intelligence Technologies",
  description: "Your calls with our team.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Meeting {
  id: string;
  consultation_type: string;
  slot_time: string;
  duration_minutes: number | null;
  status: string;
  notes: string | null;
  /** The admin area stores the Google Meet address here when the call is confirmed. */
  calendar_event_id: string | null;
}

const CONFIRMED = ["scheduled", "confirmed"];
const meetLink = (m: Meeting) => (/^https:\/\//.test(m.calendar_event_id ?? "") ? m.calendar_event_id : null);
const heading = "text-sm font-bold text-[var(--lit-navy,#0B2545)]";
const muted = "text-[var(--lit-text-muted,#52677C)]";

export default async function ClientMeetingsPage() {
  const { user } = await getPortalContext("/client/meetings");
  const email = user.email_confirmed_at ? user.email?.trim() : "";
  const booked = email
    ? ((await must(supabaseAdmin.from("bookings").select("id, consultation_type, slot_time, duration_minutes, status, notes, calendar_event_id").ilike("email", exactIlike(email)).order("slot_time", { ascending: false }).limit(200))) as Meeting[])
    : [];
  // A time that is only held until it is paid is not a meeting yet.
  const meetings = booked.filter((m) => m.status.toLowerCase() !== "awaiting payment");
  const now = new Date().toISOString();
  const isNext = (m: Meeting) => CONFIRMED.includes(m.status.toLowerCase()) && new Date(m.slot_time).toISOString() >= now;
  const upcoming = meetings.filter(isNext).reverse();
  const earlier = meetings.filter((m) => !isNext(m));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader
        back={<BackButton fallbackHref="/client/dashboard" label="Back to Dashboard" inline />}
        title="Meetings & Consultations"
        description="Your calls with our team. All times are Indian time (IST)."
        actions={
          <Link href="/book-consultation" className={adminButton("primary")}>
            <CalendarPlus aria-hidden className="h-4 w-4" />
            Book a call
          </Link>
        }
      />

      <section aria-labelledby="next-calls" className="space-y-3">
        <h2 id="next-calls" className={heading}>Next calls ({upcoming.length})</h2>
        {upcoming.length ? (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {upcoming.map((m) => {
              const link = meetLink(m);
              return (
                <li key={m.id} className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:p-6">
                  <div>
                    <AdminPill tone={statusTone(m.status)}>{m.status}</AdminPill>
                    <h3 className="mt-3 text-base font-bold text-[var(--lit-navy,#0B2545)]">{m.consultation_type}</h3>
                    <p className="mt-1 text-sm font-semibold text-[var(--lit-ink,#121826)]">{formatIST(m.slot_time)}{m.duration_minutes ? ` · ${m.duration_minutes} minutes` : ""}</p>
                    {m.notes ? <p className={`mt-3 text-sm leading-relaxed ${muted}`}>{m.notes}</p> : null}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--lit-border-light,#DFE7EF)] pt-4">
                    {link ? (
                      <a href={link} target="_blank" rel="noopener noreferrer" className={adminButton("primary", "sm")}>
                        <Video aria-hidden className="h-3.5 w-3.5" />
                        Join on Google Meet
                      </a>
                    ) : (
                      <span className={`text-xs ${muted}`}>We send you the Google Meet link by email.</span>
                    )}
                    <a href={`mailto:${COMPANY.email}?subject=${encodeURIComponent(`Another time for my call on ${formatIST(m.slot_time)}`)}`} className="text-xs font-semibold text-[var(--lit-blue,#1565C0)] hover:underline">Ask for another time</a>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <AdminEmpty title="No call is planned" body="Book a consultation when you want to talk about your project or a new idea." />
        )}
      </section>

      {earlier.length ? (
        <section aria-labelledby="earlier-calls" className="space-y-3">
          <h2 id="earlier-calls" className={heading}>Earlier calls ({earlier.length})</h2>
          <ul className="divide-y divide-[var(--lit-border-light,#DFE7EF)] overflow-hidden rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
            {earlier.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--lit-navy,#0B2545)]">{m.consultation_type}</p>
                  <p className={`mt-0.5 text-xs ${muted}`}>{formatIST(m.slot_time)}</p>
                </div>
                <AdminPill tone={statusTone(m.status)}>{m.status}</AdminPill>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

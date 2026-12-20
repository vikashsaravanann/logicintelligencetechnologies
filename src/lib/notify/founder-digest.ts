/** Pure helpers for the founder's live business summary (WhatsApp / Instagram founder mode). */

const IST_OFFSET_MS = 330 * 60 * 1000;

/** Start of today in India (00:00 IST) as a UTC Date. */
export function istDayStartUtc(now: Date): Date {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  ist.setUTCHours(0, 0, 0, 0);
  return new Date(ist.getTime() - IST_OFFSET_MS);
}

/** "10:05" in IST. */
export function istTime(iso: string): string {
  const d = new Date(new Date(iso).getTime() + IST_OFFSET_MS);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

export type FounderDigest = {
  dateLabel: string;
  leads: ReadonlyArray<{ name: string; topic: string | null; source: string | null; at: string }>;
  payments: ReadonlyArray<{ ref: string; amount: string; item: string; customer: string; at: string }>;
  bookings: ReadonlyArray<{ name: string; type: string | null; status: string; at: string }>;
  tickets: ReadonlyArray<{ ref: string; subject: string; at: string }>;
  apiKeys: ReadonlyArray<{ name: string; at: string }>;
  signups: number;
  logicChats: number;
  channel: ReadonlyArray<{ channel: string; who: string; text: string; at: string }>;
};

function section<T>(title: string, rows: ReadonlyArray<T>, line: (r: T) => string, max = 10): string {
  if (!rows.length) return `${title} (0): none`;
  const more = rows.length > max ? `\n- …and ${rows.length - max} more` : "";
  return `${title} (${rows.length}):\n${rows.slice(0, max).map((r) => `- ${line(r)}`).join("\n")}${more}`;
}

export function founderDigestText(d: FounderDigest): string {
  return [
    `LIVE BUSINESS DATA for today, ${d.dateLabel} (IST). Times are IST.`,
    section("Leads", d.leads, (l) => `${l.at} ${l.name}${l.topic ? ` · ${l.topic}` : ""}${l.source ? ` · via ${l.source}` : ""}`),
    section("Payments", d.payments, (p) => `${p.at} ${p.amount} · ${p.item} · ${p.customer} · ${p.ref}`),
    section("Consultation bookings", d.bookings, (b) => `${b.at} ${b.name}${b.type ? ` · ${b.type}` : ""} · ${b.status}`),
    section("Support tickets", d.tickets, (t) => `${t.at} ${t.ref} · ${t.subject}`),
    section("API keys created", d.apiKeys, (k) => `${k.at} ${k.name}`),
    `New sign-ups: ${d.signups}`,
    `Logic Super Intelligence messages from users: ${d.logicChats}`,
    section("WhatsApp / Instagram / Telegram messages received", d.channel, (c) => `${c.at} ${c.channel} · ${c.who}: ${c.text}`, 15),
  ].join("\n\n");
}

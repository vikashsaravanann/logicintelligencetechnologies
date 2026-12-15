/**
 * Date, time and special days in India (IST) for Logic Super Intelligence.
 * Only fixed-date observances are listed, so every date here is exact.
 * Festivals that follow the lunar calendar (Diwali, Eid, Vinayaka Chaturthi,
 * Holi, Navaratri and others) move each year; for those the assistant points
 * to the official Tamil Nadu / Government of India holiday list.
 */

type Observance = { month: number; day: number; name: string; where: string };

const FIXED: Observance[] = [
  { month: 1, day: 1, name: "New Year's Day", where: "India" },
  { month: 1, day: 12, name: "National Youth Day (Swami Vivekananda Jayanti)", where: "India" },
  { month: 1, day: 13, name: "Bhogi (day before Thai Pongal)", where: "Tamil Nadu" },
  { month: 1, day: 14, name: "Thai Pongal (usually 14 or 15 January)", where: "Tamil Nadu" },
  { month: 1, day: 15, name: "Thiruvalluvar Day / Mattu Pongal (usually 15 or 16 January)", where: "Tamil Nadu" },
  { month: 1, day: 16, name: "Uzhavar Thirunal / Kaanum Pongal (usually 16 or 17 January)", where: "Tamil Nadu" },
  { month: 1, day: 26, name: "Republic Day (national holiday)", where: "India" },
  { month: 2, day: 28, name: "National Science Day", where: "India" },
  { month: 3, day: 8, name: "International Women's Day", where: "Worldwide" },
  { month: 4, day: 14, name: "Tamil New Year (Puthandu) and Dr. B. R. Ambedkar Jayanti", where: "Tamil Nadu / India" },
  { month: 5, day: 1, name: "May Day (Labour Day)", where: "India" },
  { month: 6, day: 21, name: "International Yoga Day", where: "India" },
  { month: 8, day: 15, name: "Independence Day (national holiday)", where: "India" },
  { month: 9, day: 5, name: "Teachers' Day", where: "India" },
  { month: 10, day: 2, name: "Gandhi Jayanti (national holiday)", where: "India" },
  { month: 11, day: 1, name: "Tamil Nadu Day / Karnataka Rajyotsava / Kerala Piravi", where: "Tamil Nadu, Karnataka, Kerala" },
  { month: 11, day: 14, name: "Children's Day", where: "India" },
  { month: 12, day: 25, name: "Christmas", where: "India" },
  { month: 12, day: 31, name: "New Year's Eve", where: "Worldwide" },
];

const IST = "Asia/Kolkata";

/** "Wednesday, 16 December 2026, 9:42 PM IST" plus today's and the next 30 days' fixed observances. */
export function timeContext(now = new Date()): string {
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("en-IN", { timeZone: IST, ...o });
  const today = fmt(now, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const time = fmt(now, { hour: "numeric", minute: "2-digit", hour12: true });
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(now).map((p) => [p.type, p.value]));
  const y = Number(parts.year);
  const base = Date.UTC(y, Number(parts.month) - 1, Number(parts.day));

  const upcoming: string[] = [];
  const todays: string[] = [];
  for (const yr of [y, y + 1]) {
    for (const o of FIXED) {
      const at = Date.UTC(yr, o.month - 1, o.day);
      const days = Math.round((at - base) / 86_400_000);
      if (days < 0 || days > 30) continue;
      const label = `${new Date(at).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" })}: ${o.name} (${o.where})`;
      if (days === 0) todays.push(`${o.name} (${o.where})`);
      else upcoming.push(`${label} — in ${days} day${days === 1 ? "" : "s"}`);
    }
  }
  return [
    `NOW (India Standard Time, UTC+5:30): ${today}, ${time}. Use this for any question about today's date, day, time, "tomorrow", deadlines or how many days until something.`,
    todays.length ? `Special day today: ${todays.join("; ")}.` : "No fixed-date national or Tamil Nadu observance falls today (lunar-calendar festivals are not listed here).",
    upcoming.length ? `Coming up (fixed dates):\n- ${upcoming.join("\n- ")}` : "",
    "Festivals on the lunar calendar (Diwali, Eid, Vinayaka Chaturthi, Holi, Navaratri, Ayudha Pooja, Karthigai Deepam, Ramzan and others) change date every year and can differ by state or district: give the usual month, and say the exact date should be checked in the official Tamil Nadu / Government of India holiday list. Never guess an exact lunar-festival date.",
  ].filter(Boolean).join("\n");
}

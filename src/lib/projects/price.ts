/** Which prices of our list fit the requirements, and the plan of the work from the quotation. Pure. */
import { getStarterPlan } from '@/config/catalog';
import type { QuotationLineItem } from '@/types/quotations';
import { EXTRAS, SERVICES, type Requirements } from './answers';

/** null: we calculate the price in person, because he needs more than the list has, or something else. */
export function servicesFor(r: Pick<Requirements, 'kind' | 'services' | 'enough'>): string[] | null {
  if (r.enough === 'more') return null;
  const wanted = [...new Set(r.services)], main = wanted.filter((s) => SERVICES[r.kind].some((x) => x.slug === s)), extras = wanted.filter((s) => !main.includes(s) && EXTRAS.some((x) => x.slug === s));
  if (main.length !== 1 || main.length + extras.length !== wanted.length || wanted.some((s) => !getStarterPlan(s))) return null;
  return [...main, ...extras];
}

const DAY = 86_400_000;
/** "3 weeks", "10 to 14 days", "2 months": the longest time that is named, in days. null: no time is agreed, and none is invented. */
export function daysOf(timeline: string | null | undefined): number | null {
  const m = /(\d{1,3})(?:\s*(?:-|–|to)\s*(\d{1,3}))?\s*(?:working\s+|business\s+)?(day|week|month)s?/i.exec(timeline ?? '');
  if (!m) return null;
  const days = Number(m[2] ?? m[1]) * { day: 1, week: 7, month: 30 }[m[3].toLowerCase() as 'day' | 'week' | 'month'];
  return days > 0 && days <= 720 ? days : null;
}

export interface Plan { title: string; details: string; until: string | null }
/** What we build, in which order, until when: from the lines of the accepted quotation. A care plan starts after the handover. */
export function planFrom(lines: ReadonlyArray<Pick<QuotationLineItem, 'title' | 'scope_summary' | 'deliverables' | 'is_selected' | 'unit' | 'service_code'>>, timeline: string | null | undefined, start: Date): Plan[] {
  const work = lines.filter((l) => l.is_selected && !l.service_code.startsWith('MNT-')), days = daysOf(timeline);
  const rows = [
    { title: 'Preparation', details: 'We look at your texts, your pictures and the access, and set up a protected place for the work.' },
    ...work.map((l) => ({ title: l.title, details: l.deliverables?.length ? l.deliverables.join(', ') : l.scope_summary })),
    { title: 'Test', details: 'We test everything on phones and computers and correct what we find.' },
    { title: 'Ready for you', details: 'You check the result and tell us if everything is right.' },
  ];
  const on = (part: number) => (days ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date(start.getTime() + Math.max(1, Math.round(days * part)) * DAY)) : null);
  return rows.map((r, i) => ({ ...r, until: on((i + 1) / rows.length) }));
}

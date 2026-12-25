'use client';

import { useState } from 'react';
import Link from 'next/link';
import { adminButton } from '@/components/portal/ui';
import { Card, Field, inputClass, Notice, SubmitButton, useStageAction } from '../components/StageParts';

export interface ProjectTicket {
  reference: string;
  subject: string;
  status: string;
  severity: string | null;
  createdAt: string;
}

const SEVERITY = [
  { value: 'S1', label: 'Critical: the product cannot be used' },
  { value: 'S2', label: 'Major: an important function does not work' },
  { value: 'S3', label: 'Minor: something is wrong, but there is a way around it' },
  { value: 'S4', label: 'Question or small improvement' },
];
const PRIORITY: Record<string, string> = { S1: 'Urgent', S2: 'High', S3: 'Medium', S4: 'Low' };
const AREAS = ['Website or app', 'Login and accounts', 'Data', 'Payments and documents', 'Emails and messages', 'Something else'];
// Things that look like a password or a key do not belong in a ticket.
const SECRET = /(bearer\s+[\w.-]{20,}|gh[pousr]_\w{30,}|sk_live_\w{20,}|postgres(ql)?:\/\/[^:\s]+:[^@\s]+@|password\s*[:=]\s*\S+)/i;

const date = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

interface Props {
  engagementRef: string;
  contactName: string;
  contactEmail: string;
  tickets: ProjectTicket[];
  /** Last day of the 30-day warranty, once the handover is complete. */
  warrantyUntil: string | null;
  warrantyActive: boolean;
}

export default function SupportStageClient({ engagementRef, contactName, contactEmail, tickets, warrantyUntil, warrantyActive }: Props) {
  const [subject, setSubject] = useState('');
  const [severity, setSeverity] = useState('S3');
  const [component, setComponent] = useState(AREAS[0]);
  const [link, setLink] = useState('');
  const [description, setDescription] = useState('');
  const { send, busy, error, done, setError } = useStageAction(engagementRef, 'support');

  return (
    <div className="space-y-6">
      <Card title="Warranty and maintenance" aside={<Link href="/maintenance/plans" className={adminButton('secondary', 'sm')}>See the maintenance plans</Link>}>
        <p className="text-sm leading-relaxed text-slate-700">
          {warrantyUntil
            ? warrantyActive
              ? `Your warranty runs until ${date(warrantyUntil)}. Until then we correct defects in the delivered work without charge.`
              : `Your warranty ended on ${date(warrantyUntil)}. A maintenance plan keeps your project updated and gives you support every month.`
            : 'The 30-day warranty starts when the handover is complete.'}
        </p>
        <p className="text-sm">
          <Link href={`/engagement/${engagementRef}/request-correction`} className="font-semibold text-[#1565C0] hover:underline">Correct your company or contact details</Link>
        </p>
      </Card>

      <Card title="Your tickets">
        {tickets.length === 0 ? <p className="text-sm text-slate-600">There are no tickets for this project.</p> : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
            {tickets.map((t) => (
              <li key={t.reference} className="flex flex-col gap-1 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0"><p className="break-words font-bold text-[#0B2545]">{t.subject}</p><p className="text-xs text-slate-500">{t.reference} · {date(t.createdAt)}</p></div>
                <span className="w-fit rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">{t.status}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Report a problem or ask a question">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (SECRET.test(`${subject} ${description}`)) return setError('This looks like it contains a password or a key. Please remove it before you send the ticket.');
            const ticket = { subject: subject.trim(), severity, priority: PRIORITY[severity], component, systemUrl: link.trim(), description: [description.trim(), link.trim() && `Link: ${link.trim()}`].filter(Boolean).join('\n\n') };
            if (await send('submit_ticket', { ticket, subject: ticket.subject, severity, description: ticket.description, requestedBy: contactName, contactEmail }, `Your ticket is saved. We answer to ${contactEmail}.`)) {
              setSubject('');
              setDescription('');
              setLink('');
            }
          }}
        >
          <Field label="Subject" value={subject} onChange={setSubject} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-700">How serious is it?<select value={severity} onChange={(e) => setSeverity(e.target.value)} className={inputClass}>{SEVERITY.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
            <label className="block text-xs font-semibold text-slate-700">Which part?<select value={component} onChange={(e) => setComponent(e.target.value)} className={inputClass}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
          </div>
          <Field label="Link to the page (optional)" value={link} onChange={setLink} required={false} />
          <label className="block text-xs font-semibold text-slate-700">What happened, and what did you expect?<textarea required rows={5} maxLength={4000} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} /></label>
          <p className="text-xs text-slate-500">Never write passwords or keys in a ticket.</p>
          {error && <Notice tone="error">{error}</Notice>}
          {done && <Notice tone="success">{done}</Notice>}
          <SubmitButton busy={busy} disabled={!subject.trim() || !description.trim()}>Send the ticket</SubmitButton>
        </form>
      </Card>
    </div>
  );
}

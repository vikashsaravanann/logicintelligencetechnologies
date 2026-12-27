'use client';

import { useState } from 'react';
import Link from 'next/link';
import { adminButton } from '@/components/portal/ui';
import type { AgreementChapter } from '@/lib/engagements/project-record';
import { Card, Consent, Field, MessageForm, Notice, SubmitButton, useStageAction } from '../components/StageParts';

interface Props {
  engagementRef: string;
  reference: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  chapters: AgreementChapter[];
  total: string;
  deposit: string;
  settlement: string;
  state: 'open' | 'waiting' | 'finished';
  signed: { name: string; title: string; at: string; digest: string } | null;
}

export default function SowStageClient(p: Props) {
  const [name, setName] = useState(p.contactName);
  const [role, setRole] = useState('');
  const [terms, setTerms] = useState(false);
  const [payments, setPayments] = useState(false);
  const { send, busy, error } = useStageAction(p.engagementRef, 'sow');

  if (!p.chapters.length) {
    return <Card title="Agreement"><p className="text-sm text-slate-600">The agreement opens here after the proposal has been released and accepted.</p></Card>;
  }

  return (
    <div className="space-y-6">
      <Card title={`Statement of Work ${p.reference}`} aside={<a href={`/api/engagements/${p.engagementRef}/documents/sow`} className={adminButton('primary', 'sm')}>Download as PDF</a>}>
        <p className="text-sm leading-relaxed text-slate-600">
          Between <strong>Logic&nbsp;Intelligence&nbsp;Technologies</strong> and <strong>{p.companyName}</strong>. Total: <strong>{p.total}</strong>. Please read every section before you sign.
        </p>
        <ol className="space-y-5">
          {p.chapters.map((c) => (
            <li key={c.num} className="border-t border-slate-100 pt-4">
              <h3 className="text-sm font-bold text-[#0B2545]">{c.num}. {c.title}</h3>
              <p className="mt-1.5 whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{c.body}</p>
            </li>
          ))}
        </ol>
      </Card>

      {p.signed && (
        <Card title="Your signature">
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-slate-500">Signed by</dt><dd className="font-semibold">{[p.signed.name, p.signed.title].filter(Boolean).join(', ')}</dd></div>
            <div><dt className="text-xs text-slate-500">Date and time</dt><dd className="font-semibold">{new Date(p.signed.at).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} IST</dd></div>
            {p.signed.digest && <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Digest of the signature record (SHA-256)</dt><dd className="break-all font-mono text-xs">{p.signed.digest}</dd></div>}
          </dl>
        </Card>
      )}
      {p.state === 'finished' && (
        <Notice tone="success">
          The agreement is signed and confirmed by LIT.{' '}
          <Link href={`/engagement/${p.engagementRef}/initial-invoice`} className="font-semibold underline">Continue to the advance payment</Link>
        </Notice>
      )}
      {p.state === 'waiting' && <Notice tone="success">Thank you. Your signature is recorded. We confirm it and then open the advance payment. We email you when it is ready.</Notice>}

      {p.state === 'open' && (
        <Card title="Sign the agreement">
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void send('sign_sow', { signerName: name.trim(), signerTitle: role.trim(), signerEntity: p.companyName, contactEmail: p.contactEmail, contractRef: p.reference, chaptersAccepted: p.chapters.length, contractTotal: p.total }, 'Your signature is recorded.'); }}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Your full legal name" value={name} onChange={setName} />
              <Field label="Your role" value={role} onChange={setRole} />
            </div>
            <Consent checked={terms} onChange={setTerms}>I have read all {p.chapters.length} sections and agree to them on behalf of <strong>{p.companyName}</strong>.</Consent>
            <Consent checked={payments} onChange={setPayments}>I agree to pay <strong>{p.deposit}</strong> before the work starts and <strong>{p.settlement}</strong> after I accept the delivery.</Consent>
            {error && <Notice tone="error">{error}</Notice>}
            <SubmitButton busy={busy} disabled={!name.trim() || !role.trim() || !terms || !payments}>Sign the agreement</SubmitButton>
          </form>
        </Card>
      )}
      {p.state === 'open' && <MessageForm engagementRef={p.engagementRef} stageKey="sow" action="ask_question" field="questionText" title="Ask a question about the agreement" hint="Your question" success="Thank you. Your question has been sent. We will answer by email." />}
    </div>
  );
}

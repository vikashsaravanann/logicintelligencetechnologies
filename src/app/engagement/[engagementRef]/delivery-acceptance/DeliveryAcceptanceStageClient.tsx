'use client';

import { useState } from 'react';
import type { PublishedStage } from '@/lib/engagements/project-record';
import { Card, Consent, Field, inputClass, Notice, PublishedContent, SubmitButton, useStageAction } from '../components/StageParts';

type Decision = 'unconditional' | 'conditional' | 'rejected';
const DECISIONS: { value: Decision; title: string; text: string }[] = [
  { value: 'unconditional', title: 'Accepted', text: 'The delivery is as agreed.' },
  { value: 'conditional', title: 'Accepted with open items', text: 'The delivery can be used. The listed items still need to be done.' },
  { value: 'rejected', title: 'Not accepted', text: 'Something important does not work as agreed.' },
];

interface Props {
  engagementRef: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  content: PublishedStage | null;
  state: 'open' | 'waiting' | 'finished';
  decision?: string;
}

export default function DeliveryAcceptanceStageClient({ engagementRef, companyName, contactName, contactEmail, content, state, decision }: Props) {
  const [choice, setChoice] = useState<Decision | null>(null);
  const [remarks, setRemarks] = useState('');
  const [name, setName] = useState(contactName);
  const [role, setRole] = useState('');
  const [agreed, setAgreed] = useState(false);
  const { send, busy, error } = useStageAction(engagementRef, 'delivery-acceptance');
  const needsRemarks = choice === 'conditional' || choice === 'rejected';
  const given = DECISIONS.find((d) => d.value === decision)?.title;

  return (
    <div className="space-y-6">
      <PublishedContent title="Delivery report" content={content} linkLabel="Open the delivered product" pending="The delivery report has not been published yet. It lists what was delivered and how it was checked. We email you when it is ready for your review." />
      {state === 'finished' && <Notice tone="success">The delivery is accepted and confirmed. The 30-day warranty starts on the day of the handover.</Notice>}
      {state === 'waiting' && <Notice tone="success">Thank you. Your decision is recorded{given ? `: ${given}` : ''}. Our team is looking at it and will write to you.</Notice>}
      {state === 'open' && content && (
        <Card title="Your decision">
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (choice) void send('accept_delivery', { acceptanceDecision: choice, conditionalRemarks: needsRemarks ? remarks.trim() : undefined, signerName: name.trim(), signerRole: role.trim(), signerEmail: contactEmail, reportVersion: content.publishedAt }, 'Your decision is recorded.'); }}>
            <fieldset className="grid grid-cols-1 gap-3 lg:grid-cols-3">
              <legend className="sr-only">Decision about the delivery</legend>
              {DECISIONS.map((d) => (
                <label key={d.value} className={`flex cursor-pointer gap-3 rounded-2xl border p-4 text-sm ${choice === d.value ? 'border-[#1565C0] bg-blue-50' : 'border-slate-200'}`}>
                  <input type="radio" name="decision" required checked={choice === d.value} onChange={() => setChoice(d.value)} className="mt-1 accent-[#1565C0]" />
                  <span><strong className="block text-[#0B2545]">{d.title}</strong><span className="text-slate-600">{d.text}</span></span>
                </label>
              ))}
            </fieldset>
            {needsRemarks && <label className="block text-xs font-semibold text-slate-700">{choice === 'rejected' ? 'What does not work, and how can we see it?' : 'Open items'}<textarea required rows={4} maxLength={3000} value={remarks} onChange={(e) => setRemarks(e.target.value)} className={inputClass} /></label>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Your full name" value={name} onChange={setName} />
              <Field label="Your role" value={role} onChange={setRole} />
            </div>
            <Consent checked={agreed} onChange={setAgreed}>I have checked the delivery and give this decision for <strong>{companyName}</strong>.</Consent>
            {error && <Notice tone="error">{error}</Notice>}
            <SubmitButton busy={busy} disabled={!choice || !agreed || !name.trim() || !role.trim() || (needsRemarks && !remarks.trim())}>Send my decision</SubmitButton>
          </form>
        </Card>
      )}
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { PublishedStage } from '@/lib/engagements/project-record';
import { Card, Consent, Field, MessageForm, Notice, PublishedContent, SubmitButton, useStageAction } from '../components/StageParts';

interface Props {
  engagementRef: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  content: PublishedStage | null;
  state: 'open' | 'waiting' | 'finished';
}

export default function HandoverStageClient({ engagementRef, companyName, contactName, contactEmail, content, state }: Props) {
  const [name, setName] = useState(contactName);
  const [role, setRole] = useState('');
  const [agreed, setAgreed] = useState(false);
  const { send, busy, error } = useStageAction(engagementRef, 'handover');

  return (
    <div className="space-y-6">
      <PublishedContent title="Handover list" content={content} linkLabel="Open the handover documents" pending="The handover list has not been published yet. It names everything that passes to you, such as the source code, the accounts and the guides." />
      {state === 'finished' && <Notice tone="success">The handover is complete. <Link href={`/engagement/${engagementRef}/support`} className="font-semibold underline">Open support</Link></Notice>}
      {state === 'waiting' && <Notice tone="success">Thank you. Your confirmation is recorded. We close the handover as soon as we have checked it.</Notice>}
      {state === 'open' && content && (
        <Card title="Confirm the handover">
          <p className="text-sm leading-relaxed text-slate-600">After the handover, please change all passwords and keys and remove our access from your accounts.</p>
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void send('confirm_handover', { signerName: name.trim(), signerRole: role.trim(), signerEmail: contactEmail, listVersion: content.publishedAt, itemsConfirmed: content.rows.length }, 'Your confirmation is recorded.'); }}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Your full name" value={name} onChange={setName} />
              <Field label="Your role" value={role} onChange={setRole} />
            </div>
            <Consent checked={agreed} onChange={setAgreed}>I have received everything on this list for <strong>{companyName}</strong>.</Consent>
            {error && <Notice tone="error">{error}</Notice>}
            <SubmitButton busy={busy} disabled={!agreed || !name.trim() || !role.trim()}>Confirm the handover</SubmitButton>
          </form>
        </Card>
      )}
      {state === 'open' && <MessageForm engagementRef={engagementRef} stageKey="handover" action="ask_question" field="questionText" title="Something is missing or unclear" hint="Please tell us what" success="Thank you. Your message has been sent to our team." />}
    </div>
  );
}

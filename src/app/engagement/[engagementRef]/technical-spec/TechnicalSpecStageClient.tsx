'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { PublishedStage } from '@/lib/engagements/project-record';
import { Card, Consent, MessageForm, Notice, PublishedContent, SubmitButton, useStageAction } from '../components/StageParts';

interface Props {
  engagementRef: string;
  companyName: string;
  contactName: string;
  content: PublishedStage | null;
  state: 'open' | 'waiting' | 'finished';
}

export default function TechnicalSpecStageClient({ engagementRef, companyName, contactName, content, state }: Props) {
  const [agreed, setAgreed] = useState(false);
  const { send, busy, error } = useStageAction(engagementRef, 'technical-spec');
  return (
    <div className="space-y-6">
      <PublishedContent title="Technical plan" content={content} linkLabel="Open the full plan" pending="We are writing the technical plan from your onboarding details. It appears here for your approval, and we email you when it is ready." />
      {state === 'finished' && <Notice tone="success">The technical plan is approved. <Link href={`/engagement/${engagementRef}/development`} className="font-semibold underline">See the development progress</Link></Notice>}
      {state === 'waiting' && <Notice tone="success">Thank you. Your approval is recorded. Development opens as soon as we confirm it.</Notice>}
      {state === 'open' && content && (
        <Card title="Approve the technical plan">
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void send('approve_spec', { approvedByContact: contactName, approvedByCompany: companyName, planVersion: content.publishedAt }, 'Your approval is recorded.'); }}>
            <Consent checked={agreed} onChange={setAgreed}>I have read the plan above and approve it for <strong>{companyName}</strong>.</Consent>
            {error && <Notice tone="error">{error}</Notice>}
            <SubmitButton busy={busy} disabled={!agreed}>Approve the plan</SubmitButton>
          </form>
        </Card>
      )}
      {state === 'open' && <MessageForm engagementRef={engagementRef} stageKey="technical-spec" action="ask_question" field="questionText" title="Ask a question about the plan" hint="Your question" success="Thank you. Your question has been sent. We will answer by email." />}
    </div>
  );
}

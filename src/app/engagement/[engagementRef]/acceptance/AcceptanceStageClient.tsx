'use client';

import { useState } from 'react';
import Link from 'next/link';
import { adminButton } from '@/components/portal/ui';
import type { ProjectProposal } from '@/lib/engagements/project-record';
import type { PriceLines } from '@/lib/pdf/proposal-pdf';
import { PriceTable } from '../proposal/ProposalStageClient';
import { Card, Consent, Field, MessageForm, Notice, SubmitButton, useStageAction } from '../components/StageParts';

interface Props {
  engagementRef: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  proposal: ProjectProposal | null;
  price: PriceLines | null;
  state: 'open' | 'waiting' | 'finished' | 'declined';
  acceptedBy?: string;
}

export default function AcceptanceStageClient({ engagementRef, companyName, contactName, contactEmail, proposal, price, state, acceptedBy }: Props) {
  const [name, setName] = useState(contactName);
  const [role, setRole] = useState('');
  const [authority, setAuthority] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const { send, busy, error } = useStageAction(engagementRef, 'acceptance');

  if (!proposal || !price) {
    return <Card title="Acceptance"><p className="text-sm text-slate-600">You can accept the proposal here once it has been released with its price.</p></Card>;
  }

  return (
    <div className="space-y-6">
      <Card title={`Proposal ${proposal.reference}`} aside={<a href={`/api/engagements/${engagementRef}/documents/proposal`} className={adminButton('secondary', 'sm')}>Download as PDF</a>}>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          {proposal.deliverables.map((d) => <li key={d.id}>{d.id} {d.title}</li>)}
        </ul>
        <PriceTable price={price} />
      </Card>

      {state === 'finished' && (
        <Notice tone="success">
          The proposal is accepted{acceptedBy ? ` by ${acceptedBy}` : ''} and confirmed by LIT.{' '}
          <Link href={`/engagement/${engagementRef}/sow`} className="font-semibold underline">Continue to the agreement</Link>
        </Notice>
      )}
      {state === 'waiting' && <Notice tone="success">Thank you{acceptedBy ? `, ${acceptedBy}` : ''}. Your acceptance is recorded. We confirm it and then open the agreement for you. We email you when it is ready.</Notice>}
      {state === 'declined' && <Notice>You declined this proposal. If something changes, you can still accept it below, or ask for a new version.</Notice>}

      {(state === 'open' || state === 'declined') && (
        <Card title="Accept this proposal">
          <p className="text-sm leading-relaxed text-slate-600">Accepting confirms the scope and the price. It is not a payment and not yet the signature of the agreement, which follows at the next step.</p>
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void send('accept_proposal', { signerName: name.trim(), signerTitle: role.trim(), signerOrg: companyName, contactEmail, proposalReference: proposal.reference, acceptedTotal: price.total }, 'Your acceptance is recorded.'); }}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Your full name" value={name} onChange={setName} />
              <Field label="Your role" value={role} onChange={setRole} />
            </div>
            <Consent checked={authority} onChange={setAuthority}>I am allowed to accept this proposal for <strong>{companyName}</strong>.</Consent>
            <Consent checked={agreed} onChange={setAgreed}>I agree to the deliverables, the total of <strong>{price.total}</strong> and the two payments shown above.</Consent>
            {error && <Notice tone="error">{error}</Notice>}
            <SubmitButton busy={busy} disabled={!name.trim() || !role.trim() || !authority || !agreed}>Accept the proposal</SubmitButton>
          </form>
        </Card>
      )}

      {state !== 'finished' && (
        <>
          <MessageForm engagementRef={engagementRef} stageKey="proposal" action="request_revision" field="notes" title="Ask for a new version" hint="What should we change?" success="Thank you. Your request has been sent to our team." />
          {state === 'open' && <MessageForm engagementRef={engagementRef} stageKey="acceptance" action="decline_proposal" field="reason" title="Decline this proposal" hint="Please tell us why, so that we can improve" success="Your answer is recorded. Thank you for telling us." />}
        </>
      )}
    </div>
  );
}

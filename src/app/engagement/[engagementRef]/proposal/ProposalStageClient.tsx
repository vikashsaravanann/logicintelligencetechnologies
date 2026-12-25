'use client';

import { useState } from 'react';
import Link from 'next/link';
import { adminButton } from '@/components/portal/ui';
import type { ProjectProposal } from '@/lib/engagements/project-record';
import type { PriceLines } from '@/lib/pdf/proposal-pdf';
import { Card, MessageForm, inputClass, useStageAction, Notice, SubmitButton } from '../components/StageParts';

const TOPICS = ['Scope and deliverables', 'Price and payments', 'Schedule', 'Something else'];

interface Props {
  engagementRef: string;
  companyName: string;
  contactName: string;
  projectTitle: string;
  proposal: ProjectProposal | null;
  price: PriceLines | null;
}

const date = (value: string | null) =>
  value && !Number.isNaN(Date.parse(value)) ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }) : value || 'Not set';

export default function ProposalStageClient({ engagementRef, companyName, contactName, projectTitle, proposal, price }: Props) {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [text, setText] = useState('');
  const { send, busy, error, done } = useStageAction(engagementRef, 'proposal');

  if (!proposal) {
    return (
      <div className="space-y-6">
        <Card title="Your proposal is being prepared">
          <p className="text-sm leading-relaxed text-slate-600">
            We are writing the proposal for {companyName} from your checklist and discovery answers. It appears here, with the price and the plan, as soon as it is released. We also email you.
          </p>
        </Card>
        <MessageForm engagementRef={engagementRef} stageKey="proposal" action="request_revision" field="notes" title="Send us a note for the proposal" hint="What should we take into account?" success="Thank you. Your note has been sent to our team." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card
        title={projectTitle}
        aside={<a href={`/api/engagements/${engagementRef}/documents/proposal`} className={adminButton('primary', 'sm')}>Download as PDF</a>}
      >
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {[['Reference', proposal.reference], ['Prepared for', `${contactName}, ${companyName}`], ['Issued on', date(proposal.issuedOn)], ['Valid until', date(proposal.validUntil)]].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="mt-0.5 break-words font-semibold text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
        {[proposal.executiveSummary, proposal.vision].filter(Boolean).map((p, i) => (
          <p key={i} className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{p}</p>
        ))}
      </Card>

      {proposal.challenges.length > 0 && (
        <Card title="What you need">
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
            {proposal.challenges.map((c, i) => <li key={i}>{c}</li>)}
          </ol>
        </Card>
      )}

      {proposal.deliverables.length > 0 && (
        <Card title="Deliverables">
          <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {proposal.deliverables.map((d) => (
              <li key={d.id} className="space-y-2 rounded-2xl border border-slate-200 p-4 text-sm">
                <h3 className="font-bold text-[#0B2545]"><span className="mr-2 text-[#1565C0]">{d.id}</span>{d.title}</h3>
                {d.description && <p className="leading-relaxed text-slate-600">{d.description}</p>}
                {d.format && <p className="text-slate-600"><strong className="text-slate-800">Delivered as:</strong> {d.format}</p>}
                {d.acceptance && <p className="text-slate-600"><strong className="text-slate-800">Accepted when:</strong> {d.acceptance}</p>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {proposal.phases.length > 0 && (
        <Card title="Plan">
          <ol className="divide-y divide-slate-100">
            {proposal.phases.map((p, i) => (
              <li key={i} className="grid grid-cols-1 gap-1 py-3 text-sm sm:grid-cols-[11rem_1fr] sm:gap-4">
                <span className="font-semibold text-[#1565C0]">{p.phase}</span>
                <div className="space-y-1">
                  <h3 className="font-bold text-[#0B2545]">{p.title}</h3>
                  {p.desc && <p className="leading-relaxed text-slate-600">{p.desc}</p>}
                  {p.gate && <p className="text-xs text-slate-500">{p.gate}</p>}
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Card title="Price and payments">
        {price ? <PriceTable price={price} /> : <p className="text-sm text-slate-600">The price is still being agreed.</p>}
      </Card>

      <Card title="Ask for a change or a clarification">
        <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (text.trim() && (await send('request_revision', { topic, notes: text.trim() }, 'Thank you. Your request has been sent. We will answer or send an updated proposal.'))) setText(''); }}>
          <label className="block text-xs font-semibold text-slate-700">
            About
            <select value={topic} onChange={(e) => setTopic(e.target.value)} className={inputClass}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select>
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Your message
            <textarea required rows={4} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
          </label>
          {error && <Notice tone="error">{error}</Notice>}
          {done && <Notice tone="success">{done}</Notice>}
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <SubmitButton busy={busy} disabled={!text.trim()} tone="secondary">Send request</SubmitButton>
            <Link href={`/engagement/${engagementRef}/acceptance`} className={adminButton('primary', 'md', 'w-full sm:w-auto')}>Continue to acceptance</Link>
          </div>
        </form>
      </Card>
    </div>
  );
}

export function PriceTable({ price }: { price: PriceLines }) {
  return (
    <div className="space-y-4 text-sm">
      <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
        {price.rows.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 p-3 sm:flex-row sm:justify-between sm:gap-6"><dt className="text-slate-600">{label}</dt><dd className="font-semibold text-slate-900 sm:text-right">{value}</dd></div>
        ))}
        <div className="flex justify-between gap-6 rounded-b-2xl bg-[#0B2545] p-3 text-white"><dt className="font-semibold">Total</dt><dd className="font-bold">{price.total}</dd></div>
      </dl>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {price.payments.map(([name, due, amount]) => (
          <li key={name} className="rounded-2xl border border-slate-200 p-4">
            <p className="text-slate-600">{name}</p>
            <p className="text-lg font-bold text-[#0B2545]">{amount}</p>
            <p className="text-xs text-slate-500">{due}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

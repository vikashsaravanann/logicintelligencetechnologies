'use client';

import { useState } from 'react';
import type { PublishedStage } from '@/lib/engagements/project-record';
import { Card, Field, inputClass, Notice, PublishedContent, SubmitButton, useStageAction } from '../components/StageParts';

export interface ChangeRequest {
  crNumber: string;
  title: string;
  category?: string;
  urgency?: string;
  description?: string;
  status: string;
  submittedAt: string;
}

const CATEGORIES = ['New feature', 'Change to a page or a workflow', 'Connection to another service', 'Data or reports'];
const URGENCY = ['Low', 'Medium', 'High', 'Critical'];

interface Props {
  engagementRef: string;
  contactName: string;
  contactEmail: string;
  content: PublishedStage | null;
  requests: ChangeRequest[];
  finished: boolean;
}

export default function DevelopmentStageClient({ engagementRef, contactName, contactEmail, content, requests, finished }: Props) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [urgency, setUrgency] = useState(URGENCY[1]);
  const [description, setDescription] = useState('');
  const { send, busy, error, done } = useStageAction(engagementRef, 'development');

  return (
    <div className="space-y-6">
      <PublishedContent title="Progress" content={content} linkLabel="Open the preview" pending="Development has not been reported yet. The milestones of your project and a link to the preview appear here as soon as we publish them." />
      <Card title="Change requests">
        {requests.length === 0 ? (
          <p className="text-sm text-slate-600">There are no change requests for this project.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
            {requests.map((r) => (
              <li key={r.crNumber} className="space-y-1 p-4 text-sm">
                <p className="flex flex-wrap items-center justify-between gap-2"><strong className="text-[#0B2545]">{r.title}</strong><span className="text-xs font-semibold text-slate-600">{r.status}</span></p>
                {r.description && <p className="whitespace-pre-line break-words text-slate-600">{r.description}</p>}
                <p className="text-xs text-slate-500">{[r.crNumber, r.category, r.urgency, new Date(r.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })].filter(Boolean).join(' · ')}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {!finished && (
        <Card title="Ask for a change">
          <p className="text-sm leading-relaxed text-slate-600">We check the effect on price and schedule and send it to you. Nothing changes until you agree.</p>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await send('submit_rfc', { title: title.trim(), category, urgency, description: description.trim(), requestedBy: contactName, requestedEmail: contactEmail }, 'Thank you. Your change request is recorded in the list above.')) {
                setTitle('');
                setDescription('');
              }
            }}
          >
            <Field label="What should change?" value={title} onChange={setTitle} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-slate-700">Type<select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              <label className="block text-xs font-semibold text-slate-700">Urgency<select value={urgency} onChange={(e) => setUrgency(e.target.value)} className={inputClass}>{URGENCY.map((c) => <option key={c}>{c}</option>)}</select></label>
            </div>
            <label className="block text-xs font-semibold text-slate-700">Describe the change and why you need it<textarea required rows={4} maxLength={3000} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} /></label>
            {error && <Notice tone="error">{error}</Notice>}
            {done && <Notice tone="success">{done}</Notice>}
            <SubmitButton busy={busy} disabled={!title.trim() || !description.trim()}>Send the change request</SubmitButton>
          </form>
        </Card>
      )}
    </div>
  );
}

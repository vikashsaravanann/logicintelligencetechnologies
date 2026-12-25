'use client';

import { useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { adminButton } from '@/components/portal/ui';
import type { PublishedStage } from '@/lib/engagements/project-record';

export const cardClass = 'bg-white rounded-3xl border border-[#DFE7EF] ring-1 ring-[#DFE7EF]/60 p-6 sm:p-8 shadow-xs';
export const inputClass =
  'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1565C0]';

export function Card({ title, id, aside, children }: { title: string; id?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className={`${cardClass} space-y-4 scroll-mt-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <h2 className="text-lg font-bold text-[#0B2545]">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'success' | 'error'; children: ReactNode }) {
  const look = {
    info: 'border-blue-200 bg-blue-50 text-blue-900',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    error: 'border-red-200 bg-red-50 text-red-800',
  }[tone];
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-2xl border p-4 text-sm leading-relaxed ${look}`}>{children}</div>;
}

/** Sends an action of a step. A failure is always shown, never swallowed. */
export function useStageAction(engagementRef: string, stageKey: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function send(action: string, payload: Record<string, unknown>, success: string, stage = stageKey): Promise<boolean> {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      const res = await fetch(`/api/engagements/${engagementRef}/stages/${stage}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || 'This could not be saved. Please try again.');
      setDone(success);
      router.refresh();
      return true;
    } catch (err) {
      setError(err instanceof TypeError ? 'No connection. Nothing was saved. Please check your internet and try again.' : (err as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { send, busy, error, done, setError };
}

export function SubmitButton({ busy, children, disabled, tone = 'primary' }: { busy: boolean; children: ReactNode; disabled?: boolean; tone?: 'primary' | 'secondary' | 'danger' }) {
  return (
    <button type="submit" disabled={busy || disabled} aria-busy={busy} className={adminButton(tone, 'md', 'w-full sm:w-auto')}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      <span>{busy ? 'Saving…' : children}</span>
    </button>
  );
}

export function Field({ label, value, onChange, type = 'text', required = true }: { label: string; value: string; onChange: (v: string) => void; type?: string; required?: boolean }) {
  return (
    <label className="block text-xs font-semibold text-slate-700">
      {label}
      <input type={type} required={required} value={value} maxLength={200} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    </label>
  );
}

export function Consent({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-slate-700">
      <input type="checkbox" required checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-[#1565C0]" />
      <span>{children}</span>
    </label>
  );
}

/** A message to LIT about a step: a question or a wish for a change. */
export function MessageForm({ engagementRef, stageKey, action, field, title, hint, success, children }: {
  engagementRef: string; stageKey: string; action: string; field: string; title: string; hint: string; success: string; children?: ReactNode;
}) {
  const [text, setText] = useState('');
  const { send, busy, error, done } = useStageAction(engagementRef, stageKey);
  return (
    <details className={`${cardClass} group`}>
      <summary className="cursor-pointer text-sm font-bold text-[#1565C0]">{title}</summary>
      <form className="mt-4 space-y-4" onSubmit={async (e) => { e.preventDefault(); if (text.trim() && (await send(action, { [field]: text.trim() }, success))) setText(''); }}>
        {children}
        <label className="block text-xs font-semibold text-slate-700">
          {hint}
          <textarea required rows={4} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} className={inputClass} />
        </label>
        {error && <Notice tone="error">{error}</Notice>}
        {done && <Notice tone="success">{done}</Notice>}
        <SubmitButton busy={busy} disabled={!text.trim()}>Send</SubmitButton>
      </form>
    </details>
  );
}

const statusLook = (status: string) =>
  /^(Agreed|Completed|Delivered|Passed|Handed over|Ready)$/.test(status) ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
    : /^(In progress|Proposed|Passed with remarks)$/.test(status) ? 'border-blue-200 bg-blue-50 text-blue-800'
      : 'border-slate-200 bg-slate-50 text-slate-700';

/** What LIT published for this step. Nothing is shown in its place while it is missing. */
export function PublishedContent({ title, content, pending, linkLabel }: { title: string; content: PublishedStage | null; pending: string; linkLabel: string }) {
  if (!content) return <Card title={title}><p className="text-sm leading-relaxed text-slate-600">{pending}</p></Card>;
  return (
    <Card title={title} aside={content.publishedAt ? <span className="text-xs text-slate-500">Updated {new Date(content.publishedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })}</span> : null}>
      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{content.summary}</p>
      {content.link && (
        <a href={content.link} target="_blank" rel="noopener noreferrer" className={adminButton('secondary', 'sm')}>{linkLabel}</a>
      )}
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
        {content.rows.map((row, i) => (
          <li key={i} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 space-y-1">
              <h3 className="break-words text-sm font-bold text-[#0B2545]">{row.title}</h3>
              {row.details && <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-600">{row.details}</p>}
              {row.reference && <p className="break-all text-xs text-slate-500">{row.reference}</p>}
            </div>
            <span className={`w-fit shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${statusLook(row.status)}`}>{row.status}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

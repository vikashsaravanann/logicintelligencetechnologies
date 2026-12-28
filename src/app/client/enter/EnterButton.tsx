'use client';

import { useRef, useState } from 'react';

interface Entered { ok: boolean; error?: string; next?: string; token_hash?: string; type?: string }

/** One press: our server makes a one-time sign-in, and this form uses it at once. */
export function EnterButton({ token, login }: { token: string; login: string }) {
  const form = useRef<HTMLFormElement>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);

  async function open() {
    setBusy(true);
    setProblem(null);
    const r: Entered = await fetch('/api/projects/enter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, referrerPolicy: 'no-referrer', body: JSON.stringify({ t: token }) })
      .then((res) => res.json())
      .catch(() => ({ ok: false, error: 'There is no connection. Please try again.' }));
    if (r.ok && form.current) {
      for (const [name, value] of Object.entries({ token_hash: r.token_hash, type: r.type, next: r.next })) (form.current.elements.namedItem(name) as HTMLInputElement).value = value ?? '';
      form.current.submit();
      return;
    }
    setBusy(false);
    setProblem(r.error ?? 'This did not work. Please sign in.');
  }

  return (
    <div className="mt-6">
      <form ref={form} method="post" action="/auth/confirm/open" className="hidden">
        <input name="token_hash" type="hidden" /><input name="type" type="hidden" /><input name="next" type="hidden" />
      </form>
      <button type="button" onClick={open} disabled={busy} className="lit-btn lit-btn-primary min-h-12 w-full justify-center disabled:opacity-60">{busy ? 'One moment' : 'Open my project'}</button>
      <div aria-live="polite">
        {problem ? (
          <>
            <p className="mt-4 text-sm text-slate-700">{problem}</p>
            <a href={login} className="lit-btn lit-btn-secondary mt-3 min-h-12 w-full justify-center">Sign in</a>
          </>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { rememberSent, useSentForm } from "@/lib/forms/sent-forms";

/** Stands in the place of a form that has been sent. */
export function AlreadySent({ title, children, link, onOther, otherLabel }: { title: string; children: ReactNode; link?: { href: string; label: string }; onOther?: () => void; otherLabel?: string }) {
  return (
    <div role="status" className="space-y-4 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-8 text-center sm:p-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <CheckCircle2 aria-hidden className="h-7 w-7" />
      </div>
      <h2 className="text-2xl font-bold text-[#0B2545]">{title}</h2>
      <div className="mx-auto max-w-lg space-y-2 text-sm leading-relaxed text-[#475569]">{children}</div>
      <div className="flex flex-col items-center gap-3 pt-2">
        {link ? <Link href={link.href} className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-[#DFE7EF] bg-white px-6 text-xs font-semibold text-[#0B2545] transition-colors hover:border-[#1565C0]">{link.label}</Link> : null}
        {onOther ? <button type="button" onClick={onOther} className="min-h-11 px-3 text-xs font-medium text-[#475569] underline underline-offset-4">{otherLabel}</button> : null}
      </div>
    </div>
  );
}

/** On a page that is only shown after success, such as a paid consultation. */
export function RememberSent({ form, id, note, until }: { form: string; id?: string; note?: string; until?: string }) {
  useEffect(() => rememberSent(form, { id, note, until }), [form, id, note, until]);
  return null;
}

/** "Apply for Role", or "Applied" when the application was sent from this browser. */
export function WhenSent({ form, sent, children }: { form: string; sent: ReactNode; children: ReactNode }) {
  return useSentForm(form) ? sent : children;
}

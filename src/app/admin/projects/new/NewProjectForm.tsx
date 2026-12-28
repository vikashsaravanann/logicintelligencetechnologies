"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { KINDS, type ProjectKind } from "@/lib/projects/answers";
import { adminProjectPath } from "@/lib/projects/steps";
import { AdminBackLink } from "../../components/AdminBackLink";
import { AdminCard, AdminPageHeader, adminButton } from "../../components/ui";
import { createProject } from "../actions";
import { FIELD, Field, useTwoPresses } from "../parts";

/** A new project at step 1. The client gets a welcome email, so it needs two presses. */
export function NewProjectForm() {
  const router = useRouter(), { sure, press, reset } = useTwoPresses();
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [known, setKnown] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!press("open")) return;
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? "");
    setBusy(true); setError(null); setKnown(null);
    const r = await createProject({ name: v("name"), business: v("business"), email: v("email"), phone: v("phone"), kind: v("kind") as ProjectKind, wish: v("wish") }).catch(() => ({ ok: false as const, error: "This did not work. Please try again in a minute." }));
    if (r.ok && !r.already) return router.push(adminProjectPath(r.id));
    setBusy(false);
    if (r.ok) setKnown(r.id); else setError(r.error);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <AdminPageHeader back={<AdminBackLink href="/admin/projects" label="Projects" />} title="New project" description="The project starts with step 1. The client gets one email with the link." />
      <AdminCard>
        <form onSubmit={(e) => void submit(e)} onChange={reset} className="grid gap-4 sm:grid-cols-2">
          <Field label="Name of the client"><input name="name" required minLength={2} maxLength={120} autoComplete="off" className={FIELD} /></Field>
          <Field label="Business"><input name="business" maxLength={160} autoComplete="off" className={FIELD} /></Field>
          <Field label="Email"><input name="email" type="email" required maxLength={254} autoComplete="off" className={FIELD} /></Field>
          <Field label="Phone or WhatsApp"><input name="phone" type="tel" maxLength={30} autoComplete="off" className={FIELD} /></Field>
          <Field label="What is it?" className="sm:col-span-2"><select name="kind" className={FIELD}>{Object.entries(KINDS).map(([k, words]) => <option key={k} value={k}>{words}</option>)}</select></Field>
          <Field label="First wishes, if you know them (the client sees them in the form)" className="sm:col-span-2"><textarea name="wish" rows={5} maxLength={4000} className={`${FIELD} resize-y`} /></Field>
          <div role="status" className="space-y-2 text-sm sm:col-span-2">
            {error ? <p className="text-red-700">{error}</p> : null}
            {known ? <p className="text-amber-800">This client has an open project of this kind already. Nothing was sent. <Link href={adminProjectPath(known)} className="font-semibold underline">Open it</Link></p> : null}
          </div>
          <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:justify-end">
            <Link href="/admin/projects" className={adminButton("secondary")}>Cancel</Link>
            <button type="submit" disabled={busy} className={adminButton(sure === "open" ? "danger" : "primary", "md", "sm:min-w-52")}>{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}{sure === "open" ? "Press again to send" : "Open the project"}</button>
          </div>
        </form>
      </AdminCard>
    </div>
  );
}

"use client";

import Link from "next/link";
import { stepOfKey } from "@/lib/projects/steps";
import { ArrowRight, Briefcase, FileSignature, Layers } from "lucide-react";
import { EmptyNote, Row, Section, StatusPill, fmtDate, fmtRupees, linkBtn } from "./shared";

type Engagement = { id: string; engagement_ref: string; project_title: string | null; company_name: string | null; status: string | null; current_stage: string | null; updated_at: string | null; created_at: string };
type Project = { id: string; project_code: string | null; name: string | null; status: string | null; lifecycle_status: string | null; progress: number | null; due_date: string | null; created_at: string };
type Quotation = { id: string; quotation_ref: string | null; project_title: string | null; status: string | null; total_payable_paise: number | null; valid_until: string | null; secure_token: string | null; created_at: string };

export function ProjectsTab({ engagements, projects, quotations }: { engagements: Engagement[]; projects: Project[]; quotations: Quotation[] }) {
  const empty = engagements.length + projects.length + quotations.length === 0;
  if (empty) {
    return (
      <Section title="Your projects" icon={Briefcase}>
        <EmptyNote
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/pricing" className={linkBtn}>See services & prices</Link>
              <Link href="/book-consultation" className={linkBtn}>Book a consultation — ₹49</Link>
            </div>
          }
        >
          When you buy a service plan or we start an engagement with you, your project, its current stage and any quotations appear here.
        </EmptyNote>
      </Section>
    );
  }

  return (
    <div className="space-y-6">
      {engagements.length > 0 ? (
        <Section title="Active engagements" icon={Layers} count={engagements.length}>
          <ul className="space-y-2.5">
            {engagements.map((e) => (
              <Row
                key={e.id}
                title={e.project_title || e.company_name || e.engagement_ref}
                meta={`${e.engagement_ref}${e.current_stage ? ` · ${stepOfKey(e.current_stage)?.title ?? ""}` : ""} · Updated ${fmtDate(e.updated_at || e.created_at)}`}
                right={
                  <>
                    <StatusPill status={e.status} />
                    <Link href={`/client/projects/${encodeURIComponent(e.engagement_ref)}`} className={linkBtn}>
                      Open workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  </>
                }
              />
            ))}
          </ul>
        </Section>
      ) : null}

      {projects.length > 0 ? (
        <Section title="Projects" icon={Briefcase} count={projects.length}>
          <ul className="space-y-3">
            {projects.map((p) => {
              const pct = Math.max(0, Math.min(100, Number(p.progress || 0)));
              return (
                <li key={p.id} className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-4 py-4">
                  <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:text-left">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-[var(--lit-navy,#0B2545)]">{p.name || "Project"}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--lit-text-muted,#52677C)]">
                        {p.project_code ? `${p.project_code} · ` : ""}{p.due_date ? `Target ${fmtDate(p.due_date)}` : `Started ${fmtDate(p.created_at)}`}
                      </p>
                    </div>
                    <StatusPill status={p.lifecycle_status || p.status} />
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white ring-1 ring-[var(--lit-border-light,#DFE7EF)]">
                      <div className="h-full rounded-full bg-gradient-to-r from-[var(--lit-blue,#1565C0)] to-[var(--lit-teal,#1FA9A2)] transition-[width] duration-700" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-10 text-right font-mono text-xs font-bold text-[var(--lit-navy,#0B2545)]">{pct}%</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      ) : null}

      {quotations.length > 0 ? (
        <Section title="Quotations" icon={FileSignature} count={quotations.length}>
          <ul className="space-y-2.5">
            {quotations.map((q) => (
              <Row
                key={q.id}
                title={q.project_title || q.quotation_ref || "Quotation"}
                meta={`${q.quotation_ref ?? ""}${q.valid_until ? ` · Valid until ${fmtDate(q.valid_until)}` : ""}`}
                right={
                  <>
                    {q.total_payable_paise ? <span className="font-mono text-base font-bold text-[var(--lit-navy,#0B2545)]">{fmtRupees(q.total_payable_paise)}</span> : null}
                    <StatusPill status={q.status} />
                    {q.secure_token ? (
                      <Link href={`/quotation/${q.secure_token}`} className={linkBtn}>
                        View <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                      </Link>
                    ) : null}
                  </>
                }
              />
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import {
  JOB_CATEGORIES,
  OPEN_ROLES,
  ROLE_LOCATION_NOTE,
  ROLE_WORK_MODE,
} from "@/data/jobsRolesData";
import { REPLY_TIME } from "@/config/reply-times";
import { RoleCard } from "@/components/jobs/role-card";
import type { FilledRoleMember } from "@/lib/jobs/filled-roles";
import { oneLineText } from "@/lib/brand-name";

const HIRING_PROCESS = [
  {
    step: "01",
    title: "Role-Specific Application",
    detail:
      `Read the full role brief, answer two short questions about the role, and upload your resume as a PDF. One application for each role is enough: we contact you ${REPLY_TIME.application}.`,
  },
  {
    step: "02",
    title: "Founder review",
    detail:
      "Shortlisted applicants meet Vikash Saravanan, Founder & CEO, for a focused 30-minute conversation.",
  },
  {
    step: "03",
    title: "Digital agreement",
    detail:
      "Selected candidates get a private link to read and sign their agreement online. The signed copy is sealed so it cannot be changed.",
  },
  {
    step: "04",
    title: "Staff workspace",
    detail:
      "Once you sign, your staff workspace is set up for your role and the login details are emailed to you.",
  },
];

export function JobsClient({
  filledRoles = {},
}: {
  filledRoles?: Record<string, FilledRoleMember>;
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return OPEN_ROLES.filter(
      (role) =>
        role.title.toLowerCase().includes(q) ||
        role.summary.toLowerCase().includes(q) ||
        role.tierLabel.toLowerCase().includes(q) ||
        role.deliverables.some((d) => d.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  const countFor = (key: string) => OPEN_ROLES.filter((r) => r.tier === key).length;

  return (
    <main className="min-h-screen bg-[#FFFFFF] text-[#121826]">
      {/* 1. HERO */}
      <section className="relative border-b border-[#DFE7EF] bg-[#F8FAFC]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 sm:pt-36 sm:pb-20 text-center space-y-8">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#DFE7EF] text-xs font-semibold text-[#1565C0] shadow-2xs">
              <Sparkles className="w-3.5 h-3.5" aria-hidden />
              <span>{OPEN_ROLES.length} open roles · {ROLE_WORK_MODE} · {ROLE_LOCATION_NOTE}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0B2545] leading-[1.14] max-w-3xl mx-auto">
              Careers at <span className="lit-name">Logic&nbsp;Intelligence&nbsp;Technologies</span>
            </h1>

            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl mx-auto">
              We build websites, software, AI agents and Health Care systems for businesses. Pick a team
              below to see its open roles. Every role is hybrid, and every hire signs a clear digital
              agreement before day one.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="#teams"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] text-white text-sm font-semibold transition-colors shadow-xs"
            >
              <span>See open teams</span>
              <ArrowRight className="w-4 h-4" aria-hidden />
            </a>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-[#F8FAFC] text-[#0B2545] border border-[#DFE7EF] text-sm font-semibold transition-colors shadow-2xs"
            >
              <span>About the company</span>
            </Link>
          </div>

          {/* Founder & CEO (seat filled) */}
          <div className="max-w-2xl mx-auto text-left pt-2">
            <div className="rounded-3xl bg-white border border-[#DFE7EF] shadow-xs overflow-hidden">
              <div className="px-6 py-3.5 border-b border-[#DFE7EF] bg-[#F8FAFC] flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0B2545]">Founder &amp; CEO</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <BadgeCheck className="w-3.5 h-3.5" aria-hidden />
                  Filled
                </span>
              </div>
              <div className="p-6 flex flex-col sm:flex-row gap-5 items-center sm:items-start text-center sm:text-left">
                <div className="relative w-24 h-28 sm:w-28 sm:h-32 rounded-2xl overflow-hidden border border-[#DFE7EF] bg-[#F8FAFC] shrink-0">
                  <Image
                    src="/images/founder/founder-hero-portrait.jpg"
                    alt="Vikash Saravanan, Founder and CEO of Logic Intelligence Technologies"
                    fill
                    className="object-cover object-bottom"
                    sizes="112px"
                    priority
                  />
                </div>
                <div className="space-y-2 min-w-0">
                  <div>
                    <h2 className="text-lg font-bold text-[#0B2545]">Vikash Saravanan</h2>
                    <p className="text-xs font-semibold text-[#1565C0]">Founder &amp; CEO</p>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Leads product, engineering and partnerships, and personally reviews every
                    application for the {OPEN_ROLES.length} open roles.
                  </p>
                  <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-[11px] font-medium text-[#64748B]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#1565C0]" aria-hidden />
                      Coimbatore, Tamil Nadu
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" aria-hidden />
                      Digital onboarding
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TEAMS: 5 categories in a centred 3 + 2 grid */}
      <section id="teams" className="py-16 bg-white scroll-mt-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#1565C0]">Open teams</span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0B2545]">Choose where you fit</h2>
            <p className="text-sm text-[#475569]">
              Five teams, {OPEN_ROLES.length} roles. Open a team to read each role and apply.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6">
            {JOB_CATEGORIES.map((c) => {
              const n = countFor(c.key);
              return (
                <Link
                  key={c.key}
                  href={`/jobs/category/${c.slug}`}
                  className="group flex w-full flex-col rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 text-left shadow-2xs transition-all hover:border-[#6D4AFF]/50 hover:bg-white hover:shadow-md sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]"
                >
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E4DDFF] bg-white px-3 py-1 text-[11px] font-semibold text-[#6D4AFF]">
                    <Users className="h-3.5 w-3.5" aria-hidden />
                    {n} {n === 1 ? "role" : "roles"}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-[#0B2545]">{c.label}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#475569]">{oneLineText(c.blurb)}</p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#6D4AFF]">
                    View roles
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Search across every role */}
          <div className="mt-14 flex flex-col items-center gap-4">
            <label htmlFor="role-search" className="text-sm font-semibold text-[#0B2545]">
              Know what you are looking for?
            </label>
            <div className="relative w-full max-w-md">
              <Search className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
              <input
                id="role-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roles or skills, e.g. AI, sales, design"
                className="w-full h-11 pl-11 pr-4 rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] text-sm text-[#121826] placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:border-[#0B2545] transition-colors"
              />
            </div>
          </div>

          {searchQuery.trim() ? (
            searchResults.length === 0 ? (
              <p className="mt-8 text-center text-sm text-[#475569]">
                No roles match &ldquo;{searchQuery}&rdquo;. Try a broader word, or open a team above.
              </p>
            ) : (
              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {searchResults.map((role) => (
                  <RoleCard key={role.id} role={role} filled={filledRoles[role.id]} />
                ))}
              </div>
            )
          ) : null}
        </div>
      </section>

      {/* 4. CENTERED HIRING & DIGITAL AGREEMENT WORKFLOW */}
      <section className="py-16 bg-[#F8FAFC] border-t border-[#DFE7EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1565C0]">
              How hiring works
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">
              From application to your first day
            </h2>
            <p className="text-sm text-[#475569]">
              Four clear steps, all online. You always know where your application stands.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HIRING_PROCESS.map((item) => (
              <div
                key={item.step}
                className="rounded-3xl bg-white border border-[#DFE7EF] p-6 space-y-2.5 shadow-2xs"
              >
                <span className="inline-flex items-center justify-center w-9 h-9 rounded-2xl bg-[#EFF6FF] text-[#1565C0] text-xs font-bold border border-[#BFDBFE]">
                  {item.step}
                </span>
                <h3 className="text-sm font-bold text-[#0B2545]">{item.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export default JobsClient;

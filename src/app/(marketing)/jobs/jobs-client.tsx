"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import {
  JOB_TIER_TABS,
  OPEN_ROLES,
  type JobTierKey,
} from "@/data/jobsRolesData";
import { ALL_30_AGREEMENTS_MAP } from "@/lib/agreements/extended-catalog";
import type { FilledRoleMember } from "@/lib/jobs/filled-roles";

const HIRING_PROCESS = [
  {
    step: "01",
    title: "Role-Specific Application",
    detail:
      "Open a dedicated full-screen form for your role, answer tier-specific prompts, and upload your PDF resume.",
  },
  {
    step: "02",
    title: "Founder & Technical Review",
    detail:
      "Shortlisted applicants meet Vikash Saravanan and domain leads for a focused 30-minute practical review.",
  },
  {
    step: "03",
    title: "Digital Agreement & E-Sign",
    detail:
      "Selected candidates receive a private token-gated Digital Agreement with SHA-256 tamper-evident sealing.",
  },
  {
    step: "04",
    title: "Automatic Staff Workspace",
    detail:
      "Once your agreement is signed, your role-aligned Staff Workspace is provisioned automatically and sent to your email.",
  },
];

const TIER_COLORS: Record<JobTierKey, { badge: string; dot: string }> = {
  c_suite: {
    badge: "bg-[#EFF6FF] text-[#1565C0] border-[#BFDBFE]",
    dot: "bg-[#1565C0]",
  },
  directors: {
    badge: "bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]",
    dot: "bg-[#0E7490]",
  },
  managers: {
    badge: "bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]",
    dot: "bg-[#15803D]",
  },
  staff: {
    badge: "bg-[#F8FAFC] text-[#334155] border-[#CBD5E1]",
    dot: "bg-[#334155]",
  },
};

const TIER_SECTIONS: { key: JobTierKey; title: string; blurb: string }[] = [
  { key: "c_suite", title: "C-Suite & Co-Founder", blurb: "Company-level ownership and equity-linked seats" },
  { key: "directors", title: "Directors & Heads", blurb: "Own a function end to end" },
  { key: "managers", title: "Managers & Leads", blurb: "Run delivery, teams and clients day to day" },
  { key: "staff", title: "Engineering & Staff", blurb: "Build and ship the work" },
];

export function JobsClient({
  filledRoles = {},
}: {
  filledRoles?: Record<string, FilledRoleMember>;
}) {
  const [activeTier, setActiveTier] = useState<"all" | JobTierKey>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRoles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OPEN_ROLES.filter((role) => {
      const matchesTier = activeTier === "all" || role.tier === activeTier;
      if (!matchesTier) return false;
      if (!q) return true;
      return (
        role.title.toLowerCase().includes(q) ||
        role.summary.toLowerCase().includes(q) ||
        role.tierLabel.toLowerCase().includes(q) ||
        role.location.toLowerCase().includes(q)
      );
    });
  }, [activeTier, searchQuery]);

  const tierCounts = useMemo(() => {
    return {
      all: OPEN_ROLES.length,
      c_suite: OPEN_ROLES.filter((r) => r.tier === "c_suite").length,
      directors: OPEN_ROLES.filter((r) => r.tier === "directors").length,
      managers: OPEN_ROLES.filter((r) => r.tier === "managers").length,
      staff: OPEN_ROLES.filter((r) => r.tier === "staff").length,
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#FFFFFF] text-[#121826]">
      {/* 1. CENTERED EDITORIAL HERO SECTION (Safe top spacing for mobile header) */}
      <section className="relative border-b border-[#DFE7EF] bg-[#F8FAFC]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 sm:pt-36 sm:pb-20 text-center space-y-8">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#DFE7EF] text-xs font-semibold text-[#1565C0] shadow-2xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Coimbatore &amp; Hybrid Leadership Hiring &bull; {OPEN_ROLES.length} Open Roles</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0B2545] leading-[1.14] max-w-3xl mx-auto">
              Build High-Trust Software, AI &amp; Health Care Systems With Us
            </h1>

            <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl mx-auto">
              Logic Intelligence Technologies is hiring across four structured tiers — from
              Co-Founder and C-Suite executives to Directors, Functional Managers, and Core
              Engineering Specialists. Every hire onboards through a transparent, 100% digital
              agreement and automatic Staff Workspace activation.
            </p>
          </div>

          {/* Centered Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
            <div className="rounded-2xl bg-white border border-[#DFE7EF] p-4 shadow-2xs">
              <div className="text-2xl font-bold text-[#0B2545]">{tierCounts.c_suite}</div>
              <div className="text-xs font-medium text-[#64748B] mt-0.5">C-Suite &amp; Co-Founder</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DFE7EF] p-4 shadow-2xs">
              <div className="text-2xl font-bold text-[#0B2545]">{tierCounts.directors}</div>
              <div className="text-xs font-medium text-[#64748B] mt-0.5">Directors &amp; Heads</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DFE7EF] p-4 shadow-2xs">
              <div className="text-2xl font-bold text-[#0B2545]">{tierCounts.managers}</div>
              <div className="text-xs font-medium text-[#64748B] mt-0.5">Managers &amp; Leads</div>
            </div>
            <div className="rounded-2xl bg-white border border-[#DFE7EF] p-4 shadow-2xs">
              <div className="text-2xl font-bold text-[#0B2545]">{tierCounts.staff}</div>
              <div className="text-xs font-medium text-[#64748B] mt-0.5">Core Specialists</div>
            </div>
          </div>

          {/* Centered CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="#open-positions"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] text-white text-sm font-semibold transition-colors shadow-xs"
            >
              <span>Explore {OPEN_ROLES.length} Open Roles</span>
              <ArrowRight className="w-4 h-4" />
            </a>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white hover:bg-[#F8FAFC] text-[#0B2545] border border-[#DFE7EF] text-sm font-semibold transition-colors shadow-2xs"
            >
              <span>Company Overview</span>
            </Link>
          </div>

          {/* Centered Founder & CEO (Filled / Occupied) Card */}
          <div className="max-w-2xl mx-auto text-left pt-2">
            <div className="rounded-3xl bg-white border border-[#DFE7EF] shadow-xs ring-1 ring-[#DFE7EF] overflow-hidden">
              <div className="px-6 py-3.5 border-b border-[#DFE7EF] bg-[#F8FAFC] flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0B2545]">
                  Executive Leadership &mdash; Seat Occupied
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  Filled
                </span>
              </div>

              <div className="p-6 flex flex-col sm:flex-row gap-5 items-center sm:items-start text-center sm:text-left">
                <div className="relative w-24 h-28 sm:w-28 sm:h-32 rounded-2xl overflow-hidden border border-[#DFE7EF] bg-[#F8FAFC] shrink-0">
                  <Image
                    src="/images/founder/founder-hero-portrait.jpg"
                    alt="Vikash Saravanan — Founder and Chief Executive Officer"
                    fill
                    className="object-cover object-bottom"
                    sizes="112px"
                    priority
                  />
                </div>
                <div className="space-y-2 min-w-0">
                  <div>
                    <h2 className="text-lg font-bold text-[#0B2545]">Vikash Saravanan</h2>
                    <p className="text-xs font-semibold text-[#1565C0]">
                      Founder &amp; Chief Executive Officer (CEO)
                    </p>
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Leads product vision, architecture governance, enterprise partnerships, and
                    all 24 leadership and specialist hires at Logic Intelligence Technologies.
                  </p>
                  <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-3 text-[11px] font-medium text-[#64748B]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#1565C0]" />
                      Coimbatore, Tamil Nadu
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      100% Digital Onboarding
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. TELEMETRY BAR */}
      <section className="border-b border-[#DFE7EF] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="flex items-start gap-3.5 p-5 rounded-3xl bg-[#F8FAFC] border border-[#DFE7EF]">
              <div className="p-2.5 rounded-2xl bg-white border border-[#DFE7EF] text-[#1565C0] shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">4-Tier Org Architecture</h3>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Clear reporting lines from Co-Founder &amp; C-Suite down to Directors, Managers,
                  and Staff Specialists.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-3xl bg-[#F8FAFC] border border-[#DFE7EF]">
              <div className="p-2.5 rounded-2xl bg-white border border-[#DFE7EF] text-[#1565C0] shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">Full-Screen Role Intake</h3>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Every role opens a dedicated, distraction-free application page tailored to that
                  tier&apos;s responsibilities.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 p-5 rounded-3xl bg-[#F8FAFC] border border-[#DFE7EF]">
              <div className="p-2.5 rounded-2xl bg-white border border-[#DFE7EF] text-[#1565C0] shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">Auto Staff Workspace</h3>
                <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                  Signing your SHA-256 Digital Agreement automatically provisions your private
                  Staff Workspace and sends login details.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. OPEN POSITIONS DIRECTORY (24 ROLES ACROSS 4 TIERS) */}
      <section id="open-positions" className="py-16 bg-white scroll-mt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Centered Section Header */}
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-[#1565C0]">
              Active Openings
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-[#0B2545]">
              24 Open Leadership, Management &amp; Specialist Roles
            </h2>
            <p className="text-sm text-[#475569]">
              Filter by organizational tier or search by role keyword. Selecting{" "}
              <span className="font-semibold text-[#0B2545]">Apply for Role</span> opens a
              dedicated full-screen application page.
            </p>
          </div>

          {/* Search & Tier Filter Controls */}
          <div className="flex flex-col items-center gap-4 pb-8 border-b border-[#DFE7EF]">
            <div className="relative w-full max-w-md">
              <Search className="w-4 h-4 text-[#64748B] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roles, skills, or location..."
                className="w-full h-11 pl-11 pr-4 rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] text-sm text-[#121826] placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:border-[#0B2545] transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {JOB_TIER_TABS.map((tab) => {
                const isActive = activeTier === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTier(tab.key)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-semibold border transition-all cursor-pointer ${
                      isActive
                        ? "bg-[#0B2545] text-white border-[#0B2545] shadow-xs"
                        : "bg-[#F8FAFC] text-[#334155] border-[#DFE7EF] hover:bg-white hover:border-[#1565C0]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Roles Grid */}
          {filteredRoles.length === 0 ? (
            <div className="py-16 text-center rounded-3xl border border-dashed border-[#DFE7EF] bg-[#F8FAFC] mt-8">
              <Users className="w-8 h-8 text-[#94A3B8] mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#0B2545]">
                No roles match &ldquo;{searchQuery}&rdquo;
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setActiveTier("all");
                }}
                className="mt-3 text-xs font-semibold text-[#1565C0] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="mt-10 space-y-16">
              {TIER_SECTIONS.filter((t) => filteredRoles.some((r) => r.tier === t.key)).map((t) => (
                <section key={t.key} aria-labelledby={`tier-${t.key}-title`} className="scroll-mt-28" id={`tier-${t.key}`}>
                  <div className="text-center max-w-2xl mx-auto mb-8">
                    <h3 id={`tier-${t.key}-title`} className="text-xl sm:text-2xl font-bold tracking-tight text-[#0B2545]">
                      {t.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#475569]">
                      {filteredRoles.filter((r) => r.tier === t.key).length} open roles · {t.blurb}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {filteredRoles.filter((r) => r.tier === t.key).map((role) => {
                const badgeStyle = TIER_COLORS[role.tier];
                const agreementDef = ALL_30_AGREEMENTS_MAP[role.recommendedAgreementType];
                const agreementLabel =
                  agreementDef?.title || "Standard Employment & NDA Agreement";

                return (
                  <article
                    key={role.id}
                    className="flex flex-col justify-between rounded-3xl border border-[#DFE7EF] bg-white p-6 shadow-2xs hover:border-[#1565C0] hover:shadow-md transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold border ${badgeStyle.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badgeStyle.dot}`} />
                          {role.tierLabel}
                        </span>
                        <span className="text-[11px] font-medium text-[#64748B]">
                          {role.location}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-[#0B2545] leading-snug">
                        {role.title}
                      </h3>

                      <p className="text-xs text-[#475569] mt-2 leading-relaxed">
                        {role.summary}
                      </p>

                      <div className="mt-4 pt-3.5 border-t border-[#F1F5F9] space-y-2">
                        {role.deliverables.map((item) => (
                          <div key={item} className="flex items-start gap-2 text-xs text-[#334155]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1565C0] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#DFE7EF] space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] gap-2">
                        <span className="text-[#64748B]">Reports to</span>
                        <span className="font-semibold text-[#0B2545] text-right">
                          {role.reportsTo}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] gap-2">
                        <span className="text-[#64748B]">Compensation</span>
                        <span className="font-semibold text-[#0B2545] text-right">
                          {role.compensation}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] gap-2">
                        <span className="text-[#64748B] shrink-0">Onboarding Track</span>
                        <span className="font-semibold text-[#1565C0] text-right truncate">
                          {agreementLabel}
                        </span>
                      </div>

                      <div className="pt-2">
                        {filledRoles[role.id] ? (
                          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" />
                                Seat Filled / Allocated
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              {filledRoles[role.id].avatarUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={filledRoles[role.id].avatarUrl!}
                                  alt={filledRoles[role.id].fullName}
                                  className="w-10 h-10 rounded-full object-cover border border-emerald-300 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-[#0B2545] text-white flex items-center justify-center text-xs font-bold shrink-0">
                                  {filledRoles[role.id].fullName
                                    .split(" ")
                                    .map((p) => p[0])
                                    .join("")
                                    .slice(0, 2)
                                    .toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[#0B2545] truncate">
                                  {filledRoles[role.id].fullName}
                                </p>
                                <p className="text-[11px] text-[#475569] truncate">
                                  {filledRoles[role.id].jobTitle}
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <Link
                            href={`/jobs/apply/${role.id}`}
                            className="w-full h-11 rounded-2xl bg-[#0B2545] hover:bg-[#1565C0] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-2xs transition-colors"
                          >
                            <Briefcase className="w-3.5 h-3.5" />
                            <span>Apply for Role</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. CENTERED HIRING & DIGITAL AGREEMENT WORKFLOW */}
      <section className="py-16 bg-[#F8FAFC] border-t border-[#DFE7EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1565C0]">
              Transparent Onboarding
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">
              From Application to Automatic Staff Workspace
            </h2>
            <p className="text-sm text-[#475569]">
              Every selected candidate moves cleanly from founder review to a SHA-256 sealed
              Digital Agreement and instant Staff Workspace activation.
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

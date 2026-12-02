"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Building2,
  CheckCircle2,
  FileCheck2,
  FileText,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  JOB_TIER_TABS,
  OPEN_ROLES,
  type JobTierKey,
  type OpenLeadershipRole,
} from "@/data/jobsRolesData";

const FOUNDER_PILLARS = [
  {
    label: "Platform & Architecture",
    value: "Next.js, Python FastAPI & PostgreSQL RLS",
  },
  {
    label: "Core Industries",
    value: "Health Care, FinTech, SaaS & Omnichannel AI",
  },
  {
    label: "Onboarding & Contracts",
    value: "100% Digital Agreements + SHA-256 E-Sign",
  },
];

const HIRING_PROCESS = [
  {
    step: "01",
    title: "Role-Specific Application & PDF Resume",
    detail:
      "Submit your PDF resume and answer two role-specific architecture or execution prompts directly on this portal.",
  },
  {
    step: "02",
    title: "Founder & Domain Technical Review",
    detail:
      "Shortlisted candidates meet Vikash Saravanan and relevant leadership leads for a focused 30-minute practical review.",
  },
  {
    step: "03",
    title: "30-Day Paid / Milestone Trial Alignment",
    detail:
      "Clear deliverable expectations, reporting lines, and compensation or equity vesting terms are finalized upfront.",
  },
  {
    step: "04",
    title: "Digital Agreement & SHA-256 E-Sign",
    detail:
      "Approved hires receive a private token-gated Digital Agreement (Co-Founder, C-Suite, Employment, or Contractor) for instant online execution.",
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

export function JobsClient() {
  const [activeTier, setActiveTier] = useState<"all" | JobTierKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRole, setSelectedRole] = useState<OpenLeadershipRole | null>(null);

  // Application form state (clean, thin /contact style)
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [portfolio, setPortfolio] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedRoleTitle, setSubmittedRoleTitle] = useState("");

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

  function openApplyModal(role: OpenLeadershipRole) {
    setSelectedRole(role);
    setAnswers({});
    setResumeFile(null);
    setSubmitError("");
    setSubmittedRoleTitle("");
  }

  function closeApplyModal() {
    setSelectedRole(null);
    setSubmitError("");
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setSubmitError("");
    if (!file) {
      setResumeFile(null);
      return;
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setSubmitError("Please upload your resume in PDF format (.pdf only).");
      setResumeFile(null);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setSubmitError("PDF resume must be 2 MB or smaller.");
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  }

  async function handleSubmitApplication(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRole) return;
    setSubmitError("");

    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setSubmitError("Please fill in your full name, email address, and phone number.");
      return;
    }

    for (const q of selectedRole.questions) {
      if (!answers[q.key]?.trim()) {
        setSubmitError(`Please answer: ${q.label.replace(" *", "")}`);
        return;
      }
    }

    if (!resumeFile) {
      setSubmitError("Please attach your PDF resume (max 2 MB).");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("seat", selectedRole.title);
      formData.append("roleId", selectedRole.id);
      formData.append("recommendedAgreementType", selectedRole.recommendedAgreementType);
      formData.append("fullName", fullName.trim());
      formData.append("email", email.trim());
      formData.append("phone", phone.trim());
      formData.append("city", city.trim());
      formData.append("portfolio", portfolio.trim());
      formData.append("answers", JSON.stringify(answers));
      formData.append("resume", resumeFile);

      const res = await fetch("/api/jobs/apply", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setSubmitError(data.error || "Unable to submit application. Please try again.");
        setSubmitting(false);
        return;
      }

      setSubmittedRoleTitle(selectedRole.title);
      setFullName("");
      setEmail("");
      setPhone("");
      setCity("");
      setPortfolio("");
      setAnswers({});
      setResumeFile(null);
    } catch {
      setSubmitError("Network error while submitting your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#FFFFFF] text-[#121826]">
      {/* 1. EDITORIAL HERO SECTION */}
      <section className="relative border-b border-[#DFE7EF] bg-[#F8FAFC] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16 lg:pt-32 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Editorial Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#DFE7EF] text-xs font-semibold text-[#1565C0] shadow-2xs">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Coimbatore &amp; Hybrid Leadership Hiring — {OPEN_ROLES.length} Open Roles</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0B2545] leading-[1.12]">
                Build High-Trust Software, AI &amp; Health Care Systems With Us
              </h1>

              <p className="text-base sm:text-lg text-[#475569] leading-relaxed max-w-2xl">
                Logic Intelligence Technologies is expanding across four structured tiers — from
                Co-Founder and C-Suite executives to Directors, Functional Managers, and Core
                Engineering Specialists. Every hire onboards through a transparent, 100% digital
                agreement workflow.
              </p>

              {/* Quick Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="rounded-xl bg-white border border-[#DFE7EF] p-3.5">
                  <div className="text-2xl font-bold text-[#0B2545]">{tierCounts.c_suite}</div>
                  <div className="text-xs font-medium text-[#64748B] mt-0.5">C-Suite &amp; Co-Founder</div>
                </div>
                <div className="rounded-xl bg-white border border-[#DFE7EF] p-3.5">
                  <div className="text-2xl font-bold text-[#0B2545]">{tierCounts.directors}</div>
                  <div className="text-xs font-medium text-[#64748B] mt-0.5">Directors &amp; Heads</div>
                </div>
                <div className="rounded-xl bg-white border border-[#DFE7EF] p-3.5">
                  <div className="text-2xl font-bold text-[#0B2545]">{tierCounts.managers}</div>
                  <div className="text-xs font-medium text-[#64748B] mt-0.5">Managers &amp; Leads</div>
                </div>
                <div className="rounded-xl bg-white border border-[#DFE7EF] p-3.5">
                  <div className="text-2xl font-bold text-[#0B2545]">{tierCounts.staff}</div>
                  <div className="text-xs font-medium text-[#64748B] mt-0.5">Core Specialists</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#open-positions"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#1565C0] hover:bg-[#0D47A1] text-white text-sm font-semibold transition-colors shadow-sm"
                >
                  <span>Explore {OPEN_ROLES.length} Open Roles</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white hover:bg-[#F8FAFC] text-[#0B2545] border border-[#DFE7EF] text-sm font-semibold transition-colors"
                >
                  <span>Company Overview</span>
                </Link>
              </div>
            </div>

            {/* Right Column: Founder & CEO (Filled / Occupied) Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white border border-[#DFE7EF] shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#DFE7EF] bg-[#F8FAFC] flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0B2545]">
                    Executive Leadership — Seat Occupied
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Filled
                  </span>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row gap-5 items-start">
                    <div className="relative w-24 h-28 sm:w-28 sm:h-32 rounded-xl overflow-hidden border border-[#DFE7EF] bg-[#F8FAFC] shrink-0">
                      <Image
                        src="/images/founder/founder-hero-portrait.jpg"
                        alt="Vikash Saravanan — Founder and Chief Executive Officer"
                        fill
                        className="object-cover object-bottom"
                        sizes="112px"
                        priority
                      />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <h2 className="text-lg font-bold text-[#0B2545]">Vikash Saravanan</h2>
                      <p className="text-xs font-semibold text-[#1565C0]">
                        Founder &amp; Chief Executive Officer (CEO)
                      </p>
                      <p className="text-xs text-[#475569] leading-relaxed">
                        Leads product vision, architecture governance, enterprise partnerships, and
                        all 24 leadership and specialist hires at Logic Intelligence Technologies.
                      </p>
                      <div className="pt-1 flex items-center gap-2 text-[11px] font-medium text-[#64748B]">
                        <MapPin className="w-3.5 h-3.5 text-[#1565C0]" />
                        <span>Coimbatore, Tamil Nadu</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#DFE7EF] space-y-2.5">
                    {FOUNDER_PILLARS.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="text-[#64748B] font-medium">{item.label}</span>
                        <span className="text-[#0B2545] font-semibold text-right">
                          {item.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. INTERACTIVE ORG & AGREEMENT TELEMETRY BAR */}
      <section className="border-b border-[#DFE7EF] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#DFE7EF]">
              <div className="p-2 rounded-lg bg-white border border-[#DFE7EF] text-[#1565C0]">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">4-Tier Org Architecture</h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Clear reporting lines from Co-Founder &amp; C-Suite down to Directors, Managers,
                  and Staff Specialists.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#DFE7EF]">
              <div className="p-2 rounded-lg bg-white border border-[#DFE7EF] text-[#1565C0]">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">Role-Specific Intake</h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Every role includes 2 domain-specific technical or operational prompts plus
                  mandatory PDF resume verification.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-[#F8FAFC] border border-[#DFE7EF]">
              <div className="p-2 rounded-lg bg-white border border-[#DFE7EF] text-[#1565C0]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0B2545]">Instant Digital Agreements</h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Selected candidates receive a private token-gated web agreement with SHA-256
                  tamper-evident e-sign sealing.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. OPEN POSITIONS DIRECTORY (24 ROLES ACROSS 4 TIERS) */}
      <section id="open-positions" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#1565C0]">
                Active Openings
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545] mt-1">
                24 Open Leadership, Management &amp; Specialist Roles
              </h2>
              <p className="text-sm text-[#475569] mt-1.5 max-w-2xl">
                Filter by organizational tier or search by role keyword. Click{" "}
                <span className="font-semibold text-[#0B2545]">Apply for Role</span> to open that
                position&apos;s dedicated application form.
              </p>
            </div>

            {/* Thin Search Input */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roles, skills, or location..."
                className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#DFE7EF] bg-[#F8FAFC] text-sm text-[#121826] placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:border-[#1565C0] transition-colors"
              />
            </div>
          </div>

          {/* Tier Tabs */}
          <div className="flex flex-wrap gap-2 pb-6 border-b border-[#DFE7EF]">
            {JOB_TIER_TABS.map((tab) => {
              const isActive = activeTier === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTier(tab.key)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#0B2545] text-white border-[#0B2545] shadow-2xs"
                      : "bg-[#F8FAFC] text-[#334155] border-[#DFE7EF] hover:bg-white hover:border-[#1565C0]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Roles Grid */}
          {filteredRoles.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-dashed border-[#DFE7EF] bg-[#F8FAFC] mt-8">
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
              {filteredRoles.map((role) => {
                const badgeStyle = TIER_COLORS[role.tier];
                return (
                  <article
                    key={role.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#DFE7EF] bg-white p-5 hover:border-[#1565C0] hover:shadow-md transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeStyle.badge}`}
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

                      <div className="mt-4 pt-3 border-t border-[#F1F5F9] space-y-1.5">
                        {role.deliverables.map((item) => (
                          <div key={item} className="flex items-start gap-2 text-xs text-[#334155]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#1565C0] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-[#DFE7EF] space-y-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#64748B]">Reports to</span>
                        <span className="font-semibold text-[#0B2545]">{role.reportsTo}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#64748B]">Compensation</span>
                        <span className="font-semibold text-[#0B2545]">{role.compensation}</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => openApplyModal(role)}
                        className="w-full h-10 rounded-lg bg-[#1565C0] hover:bg-[#0D47A1] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <Briefcase className="w-3.5 h-3.5" />
                        <span>Apply for Role</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. HIRING & DIGITAL AGREEMENT WORKFLOW */}
      <section className="py-16 bg-[#F8FAFC] border-t border-[#DFE7EF]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#1565C0]">
              Transparent Onboarding
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2545] mt-1">
              From Application to Digital E-Sign
            </h2>
            <p className="text-sm text-[#475569] mt-1.5">
              Every selected candidate moves directly from founder review to an official,
              SHA-256 sealed Digital Agreement.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {HIRING_PROCESS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl bg-white border border-[#DFE7EF] p-5 space-y-2.5"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#EFF6FF] text-[#1565C0] text-xs font-bold border border-[#BFDBFE]">
                  {item.step}
                </span>
                <h3 className="text-sm font-bold text-[#0B2545]">{item.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. ROLE-SPECIFIC APPLICATION MODAL (THIN /contact STYLE) */}
      {selectedRole && (
        <div
          className="fixed inset-0 z-50 bg-[#0B2545]/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
        >
          <div className="relative w-full max-w-2xl rounded-2xl bg-white border border-[#DFE7EF] shadow-xl my-8 overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#F8FAFC] border-b border-[#DFE7EF] flex items-start justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1565C0]">
                  <Building2 className="w-3.5 h-3.5" />
                  {selectedRole.tierLabel}
                </span>
                <h3 id="apply-modal-title" className="text-lg font-bold text-[#0B2545] mt-0.5">
                  {selectedRole.title}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {selectedRole.location} &bull; Reports to {selectedRole.reportsTo}
                </p>
              </div>
              <button
                type="button"
                onClick={closeApplyModal}
                aria-label="Close application modal"
                className="p-1.5 rounded-lg border border-[#DFE7EF] bg-white text-[#475569] hover:text-[#0B2545] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submittedRoleTitle ? (
              <div className="p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-xl font-bold text-[#0B2545]">Application Submitted</h4>
                <p className="text-sm text-[#475569] max-w-md mx-auto leading-relaxed">
                  Thank you for applying for{" "}
                  <span className="font-semibold text-[#0B2545]">{submittedRoleTitle}</span>. We
                  have sent a confirmation email and forwarded your PDF resume to our leadership
                  review desk.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={closeApplyModal}
                    className="px-5 py-2.5 rounded-lg bg-[#0B2545] text-white text-xs font-semibold hover:bg-[#1565C0] transition-colors cursor-pointer"
                  >
                    Back to Open Roles
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitApplication} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
                {submitError && (
                  <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
                    {submitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-10 px-3 rounded-lg border border-[#DFE7EF] bg-[#F8FAFC] text-sm text-[#121826] focus:outline-none focus:bg-white focus:border-[#1565C0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-10 px-3 rounded-lg border border-[#DFE7EF] bg-[#F8FAFC] text-sm text-[#121826] focus:outline-none focus:bg-white focus:border-[#1565C0]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                      Phone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full h-10 px-3 rounded-lg border border-[#DFE7EF] bg-[#F8FAFC] text-sm text-[#121826] focus:outline-none focus:bg-white focus:border-[#1565C0]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                      Current City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Coimbatore, Bengaluru"
                      className="w-full h-10 px-3 rounded-lg border border-[#DFE7EF] bg-[#F8FAFC] text-sm text-[#121826] focus:outline-none focus:bg-white focus:border-[#1565C0]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                    LinkedIn / GitHub / Portfolio URL
                  </label>
                  <input
                    type="url"
                    value={portfolio}
                    onChange={(e) => setPortfolio(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="w-full h-10 px-3 rounded-lg border border-[#DFE7EF] bg-[#F8FAFC] text-sm text-[#121826] focus:outline-none focus:bg-white focus:border-[#1565C0]"
                  />
                </div>

                {/* Role-Specific Prompts */}
                {selectedRole.questions.map((q) => (
                  <div key={q.key}>
                    <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                      {q.label}
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={answers[q.key] || ""}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.key]: e.target.value }))
                      }
                      placeholder={q.placeholder}
                      className="w-full p-3 rounded-lg border border-[#DFE7EF] bg-[#F8FAFC] text-sm text-[#121826] focus:outline-none focus:bg-white focus:border-[#1565C0] resize-y"
                    />
                  </div>
                ))}

                {/* PDF Resume Upload */}
                <div>
                  <label className="block text-xs font-semibold text-[#0B2545] mb-1.5">
                    Resume (PDF only, max 2 MB) *
                  </label>
                  <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#1565C0] cursor-pointer transition-colors">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {resumeFile ? (
                        <FileText className="w-4 h-4 text-[#1565C0] shrink-0" />
                      ) : (
                        <Upload className="w-4 h-4 text-[#64748B] shrink-0" />
                      )}
                      <span className="text-xs text-[#334155] truncate">
                        {resumeFile
                          ? `${resumeFile.name} (${Math.round(resumeFile.size / 1024)} KB)`
                          : "Choose PDF resume file..."}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-[#1565C0] shrink-0">
                      Browse
                    </span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="pt-2 flex items-center justify-between gap-4 border-t border-[#DFE7EF]">
                  <span className="text-[11px] text-[#64748B]">
                    Agreement Track:{" "}
                    <span className="font-semibold text-[#0B2545]">
                      {selectedRole.recommendedAgreementType}
                    </span>
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-10 px-6 rounded-lg bg-[#1565C0] hover:bg-[#0D47A1] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    {submitting ? "Submitting..." : "Submit Application"}
                    {!submitting && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

export default JobsClient;

'use client';

import { formatIST } from "@/lib/format/datetime";
import { errorText } from "@/lib/ui/error-text";
import { adminButton } from "@/components/portal/ui";
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  ListChecks,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  ExternalLink,
  ShieldCheck,
  Send,
  FileText,
  ArrowRight,
  ArrowLeft,
  Building2,
  CreditCard,
  Lock,
  Sparkles,
  CheckSquare,
  Copy,
  Check,
  Mail,
  MessageCircle,
  Loader2,
  Plus,
} from 'lucide-react';
import {
  ClientEngagement,
  EngagementStage,
  CANONICAL_13_STAGES,
  ORDERED_STAGE_KEYS,
  ENGAGEMENT_STEP_COUNT,
  StageKey,
  StageStatus,
} from '@/lib/engagements/types';
import { generatePortalEmailCopyText, generatePortalWhatsAppText } from '@/lib/engagements/share';
import { IssueEngagementModal } from '@/app/admin/engagements/components/IssueEngagementModal';
import { SuperAdminInspectButton } from '@/components/shared/SuperAdminInspectButton';

export type EngagementWithStages = ClientEngagement & {
  stages: EngagementStage[];
  completedCount: number;
  progressPercent: number;
};

interface EngagementHubClientProps {
  initialEngagements: EngagementWithStages[];
  initialStatusFilter?: string;
  initialQuery?: string;
  isSuperAdmin?: boolean;
}

const STAGE_STATUS_STYLES: Record<
  string,
  { label: string; badge: string; icon: React.ComponentType<{ className?: string }> }
> = {
  completed: {
    label: 'Completed',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  accepted: {
    label: 'Accepted',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  signed: {
    label: 'Signed & Executed',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: ShieldCheck,
  },
  paid: {
    label: 'Bank Cleared & Paid',
    badge: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    icon: CheckCircle2,
  },
  verified: {
    label: 'Verified',
    badge: 'border-teal-200 bg-teal-50 text-teal-800',
    icon: ShieldCheck,
  },
  approved: {
    label: 'Approved',
    badge: 'border-teal-200 bg-teal-50 text-teal-800',
    icon: ShieldCheck,
  },
  in_progress: {
    label: 'In Progress',
    badge: 'border-blue-200 bg-blue-50 text-blue-800',
    icon: Clock,
  },
  available: {
    label: 'Available Now',
    badge: 'border-[#B9DCFF] bg-[#E7F3FF] text-[#1565C0]',
    icon: Sparkles,
  },
  submitted: {
    label: 'Submitted for Review',
    badge: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
  },
  under_review: {
    label: 'Under Review',
    badge: 'border-amber-200 bg-amber-50 text-amber-800',
    icon: Clock,
  },
  payment_requested: {
    label: 'Payment Pending',
    badge: 'border-purple-200 bg-purple-50 text-purple-800',
    icon: CreditCard,
  },
  verification_pending: {
    label: 'Bank Audit Pending',
    badge: 'border-indigo-200 bg-indigo-50 text-indigo-800',
    icon: Clock,
  },
  locked: {
    label: 'Locked (Gated)',
    badge: 'border-slate-200 bg-slate-100 text-slate-600',
    icon: Lock,
  },
};

const MASTER_PDF_REGISTRY = [
  { id: 'LIT-01', title: 'Statement of Work', file: 'LIT-01-SOW-Service-Agreement.pdf' },
  { id: 'LIT-02', title: 'Proposal and quotation', file: 'LIT-02-Proposal-Commercial-Quotation.pdf' },
  { id: 'LIT-03', title: 'Onboarding guide', file: 'LIT-03-Client-Onboarding-Guide.pdf' },
  { id: 'LIT-04', title: 'Technical specification', file: 'LIT-04-Technical-Specification.pdf' },
  { id: 'LIT-05', title: 'Delivery and acceptance report', file: 'LIT-05-Delivery-Acceptance-Report.pdf' },
  { id: 'LIT-06', title: 'Change request', file: 'LIT-06-Change-Request.pdf' },
  { id: 'LIT-07', title: 'Maintenance and support agreement', file: 'LIT-07-Maintenance-Support-Agreement.pdf' },
];

export default function EngagementHubClient({
  initialEngagements,
  initialStatusFilter = '',
  initialQuery = '',
  isSuperAdmin,
}: EngagementHubClientProps) {
  const [engagements, setEngagements] = useState<EngagementWithStages[]>(initialEngagements);
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  // Per-row interactive states
  const [copiedLinkRef, setCopiedLinkRef] = useState<string | null>(null);
  const [copiedEmailRef, setCopiedEmailRef] = useState<string | null>(null);
  const [copiedWhatsAppRef, setCopiedWhatsAppRef] = useState<string | null>(null);
  const [sendingEmailRef, setSendingEmailRef] = useState<string | null>(null);
  const [sentRefs, setSentRefs] = useState<Set<string>>(new Set());
  const [emailNotice, setEmailNotice] = useState<{ ref: string; message: string; success: boolean } | null>(null);

  // When a new engagement is created via modal
  const handleEngagementCreated = (newEng: ClientEngagement) => {
    // Generate default stages representation
    const defaultStages: EngagementStage[] = ORDERED_STAGE_KEYS.map((key, idx) => ({
      id: `stage-${idx + 1}`,
      engagement_id: newEng.id,
      stage_key: key,
      ordinal: idx + 1,
      title: CANONICAL_13_STAGES[key].title,
      summary: CANONICAL_13_STAGES[key].description,
      status: idx === 0 ? ('available' as StageStatus) : ('locked' as StageStatus),
      assigned_owner: 'Logic Intelligence Technologies Staff',
      notes: null,
      prerequisite_stage_key: CANONICAL_13_STAGES[key].prerequisiteKey,
      prerequisite_description: CANONICAL_13_STAGES[key].prerequisiteDesc,
      document_master_ref: CANONICAL_13_STAGES[key].documentMasterRef,
      snapshot: {},
      unlocked_at: idx === 0 ? new Date().toISOString() : null,
      completed_at: null,
      approved_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

    const newDecorated: EngagementWithStages = {
      ...newEng,
      stages: defaultStages,
      completedCount: 0,
      progressPercent: 0,
    };

    setEngagements((prev) => [newDecorated, ...prev.filter((e) => e.id !== newEng.id)]);
  };

  const handleCopyLink = (eng: EngagementWithStages) => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://www.logicintelligencetechnologies.in';
    const portalUrl = `${origin}/engagement/${eng.engagement_ref}`;
    navigator.clipboard.writeText(portalUrl);
    setCopiedLinkRef(eng.engagement_ref);
    setTimeout(() => setCopiedLinkRef(null), 2500);
  };

  const handleCopyEmail = (eng: EngagementWithStages) => {
    const text = generatePortalEmailCopyText(eng);
    navigator.clipboard.writeText(text);
    setCopiedEmailRef(eng.engagement_ref);
    setTimeout(() => setCopiedEmailRef(null), 2500);
  };

  const handleCopyWhatsApp = (eng: EngagementWithStages) => {
    const text = generatePortalWhatsAppText(eng);
    navigator.clipboard.writeText(text);
    setCopiedWhatsAppRef(eng.engagement_ref);
    setTimeout(() => setCopiedWhatsAppRef(null), 2500);
  };

  const handleSendEmail = async (eng: EngagementWithStages) => {
    setSendingEmailRef(eng.engagement_ref);
    setEmailNotice(null);

    try {
      const res = await fetch(`/api/engagements/${eng.engagement_ref}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });

      const data = await res.json();
      if (data.ok) {
        setSentRefs((prev) => new Set(prev).add(eng.engagement_ref));
        setEmailNotice({
          ref: eng.engagement_ref,
          message: `Official client portal access email successfully dispatched to ${eng.contact_email}`,
          success: true,
        });
      } else {
        setEmailNotice({
          ref: eng.engagement_ref,
          message: `Email dispatch failed: ${data.message || 'Server error'}`,
          success: false,
        });
      }
    } catch (err: unknown) {
      const msg = errorText(err, 'Error sending email');
      setEmailNotice({
        ref: eng.engagement_ref,
        message: msg,
        success: false,
      });
    } finally {
      setSendingEmailRef(null);
    }
  };

  // Filter logic
  const filtered = useMemo(() => {
    return engagements.filter((eng) => {
      if (statusFilter && statusFilter !== 'all') {
        if (statusFilter === 'active' && eng.status !== 'active') return false;
        if (statusFilter === 'completed' && eng.completedCount < ENGAGEMENT_STEP_COUNT) return false;
        if (
          statusFilter === 'in_progress' &&
          (eng.completedCount === 0 || eng.completedCount === ENGAGEMENT_STEP_COUNT)
        )
          return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchRef = eng.engagement_ref?.toLowerCase().includes(q);
        const matchCompany = eng.company_name?.toLowerCase().includes(q);
        const matchContact = eng.contact_name?.toLowerCase().includes(q);
        const matchEmail = eng.contact_email?.toLowerCase().includes(q);
        const matchTitle = eng.project_title?.toLowerCase().includes(q);
        if (!matchRef && !matchCompany && !matchContact && !matchEmail && !matchTitle) return false;
      }
      return true;
    });
  }, [engagements, statusFilter, searchQuery]);

  // KPI calculations
  const totalEngagements = engagements.length;
  const inFlightCount = engagements.filter((e) => e.status === 'active').length;
  const totalCompletedStages = engagements.reduce((acc, curr) => acc + curr.completedCount, 0);

  const STATUS_TABS = [
    { id: '', label: 'All Portfolios', count: totalEngagements },
    { id: 'active', label: 'Active Journey', count: inFlightCount },
    {
      id: 'in_progress',
      label: 'In-Flight Sprints',
      count: engagements.filter((e) => e.completedCount > 0 && e.completedCount < ENGAGEMENT_STEP_COUNT).length,
    },
    {
      id: 'completed',
      label: 'Delivered',
      count: engagements.filter((e) => e.completedCount === ENGAGEMENT_STEP_COUNT).length,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--lit-border-light,#DFE7EF)]">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--lit-text-muted,#52677C)]">
            <Link
              href="/admin/command-center"
              className="inline-flex items-center gap-1 hover:text-[var(--lit-navy,#0B2545)] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Command Center</span>
            </Link>
            <span className="text-slate-300">/</span>
            <Link
              href="/"
              className="hover:text-[var(--lit-navy,#0B2545)] transition-colors"
            >
              LIT Home
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-[#B9DCFF] bg-[#E7F3FF] text-[var(--lit-blue,#1565C0)] text-[10px] font-bold uppercase tracking-wider font-mono">
              <ListChecks className="w-3 h-3" />
              9-Step Client Journey
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-200 bg-slate-50 text-[var(--lit-text-muted,#52677C)] text-[10px] font-mono font-medium">
              <ShieldCheck className="w-3 h-3 text-teal-600" />
              MSME: UDYAM-TN-03-0345274
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-800 text-[10px] font-mono font-medium">
              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              Online payments via Cashfree
            </span>
          </div>
          <h1 className="mt-2 font-poppins text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--lit-navy,#0B2545)]">
            Enterprise Client Lifecycle & Engagement Portal
          </h1>
          <p className="mt-1 text-xs text-[var(--lit-text-muted,#52677C)] max-w-3xl leading-relaxed">
            Follow every project from requirements to handover: quotation, agreement, online payments, development and delivery.
          </p>
        </div>

        {/* Primary Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <SuperAdminInspectButton
            href="/admin/engagements"
            title="Inspect Client Engagements Administration"
            initialIsSuperAdmin={isSuperAdmin}
          />
          <IssueEngagementModal
            buttonLabel="Create Client Portal"
            buttonClassName="inline-flex items-center gap-2 rounded-xl bg-[var(--lit-navy,#0B2545)] hover:bg-[#123663] px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-all shadow-sm cursor-pointer"
            onCreated={handleEngagementCreated}
          />
          <Link
            href="/admin/engagements/new"
            className={adminButton("secondary", "sm")}
            title="Open full-page engagement creation form"
          >
            <Plus className="w-3.5 h-3.5 text-[#1565C0]" />
            <span>Full Form</span>
          </Link>
          <Link
            href="/checklist"
            className={adminButton("secondary", "sm")}
          >
            <CheckSquare className="w-3.5 h-3.5 text-[#1565C0]" />
            <span>Checklist Intake</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          {
            label: 'Active Portfolios',
            value: totalEngagements,
            color: 'text-[var(--lit-navy,#0B2545)]',
          },
          {
            label: 'Client Steps',
            value: '9 Steps',
            color: 'text-[var(--lit-blue,#1565C0)]',
          },
          {
            label: 'Verified Milestones',
            value: totalCompletedStages,
            color: 'text-emerald-700',
          },
          {
            label: 'Payments',
            value: 'Cashfree',
            color: 'text-purple-700',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 shadow-2xs"
          >
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)] block mb-1">
              {kpi.label}
            </span>
            <span className={`text-2xl sm:text-3xl font-extrabold font-mono ${kpi.color}`}>
              {kpi.value}
            </span>
          </div>
        ))}
      </div>

      {/* Global Email Notification Banner */}
      {emailNotice && (
        <div
          className={`p-4 rounded-2xl text-xs flex items-center justify-between gap-3 shadow-xs transition-all ${
            emailNotice.success
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-rose-50 text-rose-900 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {emailNotice.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <div>
              <span className="font-bold block">
                {emailNotice.ref}: Access Email Telemetry
              </span>
              <p className="text-[11px] opacity-90">{emailNotice.message}</p>
            </div>
          </div>
          <button
            onClick={() => setEmailNotice(null)}
            className="text-xs font-bold px-3 py-1 rounded-lg border border-current hover:bg-black/5 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--lit-cloud,#F7F9FC)] border border-[var(--lit-border-light,#DFE7EF)] w-fit">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-[var(--lit-navy,#0B2545)] shadow-xs'
                    : 'text-[var(--lit-text-muted,#52677C)] hover:text-[var(--lit-navy,#0B2545)]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="ml-1.5 font-mono text-[10px] opacity-70">({tab.count})</span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--lit-text-muted,#52677C)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search reference, company, or email…"
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[var(--lit-border-light,#DFE7EF)] bg-white focus:outline-none focus:border-[var(--lit-blue,#1565C0)]"
          />
        </div>
      </div>

      {/* Authorized Client Engagement Portfolios Registry Table */}
      <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white overflow-hidden shadow-2xs">
        <div className="p-4 border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#1565C0]" />
            <span className="text-xs font-bold text-[var(--lit-navy,#0B2545)]">
              Authorized Client Engagement Portfolios
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-[var(--lit-text-muted,#52677C)]">
            <span>
              Showing {filtered.length} of {totalEngagements} Portfolios
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--lit-text-muted,#52677C)]">
                <th className="py-3 px-4">Organization / Contact</th>
                <th className="py-3 px-4">Engagement Reference</th>
                <th className="py-3 px-4">Current Active Stage</th>
                <th className="py-3 px-4">Milestone Progress</th>
                <th className="py-3 px-4 text-right">Client Sharing &amp; Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--lit-border-light,#DFE7EF)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-[var(--lit-text-muted,#52677C)]">
                    <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    No client engagements found matching your query.
                  </td>
                </tr>
              ) : (
                filtered.map((eng) => {
                  const currentStageKey = (eng.current_stage || 'checklist') as StageKey;
                  const stageDef =
                    CANONICAL_13_STAGES[currentStageKey] || CANONICAL_13_STAGES.checklist;
                  const currentStageRecord = eng.stages.find((s) => s.stage_key === currentStageKey);
                  const statusKey = currentStageRecord?.status || 'available';
                  const cfg = STAGE_STATUS_STYLES[statusKey] || STAGE_STATUS_STYLES.available;
                  const StatusIcon = cfg.icon;

                  const isCopiedLink = copiedLinkRef === eng.engagement_ref;
                  const isCopiedEmail = copiedEmailRef === eng.engagement_ref;
                  const isCopiedWhatsApp = copiedWhatsAppRef === eng.engagement_ref;
                  const isSendingEmail = sendingEmailRef === eng.engagement_ref;

                  return (
                    <tr
                      key={eng.id}
                      className="hover:bg-[var(--lit-cloud,#F7F9FC)]/40 transition-colors"
                    >
                      {/* Company & Contact */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[var(--lit-navy,#0B2545)] block text-sm">
                          {eng.company_name}
                        </span>
                        <span className="text-[11px] text-[var(--lit-text-muted,#52677C)] block">
                          {eng.project_title}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] font-mono text-[var(--lit-blue,#1565C0)]">
                          <span>{eng.contact_name}</span>
                          <span>·</span>
                          <span>{eng.contact_email}</span>
                          {eng.contact_phone && (
                            <>
                              <span>·</span>
                              <span className="text-slate-500">{eng.contact_phone}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Engagement Ref & Meta */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-[#E7F3FF] text-[#1565C0] border border-[#B9DCFF]">
                          {eng.engagement_ref}
                        </span>
                        {Boolean(eng.metadata?.industry) && (
                          <span className="block text-[10px] text-[var(--lit-text-muted,#52677C)] mt-1">
                            {String(eng.metadata?.industry)}
                          </span>
                        )}
                        <span className="block text-[10px] font-mono text-slate-400 mt-0.5">
                          Created: {formatIST(eng.created_at, "date")}
                        </span>
                      </td>

                      {/* Active Stage */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-[#0B2545] text-white flex items-center justify-center font-mono font-bold text-[10px]">
                            {String(stageDef.ordinal).padStart(2, '0')}
                          </span>
                          <div>
                            <span className="font-bold text-[var(--lit-navy,#0B2545)] block">
                              {stageDef.shortTitle}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold font-mono uppercase tracking-wider border mt-0.5 ${cfg.badge}`}
                            >
                              <StatusIcon className="w-2.5 h-2.5" />
                              <span>{cfg.label}</span>
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Progress */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1 w-36">
                          <div className="flex items-center justify-between text-[10px] font-mono">
                            <span className="font-bold text-[var(--lit-navy,#0B2545)]">
                              {eng.completedCount} / 9 steps
                            </span>
                            <span className="text-[var(--lit-text-muted,#52677C)]">
                              {eng.progressPercent}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-linear-to-r from-[#1565C0] to-[#1FA9A2] h-full rounded-full transition-all duration-300"
                              style={{ width: `${Math.max(eng.progressPercent, 6)}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      {/* Actions: Sharing & Navigation */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex flex-col sm:items-end gap-2">
                          {/* Top Row: Primary Actions (Inspect, Dispatch, Portal) */}
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {/* Super Admin Inspect Button */}
                            <SuperAdminInspectButton
                              href={`/admin/engagements/${eng.id}`}
                              title={`Inspect engagement lifecycle for ${eng.company_name}`}
                              initialIsSuperAdmin={isSuperAdmin}
                            />

                            {/* Dispatch Button - EXACT Proposal Creation styling */}
                            <button
                              type="button"
                              onClick={() => handleSendEmail(eng)}
                              disabled={isSendingEmail || sentRefs.has(eng.engagement_ref)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all shadow-2xs ${
                                sentRefs.has(eng.engagement_ref)
                                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                                  : 'border border-[var(--lit-border-light,#DFE7EF)] bg-white text-[var(--lit-navy,#0B2545)] hover:border-[var(--lit-teal,#1FA9A2)] disabled:opacity-50 cursor-pointer'
                              }`}
                              title={`Dispatch client portal invitation to ${eng.contact_email}`}
                              aria-label={`Dispatch client portal email to ${eng.contact_email}`}
                            >
                              {isSendingEmail ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : sentRefs.has(eng.engagement_ref) ? (
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Send className="w-3 h-3 text-[var(--lit-blue,#1565C0)]" />
                              )}
                              <span>
                                {isSendingEmail ? 'Sending…' : sentRefs.has(eng.engagement_ref) ? 'Dispatched' : 'Dispatch'}
                              </span>
                            </button>

                            {/* Portal Public View Link */}
                            <Link
                              href={`/engagement/${eng.engagement_ref}`}
                              target="_blank"
                              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--lit-teal,#1FA9A2)] hover:text-[var(--lit-navy,#0B2545)] transition-colors ml-1"
                              title="Open Public Client View"
                            >
                              <span>Portal</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>

                          {/* Middle Row: Copy Utilities */}
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {/* Copy Link */}
                            <button
                              type="button"
                              onClick={() => handleCopyLink(eng)}
                              className="inline-flex items-center gap-1 px-2 py-1 border border-[#DFE7EF] text-[10px] font-semibold text-[#0B2545] hover:border-[#1565C0] hover:text-[#1565C0] rounded-md transition-colors bg-white shadow-2xs cursor-pointer"
                              title="Copy client portal URL to clipboard"
                              aria-label={`Copy client portal link for ${eng.company_name}`}
                            >
                              {isCopiedLink ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3 text-slate-500" />
                              )}
                              <span>{isCopiedLink ? 'Copied' : 'Link'}</span>
                            </button>

                            {/* Copy Email */}
                            <button
                              type="button"
                              onClick={() => handleCopyEmail(eng)}
                              className="inline-flex items-center gap-1 px-2 py-1 border border-[#DFE7EF] text-[10px] font-semibold text-[#0B2545] hover:border-[#1565C0] hover:text-[#1565C0] rounded-md transition-colors bg-white shadow-2xs cursor-pointer"
                              title="Copy complete formatted client invitation email"
                              aria-label={`Copy invitation email draft for ${eng.company_name}`}
                            >
                              {isCopiedEmail ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Mail className="w-3 h-3 text-slate-500" />
                              )}
                              <span>{isCopiedEmail ? 'Copied' : 'Email'}</span>
                            </button>

                            {/* Copy WhatsApp */}
                            <button
                              type="button"
                              onClick={() => handleCopyWhatsApp(eng)}
                              className="inline-flex items-center gap-1 px-2 py-1 border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/70 text-[10px] font-semibold text-emerald-800 rounded-md transition-colors shadow-2xs cursor-pointer"
                              title="Copy WhatsApp invitation text"
                              aria-label={`Copy WhatsApp invitation text for ${eng.company_name}`}
                            >
                              {isCopiedWhatsApp ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <MessageCircle className="w-3 h-3 text-emerald-600" />
                              )}
                              <span>{isCopiedWhatsApp ? 'Copied' : 'WhatsApp'}</span>
                            </button>
                          </div>

                          {/* Bottom Row: Stage Navigation */}
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <Link
                              href={`/engagement/${eng.engagement_ref}/${stageDef.key}`}
                              className={adminButton("secondary", "sm")}
                              aria-label={`Go to current stage for ${eng.company_name}`}
                            >
                              Current Stage
                            </Link>
                            <Link
                              href={`/engagement/${eng.engagement_ref}`}
                              className={adminButton("primary", "sm")}
                              aria-label={`Open the project portal for ${eng.company_name}`}
                            >
                              <span>Visit All</span>
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Master PDF Documents Registry */}
      <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold font-poppins text-[#0B2545] tracking-tight flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#1565C0]" />
              Document templates (PDF)
            </h2>
            <p className="text-xs text-[#52677C]">
              Blank templates in the company design. The documents of a project are made in the project itself.
            </p>
          </div>
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MASTER_PDF_REGISTRY.map((doc) => (
            <li key={doc.id}>
              <a href={`/assets/docs/masters/${doc.file}`} target="_blank" rel="noopener noreferrer" className="block h-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm hover:border-[#1565C0]">
                <span className="block text-xs text-slate-500">{doc.id}</span>
                <span className="font-semibold text-[#0B2545]">{doc.title}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {/* Company registration and payments */}
      <div className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-6 shadow-2xs space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-[#0B2545]">
            Company Registration &amp; Payments
          </h3>
        </div>
        <p className="text-xs text-[#52677C] leading-relaxed">
          All client payments are made online through Cashfree Payments (UPI, cards, net banking and wallets). As soon as Cashfree confirms a payment, the invoice and receipt are emailed and the next step unlocks.
        </p>
        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-slate-600 pt-2 border-t border-slate-100">
          <span>
            Enterprise: <strong>Logic&nbsp;Intelligence&nbsp;Technologies</strong>
          </span>
          <span>·</span>
          <span>
            MSME: <strong>UDYAM-TN-03-0345274</strong>
          </span>
          <span>·</span>
          <span>
            Payments: <strong>Cashfree</strong>
          </span>
        </div>
      </div>
    </div>
  );
}

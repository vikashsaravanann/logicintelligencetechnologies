"use client";

import { errorText } from "@/lib/ui/error-text";
import { GST_REGISTERED, GST_PRICE_NOTE } from "@/config/tax";

import { adminButton, tabButtonClass } from "@/components/portal/ui";
import React, { useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Loader2,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Send,
  Save,
} from "lucide-react";
import { ClientEngagement } from "@/lib/engagements/types";
import { calculateEngagementFinancials } from "@/lib/engagements/financials";

interface ProposalBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  engagement: ClientEngagement;
  onUpdated: (updatedEngagement: ClientEngagement) => void;
}

/** Starting structure only. The admin writes the content for each client; empty lines are not sent. */
const DEFAULT_DELIVERABLES = Array.from({ length: 6 }, (_, i) => ({
  id: `D-0${i + 1}`,
  title: "",
  description: "",
  format: "",
  acceptance: "",
}));

const DEFAULT_PHASES = Array.from({ length: 5 }, (_, i) => ({ phase: `Phase ${i + 1}`, title: "", desc: "", gate: "" }));

function getInitialProposalValues(engagement: ClientEngagement) {
  const meta = (engagement.metadata || {}) as Record<string, any>;
  const savedProposal = meta.proposal_data || {};

  const cleanRef = (engagement.engagement_ref || "ENG").replace(/[^A-Z0-9]/gi, "");
  const proposalRef = savedProposal.proposalRef || `LIT-PROP-${cleanRef}-01`;
  const validUntil =
    savedProposal.validUntil ||
    new Date(Date.now() + 30 * 86400000).toLocaleDateString("en-US", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const initialSubtotal =
    savedProposal.subtotal ||
    meta.contract_subtotal ||
    meta.subtotal ||
    "0";
  const subtotalInput = String(initialSubtotal).replace(/[^0-9.]/g, "") || "0";

  const executiveSummary = savedProposal.executiveSummary || "";

  const engagementVision = savedProposal.engagementVision || "";

  const challenge1 =
    savedProposal.challenges?.[0] ||
    "";
  const challenge2 =
    savedProposal.challenges?.[1] ||
    "";
  const challenge3 =
    savedProposal.challenges?.[2] ||
    "";
  const challenge4 =
    savedProposal.challenges?.[3] ||
    "";

  const deliverables = savedProposal.deliverables?.length ? savedProposal.deliverables : DEFAULT_DELIVERABLES;
  const phases = savedProposal.phases?.length ? savedProposal.phases : DEFAULT_PHASES;

  return {
    proposalRef,
    validUntil,
    subtotalInput,
    executiveSummary,
    engagementVision,
    challenge1,
    challenge2,
    challenge3,
    challenge4,
    deliverables,
    phases,
  };
}

const emptySubscribe = () => () => {};

export function ProposalBuilderModal(props: ProposalBuilderModalProps) {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  if (!props.isOpen || !mounted) return null;

  return createPortal(
    <ProposalBuilderModalDialog key={props.engagement.id} {...props} />,
    document.body
  );
}

function ProposalBuilderModalDialog({
  onClose,
  engagement,
  onUpdated,
}: ProposalBuilderModalProps) {
  const [activeTab, setActiveTab] = useState<"summary" | "challenges" | "deliverables" | "roadmap" | "commercial">("summary");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const initial = getInitialProposalValues(engagement);

  // Form Fields
  const [subtotalInput, setSubtotalInput] = useState<string>(initial.subtotalInput);
  const [proposalRef, setProposalRef] = useState<string>(initial.proposalRef);
  const [validUntil, setValidUntil] = useState<string>(initial.validUntil);
  const [executiveSummary, setExecutiveSummary] = useState<string>(initial.executiveSummary);
  const [engagementVision, setEngagementVision] = useState<string>(initial.engagementVision);

  // Challenges (4 items)
  const [challenge1, setChallenge1] = useState<string>(initial.challenge1);
  const [challenge2, setChallenge2] = useState<string>(initial.challenge2);
  const [challenge3, setChallenge3] = useState<string>(initial.challenge3);
  const [challenge4, setChallenge4] = useState<string>(initial.challenge4);

  // Deliverables (D-01 to D-06)
  const [deliverables, setDeliverables] = useState(initial.deliverables);

  // Roadmap (Phases 1-5)
  const [phases, setPhases] = useState(initial.phases);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const handleResetDefaults = () => {
    const fresh = getInitialProposalValues({
      ...engagement,
      metadata: {},
    });
    setProposalRef(fresh.proposalRef);
    setValidUntil(fresh.validUntil);
    setSubtotalInput(fresh.subtotalInput);
    setExecutiveSummary(fresh.executiveSummary);
    setEngagementVision(fresh.engagementVision);
    setChallenge1(fresh.challenge1);
    setChallenge2(fresh.challenge2);
    setChallenge3(fresh.challenge3);
    setChallenge4(fresh.challenge4);
    setDeliverables(fresh.deliverables);
    setPhases(fresh.phases);
  };

  const parsedSubtotal = parseFloat(subtotalInput) || 0;
  const liveFinancials = calculateEngagementFinancials(parsedSubtotal);

  const handleSave = async (releaseToClient: boolean) => {
    if (parsedSubtotal <= 0) {
      setError("Please enter the agreed price.");
      return;
    }
    const written = deliverables.filter((d: { title: string }) => d.title.trim());
    if (releaseToClient && (!executiveSummary.trim() || written.length === 0)) {
      setError("Before you release the proposal, write the summary and at least one deliverable for this client.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    const proposalData = {
      proposalRef,
      validUntil,
      subtotal: parsedSubtotal,
      executiveSummary,
      engagementVision,
      challenges: [challenge1, challenge2, challenge3, challenge4].map((c) => c.trim()).filter(Boolean),
      deliverables: written,
      phases: phases.filter((p: { title: string }) => p.title.trim()),
      updatedAt: new Date().toISOString(),
    };

    try {
      const res = await fetch("/api/admin/engagements/proposal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engagementRef: engagement.engagement_ref,
          proposalData,
          subtotal: parsedSubtotal,
          releaseToClient,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save proposal");
      }

      setSuccess(data.message || "Proposal saved successfully!");

      const updatedEngagement: ClientEngagement = {
        ...engagement,
        current_stage: releaseToClient && engagement.current_stage === "discovery" ? "proposal" : engagement.current_stage,
        metadata: {
          ...(engagement.metadata || {}),
          proposal_data: proposalData,
          proposal_released: releaseToClient,
          contract_subtotal: liveFinancials.subtotal,
          contract_value: liveFinancials.totalFormatted,
          budget_range: liveFinancials.totalFormatted,
          deposit_amount: liveFinancials.depositFormatted,
          settlement_amount: liveFinancials.settlementFormatted,
        },
      };

      onUpdated(updatedEngagement);

      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: unknown) {
      setError(errorText(err, "Failed to update proposal"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl my-auto flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#1565C0] bg-[#E7F3FF] px-2 py-0.5 rounded">
                Step 2 Builder
              </span>
              <span className="text-xs text-slate-500 font-medium">
                Client: <strong className="text-slate-800">{engagement.company_name}</strong> ({engagement.engagement_ref})
              </span>
            </div>
            <h2 className="text-base font-black text-[#0B2545]">
              Prepare &amp; Release Client Proposal &amp; Commercial Quotation
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center gap-1 px-5 pt-3 border-b border-slate-100 overflow-x-auto text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("summary")}
            className={tabButtonClass(activeTab === "summary")}
          >
            1. Executive Summary &amp; Vision
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("challenges")}
            className={tabButtonClass(activeTab === "challenges")}
          >
            2. Client Challenges
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("deliverables")}
            className={tabButtonClass(activeTab === "deliverables")}
          >
            3. Deliverables (D-01 to D-06)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("roadmap")}
            className={tabButtonClass(activeTab === "roadmap")}
          >
            4. Delivery Plan &amp; Timeline
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("commercial")}
            className={tabButtonClass(activeTab === "commercial")}
          >
            5. Commercial Quotation &amp; Release
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {activeTab === "summary" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#0B2545] text-sm">Chapter 01: Executive Summary &amp; Engagement Vision</span>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="text-xs font-semibold text-[#1565C0] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Clear all fields</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Proposal Reference</label>
                  <input
                    type="text"
                    value={proposalRef}
                    onChange={(e) => setProposalRef(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs text-black"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-600">Validity Period / Expiry</label>
                  <input
                    type="text"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-black"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Executive Summary Paragraph</label>
                <textarea
                  rows={4}
                  value={executiveSummary}
                  onChange={(e) => setExecutiveSummary(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-black leading-relaxed"
                  placeholder="Summarize the mandate, baseline and commitment..."
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-600">Engagement Vision &amp; Architecture Mandate</label>
                <textarea
                  rows={3}
                  value={engagementVision}
                  onChange={(e) => setEngagementVision(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-black leading-relaxed"
                  placeholder="Explain the technical goals and target state..."
                />
              </div>
            </div>
          )}

          {activeTab === "challenges" && (
            <div className="space-y-4">
              <span className="font-bold text-[#0B2545] text-sm block">Chapter 02: Client Challenge &amp; Operational Bottlenecks</span>
              <p className="text-slate-500 text-[11px]">
                Specify the 4 key business and technical challenges {engagement.company_name} is solving through this engagement:
              </p>

              <div className="space-y-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <span className="font-bold text-[#0B2545] block">Need 1</span>
                  <textarea
                    rows={2}
                    value={challenge1}
                    onChange={(e) => setChallenge1(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg text-xs text-black"
                  />
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <span className="font-bold text-[#0B2545] block">Need 2</span>
                  <textarea
                    rows={2}
                    value={challenge2}
                    onChange={(e) => setChallenge2(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg text-xs text-black"
                  />
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <span className="font-bold text-[#0B2545] block">Need 3</span>
                  <textarea
                    rows={2}
                    value={challenge3}
                    onChange={(e) => setChallenge3(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg text-xs text-black"
                  />
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                  <span className="font-bold text-[#0B2545] block">Need 4</span>
                  <textarea
                    rows={2}
                    value={challenge4}
                    onChange={(e) => setChallenge4(e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg text-xs text-black"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "deliverables" && (
            <div className="space-y-4">
              <span className="font-bold text-[#0B2545] text-sm block">Chapter 06: Agreed Contractual Deliverables (D-01 to D-06)</span>
              <div className="space-y-3">
                {deliverables.map((d: any, idx: number) => (
                  <div key={d.id} className="p-3.5 border border-slate-200 rounded-xl bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#1565C0] text-xs">{d.id}</span>
                      <input
                        type="text"
                        value={d.title}
                        onChange={(e) => {
                          const updated = [...deliverables];
                          updated[idx].title = e.target.value;
                          setDeliverables(updated);
                        }}
                        className="flex-1 ml-3 px-2.5 py-1 border border-slate-300 rounded text-xs font-bold text-slate-800"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={d.description}
                      onChange={(e) => {
                        const updated = [...deliverables];
                        updated[idx].description = e.target.value;
                        setDeliverables(updated);
                      }}
                      className="w-full p-2 border border-slate-300 rounded text-xs text-black"
                      placeholder="Deliverable description..."
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-slate-500 block mb-0.5">Format / Artifact:</span>
                        <input
                          type="text"
                          value={d.format}
                          onChange={(e) => {
                            const updated = [...deliverables];
                            updated[idx].format = e.target.value;
                            setDeliverables(updated);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded text-black"
                        />
                      </div>
                      <div>
                        <span className="text-slate-500 block mb-0.5">Acceptance Criteria:</span>
                        <input
                          type="text"
                          value={d.acceptance}
                          onChange={(e) => {
                            const updated = [...deliverables];
                            updated[idx].acceptance = e.target.value;
                            setDeliverables(updated);
                          }}
                          className="w-full px-2 py-1 border border-slate-300 rounded text-black"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "roadmap" && (
            <div className="space-y-4">
              <span className="font-bold text-[#0B2545] text-sm block">Chapter 08 &amp; 09: Plan</span>
              <div className="space-y-3">
                {phases.map((p: any, idx: number) => (
                  <div key={idx} className="p-3.5 border border-slate-200 rounded-xl bg-slate-50/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-[#1565C0] text-xs">{p.phase}</span>
                      <input
                        type="text"
                        value={p.title}
                        onChange={(e) => {
                          const updated = [...phases];
                          updated[idx].title = e.target.value;
                          setPhases(updated);
                        }}
                        className="flex-1 ml-3 px-2.5 py-1 border border-slate-300 rounded text-xs font-bold text-slate-800"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={p.desc}
                      onChange={(e) => {
                        const updated = [...phases];
                        updated[idx].desc = e.target.value;
                        setPhases(updated);
                      }}
                      className="w-full p-2 border border-slate-300 rounded text-xs text-black"
                      placeholder="Phase description..."
                    />
                    <div>
                      <span className="text-slate-500 block mb-0.5 text-[11px]">Prerequisite Gate:</span>
                      <input
                        type="text"
                        value={p.gate}
                        onChange={(e) => {
                          const updated = [...phases];
                          updated[idx].gate = e.target.value;
                          setPhases(updated);
                        }}
                        className="w-full px-2 py-1 border border-slate-300 rounded text-xs text-black"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "commercial" && (
            <div className="space-y-6">
              <div className="space-y-1">
                <span className="font-bold text-[#0B2545] text-sm block">Chapter 10 &amp; 11: Commercial Quotation &amp; Milestones</span>
                <p className="text-slate-500 text-[11px]">
                  Enter the agreed price. The two payments of 50% are calculated automatically.
                </p>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <label className="text-xs font-bold text-slate-700 block">
                  Agreed price
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={subtotalInput}
                    onChange={(e) => setSubtotalInput(e.target.value)}
                    className="w-full pl-8 pr-4 py-2 border border-slate-300 rounded-xl text-base font-mono font-bold text-black focus:outline-none focus:ring-2 focus:ring-[#1565C0]"
                    placeholder="900000"
                  />
                </div>
              </div>

              {/* Real-time Calculation Ledger */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Subtotal</span>
                  <span className="text-sm font-mono font-bold text-slate-900 mt-1 block">
                    {liveFinancials.subtotalFormatted}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">{GST_REGISTERED ? "18% GST" : "GST (not charged)"}</span>
                  <span className="text-sm font-mono font-bold text-slate-900 mt-1 block">
                    {liveFinancials.gstFormatted}
                  </span>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl col-span-2 sm:col-span-2">
                  <span className="text-[10px] uppercase font-bold text-emerald-800 block">
                    Total
                  </span>
                  <span className="text-base font-mono font-black text-emerald-700 mt-1 block">
                    {liveFinancials.totalFormatted}
                  </span>
                  <span className="text-[10px] text-emerald-600 block mt-0.5">
                    Two 50% Milestones of {liveFinancials.depositFormatted} each
                  </span>
                </div>
              </div>

              {/* Ready to Release Banner */}
              <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-[#0B2545] flex items-center gap-1.5">
                    <Send className="w-3.5 h-3.5 text-blue-600" />
                    <span>Release Proposal to Client (Step 2)</span>
                  </span>
                  <p className="text-[11px] text-slate-600">
                    Releasing will unlock Step 2 for {engagement.company_name}. The client will see the complete vertical proposal and can proceed to Step 2 Formal Acceptance.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className={adminButton("secondary", "md")}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSave(false)}
              className={adminButton("primary", "sm")}
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>Save Draft</span>
            </button>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleSave(true)}
            className={adminButton("primary", "sm", "w-full sm:w-auto justify-center")}
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Save &amp; Release Proposal to Client (Unlock Step 2)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

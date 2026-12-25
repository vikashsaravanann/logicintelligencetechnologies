import { COMPANY } from "@/config/company";
import type { AgreementClauseSection } from "./agreement-catalog";
import { CSC_TECHNOLOGY_PARTNER_AGREEMENT } from "./csc-partner-agreement";
import { FOUNDER_CEO_AGREEMENT } from "./founder-agreement";
import { readableDate } from "./readable-date";

export type ExtendedAgreementCategory =
  | "client_commercial"
  | "executive_leadership"
  | "staff_hr"
  | "contractor_partner";

export interface ExtendedAgreementDefinition {
  type: string;
  code: string;
  referencePrefix: string;
  category: ExtendedAgreementCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  defaultRoleLabel: string;
  legalFrameworks: string[];
  roleSpecificClauses: (ctx: AgreementRenderContext) => AgreementClauseSection[];
}

export interface AgreementRenderContext {
  referenceCode: string;
  recipientName: string;
  recipientEmail: string;
  recipientOrg: string;
  recipientRole: string;
  effectiveDate: string;
  compensationOrFee: string;
  customTerms: string;
}

/**
 * Which sections a document carries. A policy acknowledgement or a consent form
 * must not contain commercial, deliverable or IP-assignment clauses.
 */
type SectionKey =
  | "parties" | "definitions" | "purpose" | "deliverables" | "commercial" | "ip"
  | "confidentiality" | "data" | "conduct" | "term" | "schedule" | "law";
type DocumentShape = "contract" | "offer" | "document" | "nda" | "policy" | "consent" | "dpa" | "release" | "equity" | "covenant" | "mou";

const SHAPE_SECTIONS: Record<DocumentShape, SectionKey[]> = {
  contract: ["parties", "definitions", "purpose", "deliverables", "commercial", "ip", "confidentiality", "data", "conduct", "term", "schedule", "law"],
  offer: ["parties", "definitions", "purpose", "commercial", "ip", "confidentiality", "data", "term", "schedule", "law"],
  document: ["parties", "purpose", "deliverables", "ip", "confidentiality", "schedule", "law"],
  nda: ["parties", "definitions", "purpose", "confidentiality", "data", "term", "schedule", "law"],
  policy: ["parties", "purpose", "confidentiality", "data", "conduct", "schedule", "law"],
  consent: ["parties", "purpose", "data", "schedule", "law"],
  dpa: ["parties", "definitions", "purpose", "data", "confidentiality", "ip", "term", "schedule", "law"],
  release: ["parties", "purpose", "commercial", "ip", "confidentiality", "conduct", "schedule", "law"],
  equity: ["parties", "definitions", "purpose", "commercial", "confidentiality", "term", "schedule", "law"],
  covenant: ["parties", "definitions", "purpose", "ip", "confidentiality", "conduct", "term", "schedule", "law"],
  mou: ["parties", "purpose", "ip", "confidentiality", "data", "term", "schedule", "law"],
};

const SHAPE_BY_TYPE: Record<string, DocumentShape> = {
  "client-onboarding-guide": "document",
  "technical-specification": "document",
  "delivery-acceptance-report": "document",
  "project-handover-certificate": "document",
  "data-processing-agreement": "dpa",
  "subcontractor-dpa": "dpa",
  "mutual-nda": "nda",
  "employee-nda": "nda",
  "memorandum-of-understanding": "mou",
  "esop-equity-vesting": "equity",
  "executive-non-compete": "covenant",
  "employee-ip-assignment": "covenant",
  "employment-offer-letter": "offer",
  "probation-performance-charter": "policy",
  "remote-work-device-policy": "policy",
  "acceptable-use-security": "policy",
  "dpdp-hr-undertaking": "policy",
  "posh-acknowledgement": "policy",
  "code-of-conduct-coi": "policy",
  "background-check-consent": "consent",
  "exit-settlement-release": "release",
};

const LEGAL_FRAMEWORKS = [
  "Section 10A IT Act 2000",
  "Indian Contract Act 1872",
  "Copyright Act 1957",
  "DPDP Act 2023",
];

function makeDef(
  type: string,
  code: string,
  referencePrefix: string,
  category: ExtendedAgreementCategory,
  categoryLabel: string,
  title: string,
  subtitle: string,
  defaultRoleLabel: string,
  specificSummary: string,
  specificObligations: string[],
  ipClause: string
): ExtendedAgreementDefinition {
  return {
    type,
    code,
    referencePrefix,
    category,
    categoryLabel,
    title,
    subtitle,
    defaultRoleLabel,
    legalFrameworks: LEGAL_FRAMEWORKS,
    roleSpecificClauses: (ctx) =>
      buildComprehensiveClauses(
        type,
        category,
        title,
        code,
        specificSummary,
        specificObligations,
        ipClause,
        ctx
      ),
  };
}

/**
 * Generates 12 comprehensive, category- and role-tailored legal sections (~10-12 A4 scrollable pages)
 * tailored dynamically to the recipient, role, compensation/fee, and custom terms.
 */
function buildComprehensiveClauses(
  agreementType: string,
  category: ExtendedAgreementCategory,
  title: string,
  code: string,
  specificSummary: string,
  specificObligations: string[],
  ipClause: string,
  ctx: AgreementRenderContext
): AgreementClauseSection[] {
  const shape: DocumentShape = SHAPE_BY_TYPE[agreementType] ?? "contract";
  const fee = ctx.compensationOrFee?.trim() || "as set out in the signed quotation, offer or Schedule A";
  ctx = { ...ctx, compensationOrFee: fee };
  const isAcknowledgement = shape === "policy" || shape === "consent" || shape === "document";
  const customBlock = ctx.customTerms?.trim()
    ? ctx.customTerms.trim()
    : "No special deviations from standard schedules apply. Standard governance, delivery checkpoints, and confidentiality obligations govern this instrument.";

  const governanceRowsByCategory: Record<ExtendedAgreementCategory, string[][]> = {
    client_commercial: [
      ["Milestone & UAT Gate", "Written UAT acceptance within 7 business days", "Portal stage sign-off"],
      ["Commercial & GST Billing", "GST-ready invoices (no GST until LIT is registered); integer paise ledger", "GSTIN check & Cashfree payment confirmation"],
      ["Security & DPDP Scope", "Least-privilege tenant isolation; encrypted transit", "Security audit log"],
      ["Code & Asset Handover", "Full Git/credential handover upon final settlement", "Handover acceptance gate"],
    ],
    executive_leadership: [
      ["Executive OKR Cadence", "Weekly founder sync + monthly P&L / KPI review", "Executive scorecard"],
      ["Unit Economics & Margin", "Cloud, AI token & delivery gross margin discipline", "Ledger & cloud audit"],
      ["Security & Compliance", "Zero-trust RBAC; DPDP Act 2023 governance", "Quarterly access review"],
      ["Trial & Equity Milestones", "90-day trial; equity only by signed grant after incorporation", "Founder & CEO sign-off"],
    ],
    staff_hr: [
      ["Sprint & Code Quality", "Clean PRs, peer code review & zero secret leaks", "Git commit & CI checks"],
      ["Workspace & Device Security", "MFA mandatory; zero unauthorized local exports", "Staff portal audit log"],
      ["Probation & Growth Review", "30/60/90-day milestone evaluation & feedback", "Managerial review log"],
      ["Official Communication", "Company email, Staff Workspace & approved channels", "Written portal log"],
    ],
    contractor_partner: [
      ["Deliverable Acceptance", "Task/retainer output verified against written brief", "Deliverable checklist"],
      ["Tax & Invoicing", "Valid invoice with PAN/GSTIN & TDS deduction", "Finance reconciliation"],
      ["Subcontracting Restriction", "Zero unauthorized subcontracting or third-party AI leaks", "Written consent audit"],
      ["Asset & Credential Return", "Immediate repo/token revocation upon engagement end", "Offboarding checklist"],
    ],
  };

  const commercialBulletsByCategory: Record<ExtendedAgreementCategory, string[]> = {
    client_commercial: [
      `Agreed Project Fee / Retainer Schedule: ${ctx.compensationOrFee}.`,
      "All amounts are calculated in paise. GST is not charged while Logic Intelligence Technologies has no GSTIN; once registered, GST at the applicable rate is added and shown on every invoice.",
      "Delayed milestone payments beyond 7 business days permit controlled sprint pause without penalty.",
      "Change requests outside the approved SOW require a separate signed Change Request (LIT/06).",
    ],
    executive_leadership: [
      `Executive Compensation & Equity / Revenue Track: ${ctx.compensationOrFee}.`,
      "Logic Intelligence Technologies is currently a sole proprietorship and cannot issue shares or options. Any equity referred to here is a written commitment to grant equity after the business is incorporated as a company, by a separate signed grant, vesting over 4 years with a 1-year cliff after a satisfactory 90-day trial.",
      "Statutory TDS deductions and expense reimbursements require valid supporting tax documentation.",
      "No oral modification to equity percentages, revenue-share tiers, or severance terms is valid.",
    ],
    staff_hr: [
      `Agreed Compensation Package: ${ctx.compensationOrFee}.`,
      "Monthly salary is disbursed by the 7th business day of each following month subject to statutory TDS/PF/PT compliance.",
      "Performance bonuses or appraisal increments are tied to documented quarterly delivery reviews.",
      "Company-owned hardware or software licenses remain the sole property of Logic Intelligence Technologies.",
    ],
    contractor_partner: [
      `Agreed Contractor / Partner Fee or Commission Schedule: ${ctx.compensationOrFee}.`,
      "Payments are released against approved milestone/retainer invoices subject to applicable TDS (u/s 194J / 194C).",
      "Commission partners earn payouts strictly on realized, non-refunded client collections.",
      "Independent contractors bear their own statutory taxes, insurance, and equipment expenses unless stated in Schedule A.",
    ],
  };

  const noticePeriodText =
    category === "executive_leadership"
      ? "Standard executive notice period: 60 days written notice (or 14 days during 90-day trial/LOI), ensuring complete leadership transition."
      : category === "staff_hr"
      ? "Standard employment notice period: 30 days written notice post-confirmation (15 days during probation), subject to complete knowledge transfer."
      : category === "contractor_partner"
      ? "Standard contractor/partner notice period: 15 days written notice by either party, with pro-rata settlement for accepted deliverables."
      : "Client termination requires 14 days written cure notice for material breach, with all completed milestone work settled prior to source handover.";

  const conflictClauseText =
    agreementType === "digital-marketing-handler"
      ? "The Handler shall not manage competing local/regional software agency ad accounts or repurpose Company ad creatives, pixel audiences, or prompt libraries for external clients."
      : category === "executive_leadership"
      ? "During the active term, the Executive shall not hold a competing executive or advisory role without prior written consent of the Founder & CEO. For twelve (12) months after separation, the Executive shall not solicit Company clients, pipeline leads or employees. No restraint on working in the same field after separation is imposed, consistent with Section 27 of the Indian Contract Act, 1872; confidentiality and IP obligations continue."
      : category === "client_commercial"
      ? "For twelve (12) months following completion, Client shall not directly solicit or hire Company engineers or subcontractors assigned to the engagement without written consent."
      : "During the active term, Counterparty shall not take undisclosed conflicting work. For twelve (12) months following separation, Counterparty shall not solicit Company clients, leads or staff. No restraint on working in the same field after separation is imposed, consistent with Section 27 of the Indian Contract Act, 1872.";

  const all: AgreementClauseSection[] = [
    {
      id: `${code}-01`,
      number: "01",
      title: "Parties, Effective Date & Binding Execution",
      body: `This ${title} ("Agreement", Reference: ${ctx.referenceCode}) is entered into as of ${readableDate(ctx.effectiveDate)} between ${COMPANY.legalName} ("Company" / "LIT", MSME Udyam: ${COMPANY.registration.msmeUdyamNumber}, headquartered at ${COMPANY.address}) and ${ctx.recipientName} (${ctx.recipientEmail}), acting in the capacity of ${ctx.recipientRole} (${ctx.recipientOrg}).`,
      bullets: [
        `Issuing Entity: ${COMPANY.legalName} — Represented by ${COMPANY.founder.name}, Founder and Chief Executive Officer.`,
        `Counterparty / Signatory: ${ctx.recipientName} (${ctx.recipientEmail}) — ${ctx.recipientRole}.`,
        `Effective Date: ${readableDate(ctx.effectiveDate)}.`,
        "Electronic Validity: Executed electronically under Section 10A of the Information Technology Act, 2000 and the Indian Contract Act, 1872.",
      ],
    },
    {
      id: `${code}-02`,
      number: "02",
      title: "Definitions & Rules of Interpretation",
      body: `Throughout this Agreement, capitalized terms carry strict legal meaning: "Confidential Information" means all non-public source code, AI prompts, RAG embeddings, pricing models, customer lists, financial ledgers, and strategic roadmaps; "Deliverables" means all software, designs, documentation, campaigns, or work product created hereunder; and "Intellectual Property Rights" includes all copyrights, patents, trade secrets, trademarks, and moral rights worldwide.`,
      bullets: [
        "References to statutes include all statutory amendments, re-enactments, and rules framed thereunder (including the Digital Personal Data Protection Act, 2023).",
        "Headings are for structural clarity and do not restrict substantive legal interpretation.",
      ],
    },
    {
      id: `${code}-03`,
      number: "03",
      title: "Purpose, Scope & Core Mandate",
      body: isAcknowledgement
        ? `${specificSummary} By signing, the Signatory confirms they have read and understood this document and will follow it.`
        : shape === "contract"
          ? `${specificSummary} Both parties agree to perform their duties in good faith, following the documented specifications, milestones, quality checks and brand standards published by ${COMPANY.legalName}.`
          : `${specificSummary} Both parties agree to perform their obligations under this document in good faith.`,
      bullets: specificObligations,
    },
    {
      id: `${code}-04`,
      number: "04",
      title: "Deliverables, Quality Standards & Reporting Cadence",
      body: `All work product must satisfy deterministic engineering, documentation, security, and brand consistency benchmarks before acceptance. Progress logs, repository commits, or operational telemetry summaries shall be submitted through official Company portals.`,
      table: {
        headers: ["Governance Dimension", "Mandatory Standard", "Verification Method"],
        rows: governanceRowsByCategory[category],
      },
    },
    {
      id: `${code}-05`,
      number: "05",
      title: "Commercial Terms, Compensation & Tax Compliance",
      body: `All financial obligations, retainers, salaries, equity grants, or project fees under this Agreement are governed by the agreed schedule: ${ctx.compensationOrFee}. Payments are processed strictly against valid invoices or payroll records in compliance with applicable Indian tax and statutory regulations. Client payments are made through Cashfree Payments or bank transfer against a valid invoice. GST is not charged while Logic Intelligence Technologies is not registered for GST; once registered, GST at the applicable rate is added and shown on every invoice. Refunds follow the published Refund Policy.`,
      bullets: commercialBulletsByCategory[category],
    },
    category === "client_commercial"
      ? {
          id: `${code}-06`,
          number: "06",
          title: "Intellectual Property & Ownership",
          body: `${ipClause} Bespoke deliverables created for the Client under a signed scope become the Client's property on full payment of the related fees. Until then, ${COMPANY.legalName} grants the Client a licence to review and test them only.`,
          bullets: [
            `${COMPANY.legalName} keeps ownership of its pre-existing tools, libraries, templates and know-how, and grants the Client a perpetual, royalty-free licence to use any of them that are built into the delivered system.`,
            "Each party keeps ownership of its own brand names, logos, content and data shared for the project.",
            "Open-source components remain under their own licences, which are listed at handover.",
          ],
          mandatoryAck: true,
        }
      : {
          id: `${code}-06`,
          number: "06",
          title: "Intellectual Property Assignment & Ownership",
          body: `${ipClause} To the fullest extent permitted under Section 19 of the Copyright Act, 1957 and the Patents Act, 1970, the Counterparty hereby irrevocably assigns to ${COMPANY.legalName} all right, title, and interest worldwide in any inventions, source code, UI designs, AI workflows, documentation, and creative assets conceived or produced in connection with this engagement.`,
          bullets: [
            "Assignment is perpetual, irrevocable, royalty-free, and global, effective immediately upon creation.",
            "Pre-existing background IP must be disclosed in writing prior to commencement; otherwise, integrated assets are licensed perpetually to the Company.",
            "Counterparty waives moral rights to the extent permissible under applicable law to enable commercial modification and deployment.",
          ],
          mandatoryAck: true,
        },
    {
      id: `${code}-07`,
      number: "07",
      title: "Confidentiality, Non-Disclosure & Trade Secrets",
      body: `Each party (and specifically any executive, employee, contractor, or partner accessing Company systems) shall maintain strict confidentiality over all proprietary codebases, client lists, financial terms, pricing tables, API keys, and unreleased R&D initiatives (including Logic Voice, Groundline, Health Care, Campus Drivers and Logic Super Intelligence).`,
      bullets: [
        "Confidentiality obligations survive termination of this Agreement for five (5) years, and perpetually for trade secrets and source code.",
        "Zero unauthorized uploading of proprietary source code, client PII, or internal documents into public third-party AI training tools.",
        "Upon termination or request, all Company files, credentials, and copies must be permanently returned or cryptographically purged.",
      ],
      mandatoryAck: true,
    },
    {
      id: `${code}-08`,
      number: "08",
      title: "Data Protection & DPDP Act 2023 Compliance",
      body: `Both parties agree to process personal and organizational data strictly in accordance with India's Digital Personal Data Protection (DPDP) Act, 2023, enforcing purpose limitation, data minimization, encryption in transit and at rest, and immediate breach notification within 24 hours of discovery.`,
      bullets: [
        "Personal data may only be processed for documented operational, billing, or onboarding purposes.",
        "Access tokens, client checklists, and PDFs must never be shared with unauthorized third parties.",
      ],
    },
    shape === "policy"
      ? {
          id: `${code}-09`,
          number: "09",
          title: "Compliance, Reporting & Consequences",
          body: `Questions or concerns about this document can be raised with the Founder & CEO or through the Staff Workspace at any time. Reports made in good faith are handled confidentially and without retaliation.`,
          bullets: [
            "A breach of this document is handled under LIT's disciplinary process and, where serious, may lead to termination of employment or engagement.",
            "This document may be updated; the Signatory is told of changes in writing and asked to acknowledge the new version.",
          ],
        }
      : {
          id: `${code}-09`,
          number: "09",
          title: "Non-Solicitation, Conflict of Interest & Conduct",
          body: conflictClauseText,
          bullets: [
            "All external engagements or advisory roles that may pose a conflict of interest must be disclosed in writing.",
            "Zero tolerance for credential sharing, unauthorized impersonation, or unapproved public statements on behalf of the Company.",
          ],
        },
    {
      id: `${code}-10`,
      number: "10",
      title: "Term, Notice Period & Termination Rights",
      body: `This Agreement commences on ${readableDate(ctx.effectiveDate)} and remains effective until completion of deliverables or termination in accordance with written notice provisions. Either party may terminate immediately for material breach, security violation, fraud, or breach of confidentiality/IP covenants.`,
      bullets: [
        noticePeriodText,
        "Material breach (including data exfiltration, IP misappropriation, or missed critical milestones after cure notice) permits immediate termination for cause.",
        "Post-termination obligations regarding IP assignment, confidentiality, non-solicitation, and fee settlement survive termination.",
      ],
    },
    {
      id: `${code}-11`,
      number: "11",
      title: "Schedule A — Custom Terms & Role-Specific Particulars",
      body: customBlock,
      table: {
        headers: ["Particular", "Recorded Value"],
        rows: [
          ["Agreement Reference", ctx.referenceCode],
          ["Agreement Type", `${title} (${code})`],
          ["Counterparty", `${ctx.recipientName} (${ctx.recipientEmail})`],
          ["Organization / Capacity", `${ctx.recipientOrg} — ${ctx.recipientRole}`],
          ["Effective Date", readableDate(ctx.effectiveDate)],
          ["Compensation / Commercial Schedule", ctx.compensationOrFee],
        ],
      },
    },
    {
      id: `${code}-12`,
      number: "12",
      title: "Governing Law, Jurisdiction & Electronic Signature",
      body: `This Agreement is governed by the laws of India, with exclusive jurisdiction vested in the competent courts of Coimbatore, Tamil Nadu, India. By accepting each section and completing the electronic signature block below, the Signatory affirms they have read all __SECTION_COUNT__ sections in full and execute this Agreement with binding legal intent under Section 10A of the Information Technology Act, 2000, sealed with a cryptographic SHA-256 digest.`,
      mandatoryAck: true,
    },
  ];

  const ORDER: SectionKey[] = ["parties", "definitions", "purpose", "deliverables", "commercial", "ip", "confidentiality", "data", "conduct", "term", "schedule", "law"];
  const keep = new Set(SHAPE_SECTIONS[shape]);
  const chosen = all.filter((_, idx) => keep.has(ORDER[idx]));
  return chosen.map((c, idx) => {
    const number = String(idx + 1).padStart(2, "0");
    return {
      ...c,
      id: `${code}-${number}`,
      number,
      body: c.body.replace("__SECTION_COUNT__", String(chosen.length)),
    };
  });
}

export const ALL_30_AGREEMENTS: ExtendedAgreementDefinition[] = [
  // A. Client, Commercial & Engagement Agreements (10)
  makeDef(
    "sow-service-agreement", "LIT/01", "DIG-SOW", "client_commercial", "Client & Commercial",
    "Master Services Agreement",
    "The standing terms for all work with a client: payments, acceptance, IP, confidentiality and data protection. Each project is then defined in its own Project Statement of Work (LIT/31).",
    "Client Authorized Signatory",
    "This Master Services Agreement sets the terms that apply to every project Logic Intelligence Technologies delivers for the Client. The scope, milestones, fees and timeline of each project are set out in a separate Project Statement of Work (LIT/31) that refers to this Agreement. If a Project Statement of Work conflicts with this Agreement, this Agreement prevails unless the Statement of Work expressly says otherwise.",
    ["Deliver each project to the scope, milestones and acceptance criteria in its signed Project Statement of Work.", "Client provides timely feedback, access to required accounts and payment of each milestone as invoiced.", "Changes to a signed scope are made only through a signed Change Request (LIT/06).", "AI outputs: where a deliverable uses AI models (including Logic Super Intelligence, Logic Voice or Groundline), its outputs can be inaccurate; the Client reviews them before relying on them. How LIT uses AI and handles data is described at logicintelligencetechnologies.in/ai-transparency and /data-retention."],
    "Upon full payment of applicable milestones, bespoke client deliverables transfer as specified, while LIT retains ownership of pre-existing reusable engineering kits and generic frameworks."
  ),
  makeDef(
    "commercial-proposal", "LIT/02", "DIG-PROP", "client_commercial", "Client & Commercial",
    "Commercial Proposal & Scope Charter",
    "Formal commercial quotation, milestone split, validity window, and scope boundaries.",
    "Client Decision Maker",
    "Outlines the proposed technical architecture, sprint timeline, commercial fee schedule, and explicit in-scope vs. out-of-scope boundaries prior to formal SOW execution.",
    ["Valid for 14 calendar days from issue date unless extended in writing.", "Convertible directly into an executable SOW upon digital approval."],
    "Proposal architecture diagrams and pre-contract prototypes remain the proprietary intellectual property of Logic Intelligence Technologies until commercial engagement commences."
  ),
  makeDef(
    "client-onboarding-guide", "LIT/03", "DIG-ONB", "client_commercial", "Client & Commercial",
    "Client Onboarding & Access Guide",
    "Structured asset intake, least-privilege credential protocol, and communication cadence.",
    "Client Project Lead",
    "Establishes the Day 1–3 onboarding protocol covering domain/DNS access, cloud accounts, brand assets, stakeholder sign-off authority, and portal communication.",
    ["Provision least-privilege IAM/role access rather than sharing root personal passwords.", "Confirm single point of contact for milestone approvals."],
    "All client-supplied brand logos, trademarks, and proprietary datasets remain 100% owned by the Client and are used solely for project execution."
  ),
  makeDef(
    "technical-specification", "LIT/04", "DIG-SPEC", "client_commercial", "Client & Commercial",
    "Technical Specification & Architecture Blueprint",
    "Database schemas, API contracts, AI guardrails, and non-functional reliability targets.",
    "Client Technical Lead",
    "Documents system topology, data models, PostgreSQL RLS boundaries, API endpoints, AI retrieval constraints, and target performance benchmarks.",
    ["All schema and API changes post-signoff follow the Change Request process.", "Enforce strict environment separation between staging and production."],
    "Architectural blueprints tailored exclusively for the Client are governed by the executed Master Service Agreement."
  ),
  makeDef(
    "delivery-acceptance-report", "LIT/05", "DIG-ACC", "client_commercial", "Client & Commercial",
    "Delivery & Acceptance Report",
    "Final UAT sign-off, production handover verification, and warranty activation certificate.",
    "Client Authorized Signatory",
    "Certifies that all scoped deliverables have passed User Acceptance Testing (UAT), production deployment checks, and handover verification.",
    ["Client confirms receipt of repository access, credentials, and operational runbooks.", "Marks formal transition into post-launch warranty or Maintenance SLA."],
    "Final IP transfer and production handover take effect upon signature of this Acceptance Report and clearance of final settlement."
  ),
  makeDef(
    "change-request", "LIT/06", "DIG-CR", "client_commercial", "Client & Commercial",
    "Change Request & Scope Addendum",
    "Formal scope addition, timeline delta, and commercial adjustment addendum.",
    "Client Authorized Signatory",
    "Amends the baseline SOW or Technical Specification to incorporate newly requested features, integrations, or timeline modifications with transparent fee impact.",
    ["Itemizes engineering hours/cost impact and revised delivery dates.", "Supersedes prior scope estimates solely for the itemized changes."],
    "All deliverables added under this Change Request inherit the IP and confidentiality covenants of the governing SOW."
  ),
  makeDef(
    "maintenance-support-sla", "LIT/07", "DIG-SLA", "client_commercial", "Client & Commercial",
    "Maintenance & Support SLA Agreement",
    "Recurring uptime monitoring, security patching, bug resolution SLAs, and incident escalation.",
    "Client Operations Lead",
    "Defines ongoing post-launch maintenance, dependency updates, backup verification, severity response times, and monthly retainer terms.",
    ["P1 critical outage response within documented SLA window.", "Excludes major net-new feature builds unless covered by dedicated retainer hours."],
    "Maintenance patches, security updates, and hotfixes delivered under this SLA follow the IP ownership terms of the master agreement."
  ),
  makeDef(
    "data-processing-agreement", "LIT/08", "DIG-DPA", "client_commercial", "Client & Commercial",
    "Data Processing Agreement (DPDP Act 2023)",
    "Controller-processor obligations, sub-processor transparency, and breach notification rules.",
    "Client Data Fiduciary",
    "Governs processing of personal data by Logic Intelligence Technologies on behalf of the Client in strict compliance with India's DPDP Act, 2023.",
    ["Process personal data strictly on documented Client instructions.", "Maintain encryption, access logging, and 24-hour incident notification."],
    "Client retains full ownership and control over all Customer Personal Data; LIT acquires zero independent rights to monetize or train public models on Client data."
  ),
  makeDef(
    "mutual-nda", "LIT/09", "DIG-NDA", "client_commercial", "Client & Commercial",
    "Mutual Non-Disclosure Agreement (Client / Partner)",
    "Two-way protection of source code, commercial proposals, financials, and product roadmaps.",
    "Authorized Representative",
    "Protects confidential technical, commercial, and strategic disclosures exchanged during discovery, partnerships, or due diligence.",
    ["Restrict disclosure strictly to authorized personnel on a need-to-know basis.", "Permits no reverse-engineering or unauthorized AI ingestion."],
    "Disclosure of Confidential Information grants no license or IP transfer unless explicitly executed in a separate written contract."
  ),
  makeDef(
    "memorandum-of-understanding", "LIT/10", "DIG-MOU", "client_commercial", "Client & Commercial",
    "Memorandum of Understanding (MoU)",
    "Strategic collaboration framework, joint GTM principles, and preliminary governance.",
    "Partner Representative",
    "Establishes a formal framework for strategic collaboration, institutional partnerships, or pilot initiatives prior to definitive commercial contracts.",
    ["Defines shared objectives, non-exclusivity (unless stated), and points of contact.", "Confidentiality and IP clauses remain legally binding immediately."],
    "Each party retains sole ownership of its pre-existing intellectual property and brand trademarks."
  ),

  // B. Executive, Co-Founder & Leadership Agreements
  FOUNDER_CEO_AGREEMENT,
  makeDef(
    "co-founder-agreement", "LIT/11", "DIG-COF", "executive_leadership", "Executive & Leadership",
    "Co-Founder Agreement",
    "Commitment to grant co-founder equity on incorporation, 4-year vesting with 1-year cliff, decision rights, IP assignment & exit rules.",
    "Co-Founder",
    "Governs the partnership between the Founder & CEO (Vikash Saravanan) and an incoming Co-Founder, establishing fiduciary duties, vesting cliffs, and deadlock resolution.",
    ["Logic Intelligence Technologies is a sole proprietorship today and cannot issue shares. The agreed equity percentage is a binding commitment to be granted when the business is incorporated as a company.", "Vesting over 4 years with a 1-year cliff, counted from the Co-Founder's start date; early departure forfeits the unvested part.", "Full-time operational commitment and strict IP assignment to the Company."],
    "All code, product architecture, customer relationships, and inventions created by the Co-Founder belong exclusively and irrevocably to Logic Intelligence Technologies."
  ),
  makeDef(
    "c-suite-employment-agreement", "LIT/12", "DIG-CXO", "executive_leadership", "Executive & Leadership",
    "Executive Leadership Employment Agreement",
    "Executive mandate for the CTO, COO, CFO, CBO/CRO, Chief AI Officer or CMO, with KPIs, confidentiality and non-solicitation.",
    "Executive",
    "Defines executive authority, departmental P&L/delivery ownership, founder reporting, compensation, and fiduciary governance for members of the Executive Leadership team.",
    ["Direct reporting to the Founder & CEO with weekly KPI accountability.", "Includes 60–90 day mutual evaluation/probation alignment and gardening-leave rights."],
    "All executive strategies, technical architectures, playbooks, and inventions created during tenure vest 100% in Logic Intelligence Technologies."
  ),
  makeDef(
    "executive-loi-trial", "LIT/13", "DIG-LOI", "executive_leadership", "Executive & Leadership",
    "Executive Letter of Intent (LOI) & 90-Day Trial Charter",
    "Milestone-gated 90-day leadership trial before a permanent executive appointment or any equity commitment.",
    "Executive Candidate",
    "Sets clear, measurable 30/60/90-day execution milestones during a structured leadership trial before a permanent executive appointment or any equity commitment.",
    ["No verbal equity promises; any equity is granted only by a signed grant after the business is incorporated as a company.", "Weekly review against documented revenue, engineering, or operational KPIs."],
    "All prototypes, pipelines, code, and documents produced during the trial period are the sole property of Logic Intelligence Technologies."
  ),
  makeDef(
    "esop-equity-vesting", "LIT/14", "DIG-ESOP", "executive_leadership", "Executive & Leadership",
    "Equity Commitment & Future Vesting Agreement",
    "Written commitment to grant equity or options after incorporation, with 4-year vesting, 1-year cliff and good-leaver/bad-leaver rules.",
    "Equity Recipient",
    "Logic Intelligence Technologies is currently a sole proprietorship registered as an MSME and cannot issue shares or stock options. This Agreement records a binding commitment to grant the stated equity or options once the business is incorporated as a company, under the Companies Act, 2013 and the company's articles at that time.",
    ["The grant is made by a separate instrument within 90 days of incorporation; service before incorporation counts towards vesting.", "Vesting over 4 years with a 1-year cliff; nothing vests before 12 months of active service.", "Good leavers keep vested equity; bad leavers (for example, termination for fraud or IP misuse) forfeit it."],
    "Equity participation confers no independent right to Company source code or brand IP outside active employment/directorship."
  ),
  makeDef(
    "board-advisor-agreement", "LIT/15", "DIG-ADV", "executive_leadership", "Executive & Leadership",
    "Board & Strategic Advisor Agreement",
    "Advisory cadence, conflict disclosure, confidentiality, and optional milestone advisory equity.",
    "Strategic Advisor",
    "Engages an industry executive or technical advisor to provide strategic guidance, enterprise introductions, and architectural reviews.",
    ["Minimum monthly advisory cadence and strict conflict-of-interest disclosure.", "Advisor has no authority to bind the Company financially or contractually."],
    "Any suggestions, frameworks, or feedback contributed during advisory sessions may be freely utilized and owned by Logic Intelligence Technologies."
  ),
  makeDef(
    "executive-non-compete", "LIT/16", "DIG-NCO", "executive_leadership", "Executive & Leadership",
    "Executive Confidentiality & Non-Solicitation Covenant",
    "No competing work during employment; after exit, confidentiality and a 12-month non-solicitation only.",
    "Executive Officer",
    "Protects the Company's client relationships, team and trade secrets. During employment the Executive may not take competing roles. After separation the Executive is free to work in the same field, consistent with Section 27 of the Indian Contract Act, 1872, but remains bound by confidentiality and by a 12-month non-solicitation of clients, leads and staff.",
    ["No competing role or business during employment without written consent of the Founder & CEO.", "For 12 months after exit, no solicitation of Company clients, leads or staff.", "Company trade secrets and source code may never be used, during or after employment."],
    "Reinforces perpetual ownership of all Company trade secrets and intellectual property."
  ),

  // C. Full-Time Staff & HR Agreements (8)
  makeDef(
    "employment-offer-letter", "LIT/17", "DIG-OFR", "staff_hr", "Full-Time Staff & HR",
    "Standard Employment Offer Letter",
    "Official role offer, CTC/compensation summary, probation terms, and joining conditions.",
    "Prospective Employee",
    "Extends a formal conditional offer of employment specifying designation, reporting manager, compensation structure, location/hybrid policy, and joining date.",
    ["Contingent upon signing NDA, IP Assignment, and background/credential verification.", "Includes standard 90-day probation period."],
    "Execution of the formal Employee IP Assignment & NDA is a mandatory condition precedent to commencement."
  ),
  makeDef(
    "full-time-employment", "LIT/18", "DIG-EMP", "staff_hr", "Full-Time Staff & HR",
    "Full-Time Employment Agreement",
    "Comprehensive employment contract covering duties, hours, leave, probation, IP, and termination.",
    "Full-Time Employee",
    "Serves as the primary binding employment contract governing day-to-day responsibilities, performance standards, compensation, leave policy, and notice period.",
    ["Full-time dedication; moonlighting on competing projects requires prior written consent.", "30-day mutual notice period post-confirmation."],
    "All software, designs, tests, and documentation authored during employment vest automatically and irrevocably in Logic Intelligence Technologies."
  ),
  makeDef(
    "probation-performance-charter", "LIT/19", "DIG-PRB", "staff_hr", "Full-Time Staff & HR",
    "Probation & Performance Review Charter",
    "90-day onboarding KPIs, code/design quality benchmarks, and confirmation criteria.",
    "Probationary Employee",
    "Establishes objective 30/60/90-day delivery expectations during the initial probationary window to ensure clear mutual alignment.",
    ["Evaluated on code/design quality, reliability, communication, and adherence to SOPs.", "Written confirmation issued upon successful completion of 90 days."],
    "All work completed during probation is owned 100% by Logic Intelligence Technologies."
  ),
  makeDef(
    "employee-nda", "LIT/20", "DIG-ENDA", "staff_hr", "Full-Time Staff & HR",
    "Employee Confidentiality & Non-Disclosure Agreement",
    "Protection of source code, client data, credentials, and internal AI tools.",
    "Employee",
    "Binds employees to strict non-disclosure regarding source code, Supabase schemas, client pricing, API keys, and unreleased products.",
    ["Never copy proprietary repositories to personal cloud drives or public AI tools.", "Report suspected security incidents immediately."],
    "No license or ownership right in any confidential asset is granted to the Employee."
  ),
  makeDef(
    "employee-ip-assignment", "LIT/21", "DIG-EIP", "staff_hr", "Full-Time Staff & HR",
    "Employee IP Assignment & Inventions Agreement",
    "Irrevocable global assignment of code, designs, prompts, and patents under Indian law.",
    "Employee",
    "Ensures clean, audit-ready ownership of all inventions, commits, UI components, and AI workflows created during employment.",
    ["Disclose any prior personal open-source projects in Schedule A before Day 1.", "Assist with patent/copyright filings if reasonably required."],
    "Pursuant to Section 19 of the Copyright Act, 1957 and the Patents Act, 1970, all inventions and works created during employment are assigned irrevocably to Logic Intelligence Technologies."
  ),
  makeDef(
    "remote-work-device-policy", "LIT/22", "DIG-REM", "staff_hr", "Full-Time Staff & HR",
    "Remote / Hybrid Work & Device Security Policy",
    "Disk encryption, 2FA/MFA, secure networks, and Company hardware return protocol.",
    "Team Member",
    "Governs workstation security, mandatory MFA/SSO usage, encrypted storage, and working-hour availability for remote and hybrid personnel.",
    ["Enable full-disk encryption, screen lock, and hardware/app MFA on all work accounts.", "Return all Company devices and revoke local repo clones upon exit."],
    "Company data stored temporarily on approved workstations remains the exclusive property of Logic Intelligence Technologies."
  ),
  makeDef(
    "acceptable-use-security", "LIT/23", "DIG-AUP", "staff_hr", "Full-Time Staff & HR",
    "Acceptable Use & Information Security Policy",
    "Zero-trust access rules, credential hygiene, AI tool boundaries, and incident reporting.",
    "Authorized User",
    "Establishes mandatory cybersecurity rules for accessing code repositories, hosting, databases, email providers and client production environments.",
    ["Never hardcode secrets or prefix server keys with NEXT_PUBLIC_.", "Production deploys require code review and verification gates."],
    "All logs, audit trails, and repository artifacts are monitored and owned by the Company."
  ),
  makeDef(
    "dpdp-hr-undertaking", "LIT/24", "DIG-DPDP", "staff_hr", "Full-Time Staff & HR",
    "DPDP Data Handling & HR Confidentiality Undertaking",
    "Compliance undertaking for HR, Operations, and Support staff handling PII/candidate data.",
    "HR / Operations Staff",
    "Binds HR, Support, and Operations team members handling resumes, employee records, or client contact info to DPDP Act 2023 safeguards.",
    ["Access candidate CVs and employee records strictly for authorized hiring/HR tasks.", "Zero unauthorized forwarding or local retention of personal data."],
    "All HR databases and applicant records remain under the sole stewardship of Logic Intelligence Technologies."
  ),

  // D. Contractors, Digital Marketing & Intern Agreements (6)
  makeDef(
    "contractor-msa", "LIT/25", "DIG-CON", "contractor_partner", "Contractors & Partners",
    "Independent Contractor / Freelancer Master Agreement",
    "Independent status, milestone deliverables, invoice settlement, and explicit written IP assignment.",
    "Independent Contractor",
    "Engages external developers, designers, or specialists as independent contractors (not employees) with clear deliverable milestones and mandatory written IP assignment.",
    ["Independent tax responsibility; zero employee benefits or agency authority.", "Mandatory written IP transfer under Indian Copyright Act 1957 upon payment."],
    "Because Indian law does not auto-vest contractor copyright by payment alone, Contractor hereby expressly and irrevocably assigns 100% of all deliverables and IP to Logic Intelligence Technologies."
  ),
  makeDef(
    "digital-marketing-handler", "LIT/26", "DIG-MKT", "contractor_partner", "Contractors & Partners",
    "Digital Marketing & Social Media Handler Agreement",
    "Content calendar execution, Drive/WhatsApp asset delivery, zero-credential policy & brand rules.",
    "Social Media / Marketing Handler",
    "Governs social media, Instagram, and digital marketing handlers creating Reels, Carousels, and copy under strict brand guidelines without direct root account ownership.",
    ["Deliver final HD creatives via approved Google Drive or official WhatsApp channels.", "Follow exact brand colors, fonts, 'Health Care' two-word spelling, and zero fake stats."],
    "All Reels, Carousel graphics, raw design files, captions, and campaign assets created for the Company vest 100% in Logic Intelligence Technologies."
  ),
  makeDef(
    "ai-software-consultant", "LIT/27", "DIG-AIC", "contractor_partner", "Contractors & Partners",
    "AI & Software Consultant Agreement",
    "Specialized LLM/RAG/security consulting scope, data isolation, and IP ownership.",
    "Technical Consultant",
    "Covers specialized external AI/ML architects or security consultants engaged for targeted audits, RAG pipelines, or voice model integrations.",
    ["Zero use of client or Company datasets for external model training.", "Deliver reproducible code, tests, and architecture documentation."],
    "All custom prompts, evaluation sets, scripts, and architectural deliverables created hereunder are assigned exclusively to Logic Intelligence Technologies."
  ),
  makeDef(
    "internship-agreement", "LIT/28", "DIG-INT", "contractor_partner", "Contractors & Partners",
    "Paid / Academic Internship Agreement",
    "Structured mentorship duration, learning deliverables, stipend terms, NDA & IP assignment.",
    "Intern",
    "Establishes clear duration, mentorship structure, stipend (if applicable), confidentiality, and certificate eligibility for engineering or design interns.",
    ["Completion certificate issued solely upon fulfilling agreed duration and project tasks.", "Strict adherence to codebase hygiene and confidentiality."],
    "All code, designs, and documentation contributed during the internship belong to Logic Intelligence Technologies."
  ),
  makeDef(
    "commission-partner-agreement", "LIT/29", "DIG-PTR", "contractor_partner", "Contractors & Partners",
    "Commission & Revenue-Share Partner Agreement",
    "Verified lead attribution, floor-price protection, and commission payout on cleared revenue.",
    "Growth / Referral Partner",
    "Governs external sales partners or BDEs earning commission on verified, cleared client contracts without authority to discount published pricing.",
    ["Commission accrues strictly upon cleared client payment, not booked meetings.", "Zero unauthorized discounting or unapproved contractual promises."],
    "All client relationships, proposals, and marketing collateral remain the exclusive property of Logic Intelligence Technologies."
  ),
  makeDef(
    "exit-settlement-release", "LIT/30", "DIG-EXT", "contractor_partner", "Contractors & Partners",
    "Resignation, Exit & Full-and-Final Settlement Release",
    "Asset return verification, credential revocation, surviving NDA/IP reaffirmation & F&F release.",
    "Departing Team Member",
    "Documents smooth offboarding, return of Company hardware/assets, confirmation of full-and-final financial settlement, and reaffirmation of surviving confidentiality & IP duties.",
    ["Confirm permanent deletion of local Company repos, client files, and credentials.", "Reaffirm surviving NDA, IP assignment, and 12-month non-solicitation covenants."],
    "Reaffirms that all intellectual property created during tenure remains permanently vested in Logic Intelligence Technologies."
  ),
  // E. Added December 2026 (LIT/31 to LIT/39)
  makeDef(
    "project-sow", "LIT/31", "DIG-PSOW", "client_commercial", "Client & Commercial",
    "Project Statement of Work",
    "Scope, milestones, fees, timeline and acceptance criteria for one project under the Master Services Agreement (LIT/01).",
    "Client Authorized Signatory",
    "This Project Statement of Work defines one project delivered under the Master Services Agreement (LIT/01) between the parties. It lists what will be built, the milestones and their fees, the timeline, and how each milestone is accepted.",
    ["Scope: the features, pages and integrations listed in Schedule A; anything not listed is out of scope.", "Milestones are invoiced as listed; work on the next milestone starts after the previous one is accepted and paid.", "Acceptance: the Client tests each milestone and accepts it or lists defects within 7 business days; silence after that period counts as acceptance.", "AI outputs: where a deliverable uses AI models (including Logic Super Intelligence, Logic Voice or Groundline), its outputs can be inaccurate; the Client reviews them before relying on them. How LIT uses AI and handles data is described at logicintelligencetechnologies.in/ai-transparency and /data-retention."],
    "Ownership of this project's bespoke deliverables passes to the Client on full payment, as set out in the Master Services Agreement."
  ),
  makeDef(
    "website-terms-of-engagement", "LIT/32", "DIG-WTE", "client_commercial", "Client & Commercial",
    "Website & App Terms of Engagement",
    "Short-form terms for fixed-price websites and small apps: what is included, content, revisions, payment and launch.",
    "Client",
    "For fixed-price website and small app projects, these terms replace a full Master Services Agreement. They set out what the starting plan includes, what the Client supplies, how many revision rounds apply and when the site goes live.",
    ["Included scope is the starting plan bought plus anything added in writing.", "The Client supplies text, images and logos, or pays for content creation as an extra.", "Two revision rounds per page design are included; further rounds are quoted.", "The site goes live after final payment; domain and hosting are registered in the Client's name.", "AI outputs: where a deliverable uses AI models (including Logic Super Intelligence, Logic Voice or Groundline), its outputs can be inaccurate; the Client reviews them before relying on them. How LIT uses AI and handles data is described at logicintelligencetechnologies.in/ai-transparency and /data-retention."],
    "On full payment the Client owns the site's design and content; LIT keeps its reusable components and licenses them to the Client for this site."
  ),
  makeDef(
    "hosting-domain-management", "LIT/33", "DIG-HST", "client_commercial", "Client & Commercial",
    "Hosting, Domain & Email Management Agreement",
    "Who owns the domain and hosting accounts, renewals, backups, and access on exit.",
    "Client",
    "Covers the domain names, hosting, SSL certificates and business email records that LIT sets up or manages for the Client, so ownership and renewals are never in doubt.",
    ["Domains and hosting accounts are registered in the Client's name; LIT acts only as the technical manager.", "Renewal fees are paid by the Client at cost; LIT reminds the Client at least 30 days before expiry.", "On exit, LIT transfers all access within 7 business days and removes its own access."],
    "The Client owns its domain names, accounts and data at all times; LIT gains no rights in them."
  ),
  makeDef(
    "source-code-escrow", "LIT/34", "DIG-ESC", "client_commercial", "Client & Commercial",
    "Source Code Escrow Agreement (Optional)",
    "Optional deposit of source code with an agreed escrow so the Client can continue if LIT cannot.",
    "Client",
    "Optional arrangement for clients who license software from LIT rather than owning it, such as Health Care. LIT deposits the current source code and build instructions with an agreed independent escrow, to be released to the Client only on defined events.",
    ["LIT updates the deposit after each major release, at least every 6 months.", "Release events: LIT ceases business, or fails to fix a critical defect within 30 days of written notice.", "Escrow fees are paid by the Client unless agreed otherwise."],
    "Released code may be used only to run and maintain the Client's own installation; ownership stays with LIT."
  ),
  makeDef(
    "project-handover-certificate", "LIT/35", "DIG-HND", "client_commercial", "Client & Commercial",
    "Project Asset Handover Certificate",
    "Itemised record of everything handed over at the end of a project: code, accounts, credentials and documents.",
    "Client Authorized Signatory",
    "Records exactly which assets LIT handed over to the Client at the end of a project, so both sides have a clear, signed list.",
    ["Lists the code repository, hosting and domain accounts, admin logins, design files, and documentation handed over.", "Confirms that LIT has removed or handed over its own access as agreed.", "Lists any open-source licences that apply to the delivered system."],
    "Signing confirms the transfer of the bespoke deliverables to the Client under the governing agreement, subject to full payment."
  ),
  makeDef(
    "subcontractor-dpa", "LIT/36", "DIG-SDPA", "contractor_partner", "Contractors & Partners",
    "Subcontractor Data Processing Agreement",
    "Data protection terms for subcontractors who may see client personal data, under the DPDP Act 2023.",
    "Subcontractor",
    "Applies when a subcontractor helps LIT on a client project and may access personal data. It passes LIT's data protection duties under the DPDP Act, 2023 on to the subcontractor.",
    ["Process personal data only on LIT's written instructions and only for the project.", "No onward sharing or further subcontracting without LIT's written consent.", "Report any data breach to LIT within 24 hours and delete project data when the work ends."],
    "The subcontractor gains no rights in any personal or client data it handles."
  ),
  makeDef(
    "posh-acknowledgement", "LIT/37", "DIG-POSH", "staff_hr", "Full-Time Staff & HR",
    "Prevention of Sexual Harassment (POSH) Policy Acknowledgement",
    "Acknowledgement of LIT's policy under the Sexual Harassment of Women at Workplace Act, 2013, and how to raise a complaint.",
    "Team Member",
    "Confirms that the team member has read and will follow LIT's policy on preventing sexual harassment, made under the Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013.",
    ["Know what counts as sexual harassment, including online and in client settings.", "Know how to raise a complaint and that complaints are handled confidentially and without retaliation.", "Complete the POSH awareness session within 30 days of joining."],
    "This acknowledgement creates no IP obligations; it records policy awareness only."
  ),
  makeDef(
    "code-of-conduct-coi", "LIT/38", "DIG-COC", "staff_hr", "Full-Time Staff & HR",
    "Code of Conduct & Conflict of Interest Declaration",
    "Honest dealing with clients, gifts, side work and conflicts, with a yearly declaration.",
    "Team Member",
    "Sets the standards of conduct expected of everyone at LIT and asks each person to declare any conflict of interest, now and whenever one arises.",
    ["Never promise clients prices, discounts, timelines or features that are not approved in writing.", "Declare side work, investments or relationships that could conflict with LIT's interests.", "Do not accept gifts above ₹2,000 in value from clients or vendors without approval."],
    "Work created for LIT remains governed by the person's employment or contractor agreement."
  ),
  makeDef(
    "background-check-consent", "LIT/39", "DIG-BGV", "staff_hr", "Full-Time Staff & HR",
    "Background Verification Consent",
    "Consent under the DPDP Act 2023 to verify identity, education and past employment before joining.",
    "Candidate",
    "Records the candidate's consent for LIT to verify their identity, education and previous employment before an offer becomes final, under the Digital Personal Data Protection Act, 2023.",
    ["Checks are limited to identity, education, previous employment and, for finance roles, credit standing.", "Results are used only for this hiring decision and deleted within 6 months if the candidate does not join.", "The candidate may see and correct the information collected about them."],
    "No IP terms apply; this document covers consent for data processing only."
  ),
  // F. Added December 2026 (LIT/41 to LIT/42)
  makeDef(
    "software-licence-subscription", "LIT/41", "DIG-LIC", "client_commercial", "Client & Commercial",
    "Software Licence & Subscription Agreement",
    "Licence to use a LIT product (Health Care, Logic Voice, Groundline or Campus Drivers) on a subscription: users, renewals, data and exit.",
    "Client Authorized Signatory",
    "This Agreement licenses the Client to use the LIT product named in Schedule A on a subscription basis. LIT keeps ownership of the product and runs, updates and supports it; the Client pays the subscription and owns its own data.",
    ["Licence: non-exclusive and non-transferable, for the Client's own organisation and the number of users or locations in Schedule A.", "Subscription: billed monthly or yearly in advance and renewed automatically unless either party gives 30 days' written notice before renewal.", "The Client may not copy, resell, reverse-engineer or let third parties use the product.", "On exit, LIT exports the Client's data in a standard format within 15 business days and then deletes it, unless the law requires it to be kept.", "Optional source code escrow is available under a separate Source Code Escrow Agreement (LIT/34)."],
    "The product, its source code, updates and documentation remain the property of Logic Intelligence Technologies; the Client receives a licence to use them during the subscription. The Client owns all data it enters into the product."
  ),
  makeDef(
    "api-credits-terms", "LIT/42", "DIG-API", "client_commercial", "Client & Commercial",
    "Logic API & Prepaid Credits Terms",
    "Terms for developers using the Logic Super Intelligence API through the Logic Console: keys, prepaid credits, usage limits and acceptable use.",
    "Developer / Account Owner",
    "These Terms apply to use of the Logic Super Intelligence API and models (Logic Swift 1.0, Logic Core 1.0, Logic Prism 1.0, Logic Forge 1.0 and Logic Apex 1.0) through API keys created in the Logic Console, paid for by the account's plan allowance and prepaid credits.",
    ["API keys are secret: the account owner keeps them out of public code and is responsible for all use of its keys until a key is revoked.", "Usage is charged per million input and output tokens at the rates shown in the Logic Console when the call is made; the plan's API allowance is used first, then prepaid credits.", "Prepaid credits are paid through Cashfree Payments and are not refundable once used; unused credits are refunded only as set out in the published Refund Policy.", "Rate limits and model access depend on the plan. LIT may suspend keys that are abused, used for unlawful content, or used to build a competing model from LIT's outputs.", "AI outputs can be inaccurate; the account owner reviews outputs before relying on them and is responsible for how they are used."],
    "LIT keeps all rights in the API, models and Logic Console. Subject to these Terms, the account owner owns the outputs generated for it and may use them commercially."
  ),
  CSC_TECHNOLOGY_PARTNER_AGREEMENT,
];

/** Every agreement template. Kept under the original export name for existing imports. */
export const ALL_AGREEMENTS = ALL_30_AGREEMENTS;

export const ALL_30_AGREEMENTS_MAP: Record<string, ExtendedAgreementDefinition> = Object.fromEntries(
  ALL_30_AGREEMENTS.map((item) => [item.type, item])
);

export function getExtendedAgreement(type: string): ExtendedAgreementDefinition | undefined {
  return ALL_30_AGREEMENTS_MAP[type];
}

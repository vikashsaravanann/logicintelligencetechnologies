/**
 * 100% Digital Interactive Web Agreement Registry (Zero Static Agreement PDFs)
 * Preserves 100% of clauses, tables, checklists, SLAs, security rules, and signatory
 * schedules from LIT-01 through LIT-07 masters, plus Service Agreement, NDA, MoU, and DPA.
 */

import { COMPANY } from '@/config/company';

export type AgreementCategoryKey =
  | 'sow'
  | 'service_agreement'
  | 'commercial_proposal'
  | 'client_onboarding_guide'
  | 'technical_specification'
  | 'delivery_acceptance_report'
  | 'change_request'
  | 'maintenance_sla'
  | 'nda'
  | 'mou'
  | 'dpa'
  | 'custom';

export interface AgreementClauseTable {
  headers: string[];
  rows: string[][];
}

export interface AgreementClauseSection {
  id: string;
  number: string;
  title: string;
  body: string;
  bullets?: string[];
  table?: AgreementClauseTable;
  mandatoryAck?: boolean;
}

export interface DigitalAgreementTemplate {
  key: AgreementCategoryKey;
  code: string;
  referencePrefix: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  requiresElectronicSignature: boolean;
  legalFrameworks: string[];
  defaultClauses: AgreementClauseSection[];
}

export const DIGITAL_AGREEMENT_CATALOG: Record<AgreementCategoryKey, DigitalAgreementTemplate> = {
  sow: {
    key: 'sow',
    code: 'LIT/01',
    referencePrefix: 'DIG-SOW',
    title: 'Statement of Work & Service Agreement',
    eyebrow: 'LIT/01 · Binding Scope & Commercial Execution',
    subtitle: 'Full-scope engineering delivery agreement, milestone schedule, IP ownership, DPDP Act 2023 data handling, and electronic execution.',
    requiresElectronicSignature: true,
    legalFrameworks: ['Section 10A IT Act 2000', 'Indian Contract Act 1872', 'DPDP Act 2023', 'ESIGN / eIDAS'],
    defaultClauses: [
      {
        id: 'sow-01',
        number: '01',
        title: 'Parties, Definitions & Order of Precedence',
        body: `This Statement of Work & Service Agreement ("SOW") is executed between ${COMPANY.legalName} ("LIT", UDYAM: ${COMPANY.registration.msmeUdyamNumber}, ${COMPANY.address}) and the designated Client entity. Capitalized terms such as "Deliverables", "Acceptance Criteria", "Change Request", and "Confidential Information" carry binding contractual meaning throughout the engagement lifecycle.`,
        bullets: [
          `Service Provider: ${COMPANY.legalName} (${COMPANY.entityLabel})`,
          `Registered Location: ${COMPANY.address}`,
          `Primary Contact: ${COMPANY.founder.name}, ${COMPANY.founder.title} (${COMPANY.email} · ${COMPANY.phone})`,
          'Precedence: Executed Change Requests (LIT/06) -> This SOW (LIT/01) -> Approved Technical Specification (LIT/04) -> Commercial Proposal (LIT/02).',
        ],
      },
      {
        id: 'sow-02',
        number: '02',
        title: 'Project Scope, Included Modules & Explicit Exclusions',
        body: 'Engineering scope is strictly limited to the verified modules, integrations, and environments documented in the engagement Technical Specification. Unlisted third-party licenses, ad-hoc feature additions, or legacy migrations not explicitly itemized require an approved Change Request.',
        bullets: [
          'In-Scope: Architecture design, frontend/backend implementation, RLS database schema, automated testing, staging deployment, and production cutover.',
          'Out-of-Scope unless itemized: Third-party SaaS subscription fees, paid SMS/telephony carrier credits, and post-warranty custom feature expansion.',
        ],
      },
      {
        id: 'sow-03',
        number: '03',
        title: 'System Architecture, Environments & Security Baseline',
        body: 'All production workloads follow zero-trust engineering controls, server-side input validation, parameterized database queries, Row-Level Security (RLS), and segregated Development, Staging, and Production environments.',
      },
      {
        id: 'sow-04',
        number: '04',
        title: 'Delivery Schedule & Milestone Execution',
        body: 'Delivery proceeds through sequential verified phases: Discovery & Architecture -> Core Build -> Integration & Hardening -> UAT & Staging Review -> Production Handover.',
        table: {
          headers: ['Milestone', 'Deliverable Gate', 'Target Split', 'Sign-Off Trigger'],
          rows: [
            ['M1 · Kickoff & Architecture', 'Approved Proposal, Onboarding & Tech Spec', '40% Advance', 'Engagement Activation'],
            ['M2 · Staging & UAT Build', 'Feature-complete staging deployment + QA report', '30% Mid-Build', 'Staging Walkthrough'],
            ['M3 · Production Handover', 'Live cutover, credentials transfer & Delivery Report', '30% Final', 'Delivery Acceptance'],
          ],
        },
      },
      {
        id: 'sow-05',
        number: '05',
        title: '5-Step Deliverable Acceptance Workflow',
        body: 'Each milestone deliverable follows a structured five-step acceptance protocol:',
        bullets: [
          '1. Delivery Notification: LIT notifies Client upon staging or production release.',
          '2. Client Verification (5 Business Days): Client tests deliverables against agreed Acceptance Criteria.',
          '3. Issue Reporting: Any reproducible severity issue is logged in writing within the review window.',
          '4. Defect Resolution: LIT remediates verified in-scope defects and re-deploys for confirmation.',
          '5. Formal Acceptance: Electronic sign-off on Delivery & Acceptance Report (or deemed acceptance after 5 business days without written objection).',
        ],
      },
      {
        id: 'sow-06',
        number: '06',
        title: 'Change Management Protocol (LIT/06)',
        body: 'Any modification to scope, third-party APIs, architecture, or delivery dates must be raised in writing via a Digital Change Request (LIT/06). LIT assesses technical, schedule, and commercial impact before any out-of-scope work begins.',
      },
      {
        id: 'sow-07',
        number: '07',
        title: 'Commercial Terms, Invoicing & Payment',
        body: 'All amounts are payable online through Cashfree Payments against formal LIT Tax Invoices. A payment counts as received once Cashfree confirms it; LIT then issues the invoice and receipt automatically and releases the next milestone. Prices are exclusive of GST unless stated otherwise.',
      },
      {
        id: 'sow-08',
        number: '08',
        title: 'Intellectual Property Rights & Pre-Existing Tooling',
        body: 'Upon full settlement of applicable milestone invoices, 100% ownership of custom client-commissioned source code and project deliverables transfers to Client. LIT retains ownership of pre-existing reusable frameworks, utility libraries, and internal developer tooling.',
      },
      {
        id: 'sow-09',
        number: '09',
        title: 'Confidentiality & Non-Disclosure Obligations',
        body: 'Both parties agree to protect all proprietary source code, commercial pricing, system credentials, architecture blueprints, and customer records using strict least-privilege controls for a minimum of three (3) years post-engagement.',
      },
      {
        id: 'sow-10',
        number: '10',
        title: 'DPDP Act 2023 Data Handling & Third-Party Infrastructure',
        body: 'Personal data processed during engineering and hosting complies with the Digital Personal Data Protection Act, 2023 (India). Third-party infrastructure providers (Vercel, Supabase, DNS registrars, payment processors) are provisioned in Client-owned or Client-controlled accounts.',
      },
      {
        id: 'sow-11',
        number: '11',
        title: 'Defect Warranty, Liability Cap & Termination',
        body: 'LIT provides a 30-day post-handover defect warranty for reproducible bugs within the original agreed scope. Aggregate liability under this SOW is capped at total fees actually paid by Client under this SOW. Either party may terminate for uncured material breach upon 15 days written notice, with work completed to date settled pro-rata.',
        mandatoryAck: true,
      },
    ],
  },

  service_agreement: {
    key: 'service_agreement',
    code: 'LIT/MSA',
    referencePrefix: 'DIG-MSA',
    title: 'Master Service Agreement (Digital)',
    eyebrow: 'Binding Service Governance',
    subtitle: 'Umbrella legal governance for ongoing software engineering, AI automation, security compliance, and electronic contract execution.',
    requiresElectronicSignature: true,
    legalFrameworks: ['Section 10A IT Act 2000', 'Indian Contract Act 1872', 'DPDP Act 2023'],
    defaultClauses: [
      {
        id: 'msa-1',
        number: '01',
        title: 'Electronic Contract Execution',
        body: 'Affirmative digital confirmation, verified session email, UTC timestamp, and canonical SHA-256 hash stamp constitute valid binding electronic consent under Section 10A of the Information Technology Act, 2000.',
      },
      {
        id: 'msa-2',
        number: '02',
        title: 'Confidentiality, Credentials & Data Isolation',
        body: 'Both parties safeguard API keys, database secrets, proprietary codebases, and end-user PII using least-privilege RBAC and encrypted secret vaults.',
      },
      {
        id: 'msa-3',
        number: '03',
        title: 'Governing Law & Dispute Resolution',
        body: 'This Agreement is governed by the laws of India, with exclusive jurisdiction in Coimbatore, Tamil Nadu, following a 15-day good-faith executive resolution period.',
      },
    ],
  },

  commercial_proposal: {
    key: 'commercial_proposal',
    code: 'LIT/02',
    referencePrefix: 'DIG-PROP',
    title: 'Project Proposal & Commercial Quotation',
    eyebrow: 'LIT/02 · Digital Solution Proposal & Commercials',
    subtitle: 'Executive solution blueprint, technology stack, implementation roadmap, timeline, commercial investment, and milestone terms.',
    requiresElectronicSignature: true,
    legalFrameworks: ['Section 10A IT Act 2000', 'Commercial Offer Governance'],
    defaultClauses: [
      {
        id: 'prop-01',
        number: '01',
        title: 'Executive Summary & Business Objectives',
        body: 'Outlines the core business challenge, operational bottlenecks, measurable ROI targets, and the engineered solution architecture proposed by Logic Intelligence Technologies.',
      },
      {
        id: 'prop-02',
        number: '02',
        title: 'Proposed Deliverables & Functional Modules',
        body: 'All functional modules, administrative portals, automated workflows, and API integrations included in this proposal are itemized in the engagement Commercial Schedule.',
      },
      {
        id: 'prop-03',
        number: '03',
        title: 'Recommended Technology Stack',
        body: 'Engineered for reliability, low latency, and long-term maintainability:',
        table: {
          headers: ['Layer', 'Standard Stack', 'Engineering Purpose'],
          rows: [
            ['Frontend & SSR', 'Next.js App Router, React, TypeScript, Tailwind CSS', 'High-speed SSR, SEO, and responsive portal UX'],
            ['Backend & APIs', 'Next.js Route Handlers, Python FastAPI / Workers', 'Typed contracts, rate limiting, and async processing'],
            ['Database & Auth', 'Supabase PostgreSQL with Row-Level Security (RLS)', 'Strict tenant isolation and encrypted persistence'],
            ['Deployment & Edge', 'Vercel Global Edge + GitHub CI/CD', 'Zero-downtime releases and automated rollbacks'],
          ],
        },
      },
      {
        id: 'prop-04',
        number: '04',
        title: '5-Step Implementation Plan & 10-Week Reference Timeline',
        body: 'Execution follows Discovery -> Architecture -> Iterative Sprint Delivery -> QA & Security Audit -> Production Launch & Training.',
        bullets: [
          'Phase 1 (Weeks 1–2): Discovery, schema blueprint, and UX alignment.',
          'Phase 2 (Weeks 3–6): Core application modules, database RLS, and integrations.',
          'Phase 3 (Weeks 7–8): Automation, reporting, notifications, and admin tooling.',
          'Phase 4 (Week 9): End-to-end QA, security hardening, and Client UAT.',
          'Phase 5 (Week 10): Production deployment, domain cutover, and team handover.',
        ],
      },
      {
        id: 'prop-05',
        number: '05',
        title: 'Commercial Quotation, Validity & Next Steps',
        body: 'Pricing reflects fixed-scope engineering delivery with transparent milestone billing. Proposal validity is 15 calendar days from issuance unless extended in writing.',
        bullets: [
          'Step 1: Review and approve this Digital Proposal.',
          'Step 2: Execute Statement of Work (LIT/01).',
          'Step 3: Complete Client Onboarding Checklist (LIT/03).',
          'Step 4: Settle Phase 1 mobilization invoice to initiate Sprint 1.',
        ],
      },
    ],
  },

  client_onboarding_guide: {
    key: 'client_onboarding_guide',
    code: 'LIT/03',
    referencePrefix: 'DIG-ONB',
    title: 'Client Onboarding & Access Guide',
    eyebrow: 'LIT/03 · Kickoff & Zero-Trust Access Protocol',
    subtitle: 'Delegated access guidelines for GitHub, DNS, Supabase, Vercel, strict credential hygiene, and the 8-item onboarding checklist.',
    requiresElectronicSignature: false,
    legalFrameworks: ['Operational Kickoff & Security Protocol'],
    defaultClauses: [
      {
        id: 'onb-01',
        number: '01',
        title: 'Security Notice & Zero-Trust Credential Policy',
        body: 'Never share raw passwords, root banking logins, or production API keys over WhatsApp, email body, or plain-text chat. All credentials must be provisioned via role-based delegated access or encrypted secret vaults.',
      },
      {
        id: 'onb-02',
        number: '02',
        title: 'Delegated Platform Access Matrix',
        body: 'Client grants scoped collaborator/developer permissions across required platforms while retaining primary billing and owner authority:',
        table: {
          headers: ['Platform', 'Recommended Access Level', 'Owner Retained By'],
          rows: [
            ['GitHub Organization', 'Collaborator / Maintainer on project repo', 'Client Organization'],
            ['DNS Registrar (Cloudflare / GoDaddy)', 'Technical DNS Manager or scoped API token', 'Client Account'],
            ['Supabase Project', 'Developer / Admin seat via org invite', 'Client Organization'],
            ['Vercel Team', 'Developer / Deployment seat via team invite', 'Client Team'],
          ],
        },
      },
      {
        id: 'onb-03',
        number: '03',
        title: 'Communication Channels & 5-Step Delivery Cadence',
        body: `Primary engineering coordination runs via verified email (${COMPANY.email}) and designated project portal milestones, supported by ${COMPANY.phone} during business hours (Mon–Sat, 10:00–19:00 IST).`,
      },
      {
        id: 'onb-04',
        number: '04',
        title: '8-Item Client Onboarding Checklist',
        body: 'Confirm readiness across all onboarding prerequisites prior to Sprint 1 kickoff:',
        bullets: [
          '1. Signed SOW (LIT/01) and mobilization payment verified.',
          '2. Authorized Client technical & commercial points of contact nominated.',
          '3. Official brand assets, logo vectors, and domain details provided.',
          '4. GitHub repository access provisioned.',
          '5. DNS / domain registrar access or CNAME/TXT verification contact ready.',
          '6. Cloud / Supabase / Vercel workspace invites sent.',
          '7. Required third-party API keys (WhatsApp, SMTP, Payment Gateway, AI) staged in vault.',
          '8. Kickoff call scheduled and staging review cadence confirmed.',
        ],
      },
    ],
  },

  technical_specification: {
    key: 'technical_specification',
    code: 'LIT/04',
    referencePrefix: 'DIG-TECH',
    title: 'Project Scope & Technical Specification',
    eyebrow: 'LIT/04 · System & Security Architecture Blueprint',
    subtitle: 'Business & functional requirements, frontend/backend/database RLS architecture, 4 environments, REST APIs, and 5 testing levels.',
    requiresElectronicSignature: true,
    legalFrameworks: ['Technical Architecture Baseline Sign-Off'],
    defaultClauses: [
      {
        id: 'tech-01',
        number: '01',
        title: 'Business, Functional & Non-Functional Requirements',
        body: 'Defines core user journeys, role permissions (Public, Authenticated Client, Admin), latency targets (<300ms p95 API responses), availability, and audit logging requirements.',
      },
      {
        id: 'tech-02',
        number: '02',
        title: 'Frontend, Backend, Database RLS & External Integrations',
        body: 'All database tables containing tenant or personal records enforce PostgreSQL Row-Level Security (RLS) with explicit service-role isolation on server-only routes.',
      },
      {
        id: 'tech-03',
        number: '03',
        title: 'Environment Topology & CI/CD Pipeline',
        body: 'Code progresses strictly through Local -> Preview/Development -> Staging -> Production with automated TypeScript checks, linting, security contract tests, and environment-specific secrets.',
        table: {
          headers: ['Environment', 'Purpose', 'Deployment Trigger'],
          rows: [
            ['Local', 'Isolated feature development & unit testing', 'Developer workstation'],
            ['Preview', 'PR verification & isolated UI review', 'Pull Request open/sync'],
            ['Staging', 'Pre-production integration & Client UAT', 'Merge to staging / pre-release'],
            ['Production', 'Live customer traffic with hardened CSP & monitoring', 'Verified main branch release'],
          ],
        },
      },
      {
        id: 'tech-04',
        number: '04',
        title: '5-Level Quality Assurance & Security Verification',
        body: 'Every production release passes five verification tiers prior to handover:',
        bullets: [
          '1. Static Analysis & Type Safety (`tsc --noEmit`, ESLint).',
          '2. Unit & Domain Logic Tests (pricing, hashing, currency, parsers).',
          '3. Integration & API Route Contract Tests.',
          '4. Security & Hardening Tests (auth guards, rate limiting, XSS/CSRF/CSP, secret hygiene).',
          '5. End-to-End Smoke & Live Production Verification.',
        ],
      },
    ],
  },

  delivery_acceptance_report: {
    key: 'delivery_acceptance_report',
    code: 'LIT/05',
    referencePrefix: 'DIG-DEL',
    title: 'Project Delivery & Acceptance Report',
    eyebrow: 'LIT/05 · Formal Milestone Sign-Off & Handover',
    subtitle: 'Delivered components verification (PASS/PENDING/FAIL/N/A), security & integration checks, ownership transfer, and final acceptance.',
    requiresElectronicSignature: true,
    legalFrameworks: ['Formal Deliverable Acceptance Record', 'Section 10A IT Act 2000'],
    defaultClauses: [
      {
        id: 'del-01',
        number: '01',
        title: 'Delivered Components Verification Matrix',
        body: 'Summarizes component verification status across frontend modules, backend APIs, database migrations, payment/notification pipelines, and admin workflows (Status Legend: PASS · PENDING · FAIL · N/A).',
      },
      {
        id: 'del-02',
        number: '02',
        title: 'Deployment, Integration, Testing & Security Verification (5 Checks)',
        body: 'Confirms production build health, environment secrets isolation, RLS enforcement, webhook/cron verification, and live HTTPS smoke checks.',
      },
      {
        id: 'del-03',
        number: '03',
        title: 'Ownership Transfer, Documentation & Support Transition',
        body: 'Confirms repository, hosting, domain, and administrative ownership resides cleanly with Client, initiates the 30-day defect warranty window, and activates optional Maintenance & Support (LIT/07).',
      },
      {
        id: 'del-04',
        number: '04',
        title: 'Formal Acceptance Selection',
        body: 'By signing below, Client certifies formal acceptance of the delivered milestone/project as production-ready (subject only to any mutually logged minor items, if noted in writing).',
        mandatoryAck: true,
      },
    ],
  },

  change_request: {
    key: 'change_request',
    code: 'LIT/06',
    referencePrefix: 'DIG-CR',
    title: 'Change Request & Additional Work Order',
    eyebrow: 'LIT/06 · Controlled SOW Baseline Addendum',
    subtitle: '5-step change lifecycle (Requested -> Assessed -> Approved -> Scheduled -> Delivered), impact matrix across stack/schedule/commercials, and binding sign-off.',
    requiresElectronicSignature: true,
    legalFrameworks: ['SOW Baseline Addendum', 'Section 10A IT Act 2000'],
    defaultClauses: [
      {
        id: 'cr-01',
        number: '01',
        title: 'Original SOW Baseline & Requested Change Summary',
        body: 'Identifies the parent SOW reference, exact modification requested, business rationale, and priority classification.',
      },
      {
        id: 'cr-02',
        number: '02',
        title: 'Cross-Stack Technical Impact Assessment',
        body: 'Evaluates engineering impact across all architectural layers:',
        table: {
          headers: ['Area', 'Assessment Scope', 'Status'],
          rows: [
            ['Frontend', 'UI components, routes, validation & accessibility', 'Assessed per CR'],
            ['Backend / APIs', 'New endpoints, auth guards, cron/webhook changes', 'Assessed per CR'],
            ['Database', 'Schema migrations, indexes & RLS policy updates', 'Assessed per CR'],
            ['Integrations & QA', 'Third-party connectors, regression & security tests', 'Assessed per CR'],
          ],
        },
      },
      {
        id: 'cr-03',
        number: '03',
        title: 'Schedule, Commercial Impact & New Deliverables',
        body: 'Details revised milestone dates, net fee adjustment (excluding applicable taxes), new deliverable acceptance criteria (CR-D-01, CR-D-02), and confirms all other parent SOW terms remain unchanged.',
      },
    ],
  },

  maintenance_sla: {
    key: 'maintenance_sla',
    code: 'LIT/07',
    referencePrefix: 'DIG-SLA',
    title: 'Maintenance & Support Agreement',
    eyebrow: 'LIT/07 · Post-Launch SLA, Uptime & Patch Governance',
    subtitle: 'Included/excluded support services, S1–S4 Severity Matrix, response targets, maintenance windows, backup cadence, and renewal terms.',
    requiresElectronicSignature: true,
    legalFrameworks: ['Service Level Agreement', 'Section 10A IT Act 2000'],
    defaultClauses: [
      {
        id: 'sla-01',
        number: '01',
        title: 'Covered Systems, Included & Excluded Services',
        body: 'Covers production uptime monitoring, security patches, dependency updates, bug remediation, and scheduled database backup checks. Major net-new feature builds are scoped separately via Change Request (LIT/06).',
      },
      {
        id: 'sla-02',
        number: '02',
        title: 'Severity Classification & Response SLA Matrix (S1–S4)',
        body: `Support requests are triaged via ${COMPANY.supportEmail} and classified into four binding response tiers:`,
        table: {
          headers: ['Severity', 'Definition', 'Initial Response Target', 'Resolution Focus'],
          rows: [
            ['S1 · Critical', 'Production outage, data-loss risk, or auth failure', 'Within 2 Hours', 'Immediate hotfix / rollback'],
            ['S2 · High', 'Major workflow degraded; workaround available', 'Within 4 Business Hours', 'Priority patch within 1 business day'],
            ['S3 · Medium', 'Non-blocking bug or minor UI/integration defect', 'Within 1 Business Day', 'Scheduled in next sprint patch'],
            ['S4 · Low', 'General question, configuration guidance, cosmetic tweak', 'Within 2 Business Days', 'Planned maintenance window'],
          ],
        },
      },
      {
        id: 'sla-03',
        number: '03',
        title: 'Maintenance Windows, Backups & Infrastructure Ownership',
        body: 'Routine dependency patches and database maintenance run during low-traffic IST windows with advance notice. Third-party cloud hosting, domain, and API usage charges remain billed directly to Client accounts.',
      },
      {
        id: 'sla-04',
        number: '04',
        title: 'Retainer Charges, Term, Renewal & Cancellation',
        body: 'Support retainers renew monthly/quarterly as elected in the commercial schedule and may be cancelled by either party with 30 days written notice prior to the next billing cycle.',
      },
    ],
  },

  nda: {
    key: 'nda',
    code: 'LIT/NDA',
    referencePrefix: 'DIG-NDA',
    title: 'Mutual Non-Disclosure Agreement',
    eyebrow: 'Confidentiality & Trade Secret Shield',
    subtitle: 'Protects proprietary architectures, source code, business plans, pricing, and client datasets during discovery and delivery.',
    requiresElectronicSignature: true,
    legalFrameworks: ['Indian Contract Act 1872', 'Section 10A IT Act 2000'],
    defaultClauses: [
      {
        id: 'nda-01',
        number: '01',
        title: 'Confidential Information Definition',
        body: 'Includes source code, architectural specifications, pricing schedules, credentials, customer lists, and non-public strategic roadmaps shared verbally, electronically, or in writing.',
      },
      {
        id: 'nda-02',
        number: '02',
        title: 'Non-Use, Non-Disclosure & Return/Destruction',
        body: 'Receiving Party shall use Confidential Information solely to evaluate or execute the Engagement and shall promptly return or securely destroy all copies upon written request.',
      },
    ],
  },

  mou: {
    key: 'mou',
    code: 'LIT/MoU',
    referencePrefix: 'DIG-MOU',
    title: 'Memorandum of Understanding (Digital)',
    eyebrow: 'Strategic Partnership Alignment',
    subtitle: 'Records shared strategic goals, pilot boundaries, and non-binding/binding collaboration terms.',
    requiresElectronicSignature: true,
    legalFrameworks: ['Partnership Alignment Record'],
    defaultClauses: [
      {
        id: 'mou-01',
        number: '01',
        title: 'Purpose & Joint Collaboration Scope',
        body: 'Establishes cooperative engineering, pilot evaluation, and commercial intent between both organizations ahead of formal SOW execution.',
      },
    ],
  },

  dpa: {
    key: 'dpa',
    code: 'LIT/DPA',
    referencePrefix: 'DIG-DPA',
    title: 'Data Processing Addendum (Digital)',
    eyebrow: 'DPDP Act 2023 & GDPR-Aligned Safeguards',
    subtitle: 'Governs personal data processing, sub-processor transparency, breach notification, and retention limits.',
    requiresElectronicSignature: true,
    legalFrameworks: ['DPDP Act 2023 (India)', 'GDPR Art. 28 Aligned'],
    defaultClauses: [
      {
        id: 'dpa-01',
        number: '01',
        title: 'Purpose Limitation, Sub-Processors & Breach Notification',
        body: 'Processor acts strictly on documented Controller instructions, maintains vetted sub-processor records (Vercel, Supabase), and notifies Controller within 48 hours of any confirmed personal data incident.',
      },
    ],
  },

  custom: {
    key: 'custom',
    code: 'LIT/CUSTOM',
    referencePrefix: 'DIG-AGR',
    title: 'Custom Digital Agreement',
    eyebrow: 'Bespoke Interactive Contract',
    subtitle: 'Tamper-evident digital agreement with canonical SHA-256 verification and browser Save-as-PDF.',
    requiresElectronicSignature: true,
    legalFrameworks: ['Section 10A IT Act 2000'],
    defaultClauses: [],
  },
};

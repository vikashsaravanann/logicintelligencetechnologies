export type JobTierKey = "co_founder" | "executive" | "directors" | "managers" | "staff";

export interface RoleQuestion {
  key: string;
  label: string;
  placeholder: string;
}

export interface OpenLeadershipRole {
  id: string;
  title: string;
  tier: JobTierKey;
  tierLabel: string;
  reportsTo: string;
  location: string;
  compensation: string;
  equityOrTrack: string;
  recommendedAgreementType: string;
  summary: string;
  deliverables: string[];
  questions: [RoleQuestion, RoleQuestion];
  /** Full role brief shown before the application form. */
  brief?: RoleBrief;
}

export interface RoleBrief {
  mission: string;
  responsibilities: string[];
  focusAreas: string[];
  owns: string[];
  mustNot: string[];
  operating: string[];
}

export interface JobCategory {
  key: JobTierKey;
  /** URL segment used by /jobs/category/[slug]. */
  slug: string;
  label: string;
  /** One short line shown on the category card. */
  blurb: string;
}

/** The 5 hiring categories, in display order (3 + 2 grid on /jobs). */
export const JOB_CATEGORIES: JobCategory[] = [
  { key: "co_founder", slug: "co-founder", label: "Co-Founder", blurb: "Build Logic Intelligence Technologies alongside the founder, with an equity commitment." },
  { key: "executive", slug: "executive-leadership", label: "Executive Leadership", blurb: "Own a whole function: technology, operations, finance, revenue, AI or marketing." },
  { key: "directors", slug: "directors-and-heads", label: "Directors & Heads", blurb: "Lead a department and the people in it, from engineering to people operations." },
  { key: "managers", slug: "managers-and-leads", label: "Managers & Leads", blurb: "Run teams and client accounts day to day, and keep delivery on track." },
  { key: "staff", slug: "engineering-and-staff", label: "Engineering & Staff", blurb: "Design, build, test and sell the software our clients use every day." },
];

export function getJobCategory(slugOrKey: string): JobCategory | undefined {
  return JOB_CATEGORIES.find((c) => c.slug === slugOrKey || c.key === slugOrKey);
}

/** Hiring arrangement shared by every role. */
export const ROLE_WORK_MODE = "Hybrid";
export const ROLE_LOCATION_NOTE = "Open to applicants across India and worldwide";

export const OPEN_ROLES: OpenLeadershipRole[] = [
  // CO-FOUNDER (1) + EXECUTIVE LEADERSHIP (6) — Founder & CEO is Vikash Saravanan (Filled)
  {
    id: "co-founder",
    title: "Co-Founder (Product & Engineering)",
    tier: "co_founder",
    tierLabel: "Co-Founder",
    reportsTo: "Partner with Founder & CEO",
    location: "Hybrid",
    compensation: "Revenue share + equity on incorporation",
    equityOrTrack: "Equity granted on incorporation; 4-year vesting, 1-year cliff",
    recommendedAgreementType: "co-founder-agreement",
    summary: "Co-own technical execution, core SaaS architecture, and enterprise delivery alongside Vikash Saravanan.",
    deliverables: ["Ship multi-tenant SaaS & AI systems", "Co-lead engineering standards", "90-day trial milestones"],
    brief: {
      "mission": "Build LIT into a product-and-services company with the founder, owning how we design and ship software.",
      "responsibilities": [
        "Co-lead product and engineering decisions",
        "Ship multi-tenant SaaS and AI systems to production",
        "Hire and mentor the first engineering team"
      ],
      "focusAreas": [
        "Product strategy",
        "Engineering culture",
        "Delivery quality"
      ],
      "owns": [
        "Product and engineering roadmap",
        "Technical hiring bar",
        "Release quality for flagship products"
      ],
      "mustNot": [
        "Commit company equity, funds or contracts without the CEO's written approval",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Weekly 1:1 with the Founder & CEO and a written weekly update",
        "Owns a quarterly plan with measurable targets",
        "Works in a dedicated Staff Workspace with only the tools this role needs"
      ]
    },
    questions: [
      { key: "shipped_systems", label: "Production systems you built end-to-end *", placeholder: "Links, stack, scale, and your exact ownership..." },
      { key: "ninety_day_plan", label: "Your first 90 days as Co-Founder *", placeholder: "What would you ship and stabilize in 90 days?" },
    ],
  },
  {
    id: "cto",
    title: "Chief Technology Officer (CTO)",
    tier: "executive",
    tierLabel: "Executive Leadership",
    reportsTo: "Founder & CEO",
    location: "Hybrid",
    compensation: "Revenue-backed pay + equity on incorporation",
    equityOrTrack: "Equity granted on incorporation; 4-year vesting, 1-year cliff",
    recommendedAgreementType: "c-suite-employment-agreement",
    summary: "Own the platform: architecture, infrastructure, security, code quality and release reliability across every client and product build.",
    deliverables: ["Architecture & security governance", "Engineering standards and code review", "Zero-downtime releases"],
    brief: {
      "mission": "Keep every LIT platform secure, fast and reliable, and make the engineering team faster every quarter.",
      "responsibilities": [
        "Own system architecture, cloud infrastructure and database design",
        "Set code review, testing and release standards",
        "Lead security: Row-Level Security, secrets, access reviews and incident response"
      ],
      "focusAreas": [
        "Next.js, TypeScript and Python services",
        "Supabase/PostgreSQL and RLS",
        "CI/CD, uptime and cost"
      ],
      "owns": [
        "Architecture decisions and technical debt plan",
        "Production uptime and incident process",
        "Engineering standards documentation"
      ],
      "mustNot": [
        "Own AI model strategy — that belongs to the Chief AI Officer",
        "Deploy to production without review and a rollback plan",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Weekly 1:1 with the Founder & CEO and a written weekly update",
        "Owns a quarterly plan with measurable targets",
        "Works in a dedicated Staff Workspace with only the tools this role needs"
      ]
    },
    questions: [
      { key: "arch_ownership", label: "Largest architecture & security boundary you owned *", placeholder: "Databases, RLS, APIs, cloud, uptime..." },
      { key: "ai_stack", label: "Your approach to deterministic AI & LLM guardrails *", placeholder: "How you prevent hallucinations and latency spikes..." },
    ],
  },
  {
    id: "coo",
    title: "Chief Operating Officer (COO)",
    tier: "executive",
    tierLabel: "Executive Leadership",
    reportsTo: "Founder & CEO",
    location: "Hybrid",
    compensation: "Revenue-backed pay + equity on incorporation",
    equityOrTrack: "Equity granted on incorporation; 4-year vesting, 1-year cliff",
    recommendedAgreementType: "c-suite-employment-agreement",
    summary: "Run daily company operations, delivery SLAs, client onboarding pipelines, HR loops, and vendor compliance.",
    deliverables: ["Standardize 6-stage client delivery", "Own hiring & onboarding ops", "Keep delivery on schedule"],
    brief: {
      "mission": "Run LIT's day-to-day operations so every project is delivered on time and every client is looked after.",
      "responsibilities": [
        "Run delivery operations across all client engagements",
        "Own client success, support SLAs and escalations",
        "Build processes, checklists and staffing plans"
      ],
      "focusAreas": [
        "Delivery timelines",
        "Client onboarding and support",
        "Operational processes"
      ],
      "owns": [
        "Engagement delivery dashboard",
        "Support SLA and escalation process",
        "Operating procedures"
      ],
      "mustNot": [
        "Change contract terms or pricing without the CEO",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Weekly 1:1 with the Founder & CEO and a written weekly update",
        "Owns a quarterly plan with measurable targets",
        "Works in a dedicated Staff Workspace with only the tools this role needs"
      ]
    },
    questions: [
      { key: "ops_scale", label: "Operations or agency delivery teams you scaled *", placeholder: "Team size, processes, SLA turnaround..." },
      { key: "bottleneck_fix", label: "How you eliminate client-to-engineering handoff delays *", placeholder: "Your operating cadence and tooling..." },
    ],
  },
  {
    id: "cfo",
    title: "Chief Financial Officer (CFO)",
    tier: "executive",
    tierLabel: "Executive Leadership",
    reportsTo: "Founder & CEO",
    location: "Hybrid",
    compensation: "Retainer / Revenue-backed",
    equityOrTrack: "Executive / Fractional Track",
    recommendedAgreementType: "c-suite-employment-agreement",
    summary: "Own financial modeling, integer billing integrity, GST/statutory compliance, cloud/AI unit economics, and cash runway.",
    deliverables: ["GST, TDS & audit readiness", "LTV/CAC & cloud cost governance", "Monthly financial close"],
    brief: {
      "mission": "Keep LIT financially healthy, compliant and ready to grow.",
      "responsibilities": [
        "Own cash flow, budgets and monthly accounts",
        "Run invoicing, payment reconciliation and tax compliance (GST once registered)",
        "Prepare investor and board reporting"
      ],
      "focusAreas": [
        "Cash flow and runway",
        "Compliance and audits",
        "Pricing margins"
      ],
      "owns": [
        "Monthly financial statements",
        "Budget and runway model",
        "Payment reconciliation and online settlement"
      ],
      "mustNot": [
        "Move company money without dual approval",
        "Change published prices without CEO sign-off",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Weekly 1:1 with the Founder & CEO and a written weekly update",
        "Owns a quarterly plan with measurable targets",
        "Works in a dedicated Staff Workspace with only the tools this role needs"
      ]
    },
    questions: [
      { key: "finance_exp", label: "SaaS / IT services finance & GST experience *", placeholder: "Compliance, pricing models, unit economics..." },
      { key: "cash_controls", label: "How you track cloud/AI token margins per client *", placeholder: "Your ledger and forecasting approach..." },
    ],
  },
  {
    id: "cbo",
    title: "Chief Business Officer (CBO / CRO)",
    tier: "executive",
    tierLabel: "Executive Leadership",
    reportsTo: "Founder & CEO",
    location: "Hybrid",
    compensation: "Commission + Base on Revenue",
    equityOrTrack: "Equity granted on incorporation; 4-year vesting, 1-year cliff",
    recommendedAgreementType: "c-suite-employment-agreement",
    summary: "Drive B2B enterprise pipeline, strategic partnerships, Discovery calls, and commercial conversion without discounting.",
    deliverables: ["Build qualified B2B pipeline", "Close SaaS, AI & Web retainers", "Protect published pricing floors"],
    brief: {
      "mission": "Grow LIT's revenue with the right clients at healthy margins.",
      "responsibilities": [
        "Own sales pipeline, partnerships and revenue targets",
        "Lead large deals and proposals",
        "Build partnerships with communities, colleges and companies"
      ],
      "focusAreas": [
        "B2B sales",
        "Partnerships",
        "Proposal quality"
      ],
      "owns": [
        "Revenue target and pipeline",
        "Partnership agreements (with CEO approval)",
        "Sales playbook"
      ],
      "mustNot": [
        "Offer discounts, free work or free demos",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Weekly 1:1 with the Founder & CEO and a written weekly update",
        "Owns a quarterly plan with measurable targets",
        "Works in a dedicated Staff Workspace with only the tools this role needs"
      ]
    },
    questions: [
      { key: "deals_closed", label: "B2B software / agency deals you personally closed *", placeholder: "Deal sizes, sales cycle, industries..." },
      { key: "gtm_plan", label: "How you will generate 20+ qualified B2B leads/month *", placeholder: "Outbound, partnerships, LinkedIn/WhatsApp..." },
    ],
  },
  {
    id: "caio",
    title: "Chief AI Officer (CAIO)",
    tier: "executive",
    tierLabel: "Executive Leadership",
    reportsTo: "Founder & CEO",
    location: "Hybrid",
    compensation: "Revenue-backed pay + equity on incorporation",
    equityOrTrack: "Equity granted on incorporation; 4-year vesting, 1-year cliff",
    recommendedAgreementType: "c-suite-employment-agreement",
    summary: "Own LIT's AI strategy: AI agents, voice agents, RAG, model choice, evaluation, safety guardrails and AI cost per client.",
    deliverables: ["AI agent & voice roadmap", "Evaluation and guardrail standards", "AI cost and latency control"],
    brief: {
      "mission": "Make LIT's AI agents and voice agents accurate, safe and affordable for every client.",
      "responsibilities": [
        "Set the AI roadmap for AI agents, chatbots and voice agents",
        "Define evaluation tests and guardrails before any AI goes live",
        "Choose models and control AI cost and latency per client"
      ],
      "focusAreas": [
        "RAG and grounding on client content",
        "Agent evaluation and safety",
        "Voice agents and multilingual AI"
      ],
      "owns": [
        "AI evaluation suite and release gate",
        "Model and vendor choices",
        "AI cost per client report"
      ],
      "mustNot": [
        "Own general infrastructure or non-AI architecture — that belongs to the CTO",
        "Launch an AI agent without passing the evaluation suite and human-handoff check",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Weekly 1:1 with the Founder & CEO and a written weekly update",
        "Owns a quarterly plan with measurable targets",
        "Works in a dedicated Staff Workspace with only the tools this role needs"
      ]
    },
    questions: [
      { key: "ai_shipped", label: "AI agents or LLM features you shipped to real users *", placeholder: "Use case, models, evaluation method, results..." },
      { key: "ai_safety", label: "How you stop an AI agent from giving wrong or unsafe answers *", placeholder: "Grounding, evals, human handoff, monitoring..." },
    ],
  },
  {
    id: "cmo",
    title: "Chief Marketing Officer (CMO)",
    tier: "executive",
    tierLabel: "Executive Leadership",
    reportsTo: "Founder & CEO",
    location: "Hybrid",
    compensation: "Performance + Retainer",
    equityOrTrack: "Equity granted on incorporation; 4-year vesting, 1-year cliff",
    recommendedAgreementType: "c-suite-employment-agreement",
    summary: "Lead brand positioning, SEO/AEO/GEO authority, paid acquisition, and social distribution across India & global markets.",
    deliverables: ["Own inbound organic & ad ROI", "Direct Instagram, LinkedIn & YouTube", "Publish technical case studies"],
    brief: {
      "mission": "Make LIT the first name businesses think of for AI and software in our markets.",
      "responsibilities": [
        "Own brand, positioning and marketing plan",
        "Run content, SEO, social and campaigns",
        "Measure lead quality and cost per lead"
      ],
      "focusAreas": [
        "Brand and messaging",
        "Content and SEO",
        "Demand generation"
      ],
      "owns": [
        "Marketing plan and budget",
        "Brand guidelines",
        "Lead-source reporting"
      ],
      "mustNot": [
        "Publish claims, metrics or client names that are not verified and approved",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Weekly 1:1 with the Founder & CEO and a written weekly update",
        "Owns a quarterly plan with measurable targets",
        "Works in a dedicated Staff Workspace with only the tools this role needs"
      ]
    },
    questions: [
      { key: "growth_wins", label: "B2B SaaS or agency growth campaigns you led *", placeholder: "Channels, CAC, organic traffic, leads..." },
      { key: "brand_strategy", label: "How you position an AI engineering brand to win enterprise trust *", placeholder: "Content, social proof, search..." },
    ],
  },

  // TIER 2: DIRECTORS & HEADS (6)
  {
    id: "director-engineering",
    title: "Director of Engineering",
    tier: "directors",
    tierLabel: "Director / Head",
    reportsTo: "CTO / CEO",
    location: "Hybrid",
    compensation: "Competitive + Milestone Bonus",
    equityOrTrack: "Eligible for equity once the company is incorporated",
    recommendedAgreementType: "executive-loi-trial",
    summary: "Lead full-stack engineering squads, code reviews, CI/CD gates, and on-time production releases.",
    deliverables: ["Enforce TypeScript & test gates", "Eliminate scope creep in sprints", "Mentor full-stack engineers"],
    brief: {
      "mission": "Deliver client projects with high quality, on time, through a strong engineering team.",
      "responsibilities": [
        "Plan engineering capacity across projects",
        "Run code reviews and technical standards",
        "Grow engineering managers and engineers"
      ],
      "focusAreas": [
        "Delivery quality",
        "Team growth",
        "Technical standards"
      ],
      "owns": [
        "Engineering delivery schedule",
        "Code review standards",
        "Engineer performance reviews"
      ],
      "mustNot": [
        "Skip testing or review to hit a date",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Reports weekly in writing to the role named above",
        "Turns company goals into a monthly plan for their function",
        "Works in a role-specific Staff Workspace; no admin console access"
      ]
    },
    questions: [
      { key: "team_lead", label: "Engineering teams & production deploys you led *", placeholder: "Stack, team size, CI/CD workflow..." },
      { key: "code_quality", label: "How you enforce clean code & zero regressions *", placeholder: "Testing, PR reviews, architecture..." },
    ],
  },
  {
    id: "head-ai-automation",
    title: "Head of AI & Automation",
    tier: "directors",
    tierLabel: "Director / Head",
    reportsTo: "Chief AI Officer",
    location: "Hybrid",
    compensation: "Competitive pay + equity on incorporation",
    equityOrTrack: "Eligible for equity once the company is incorporated",
    recommendedAgreementType: "executive-loi-trial",
    summary: "Architect omnichannel AI agents (WhatsApp, IG, Telegram, FB, Discord), RAG pipelines, and Logic Voice R&D.",
    deliverables: ["Ship retrieval-grounded agents", "Maintain golden-set evals", "Sub-400ms voice/chat latency"],
    brief: {
      "mission": "Build and ship the AI agents, chatbots and automations clients buy from LIT.",
      "responsibilities": [
        "Lead the AI engineering team",
        "Build agents for WhatsApp, Instagram, Messenger, Telegram, Discord and web",
        "Run evaluations before every AI release"
      ],
      "focusAreas": [
        "AI agents and chatbots",
        "Automation workflows",
        "Evaluation"
      ],
      "owns": [
        "AI delivery for client projects",
        "Agent templates and playbooks",
        "Evaluation results"
      ],
      "mustNot": [
        "Connect an AI agent to client systems without written client approval",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Reports weekly in writing to the role named above",
        "Turns company goals into a monthly plan for their function",
        "Works in a role-specific Staff Workspace; no admin console access"
      ]
    },
    questions: [
      { key: "rag_agents", label: "Production AI agents or RAG pipelines you built *", placeholder: "Vector DBs, tool calling, guardrails..." },
      { key: "eval_method", label: "How you test and prevent LLM hallucinations *", placeholder: "Eval datasets, schema validation..." },
    ],
  },
  {
    id: "director-product",
    title: "Director of Product",
    tier: "directors",
    tierLabel: "Director / Head",
    reportsTo: "Founder & CEO",
    location: "Hybrid",
    compensation: "Competitive pay + equity on incorporation",
    equityOrTrack: "Eligible for equity once the company is incorporated",
    recommendedAgreementType: "executive-loi-trial",
    summary: "Own product roadmaps for Logic Voice, Health Care, and client SaaS builds from discovery to launch.",
    deliverables: ["Write crisp technical PRDs", "Run user discovery & prototypes", "Align UX with business ROI"],
    brief: {
      "mission": "Make sure LIT builds the right things, in the right order, for clients and our own products.",
      "responsibilities": [
        "Own product roadmaps for Logic Voice, Groundline, Health Care and other products",
        "Turn client needs into clear specifications",
        "Lead design and product management"
      ],
      "focusAreas": [
        "Roadmaps",
        "Specifications",
        "User research"
      ],
      "owns": [
        "Product roadmap",
        "Specification templates",
        "Release notes"
      ],
      "mustNot": [
        "Promise features or dates to clients without an approved plan",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Reports weekly in writing to the role named above",
        "Turns company goals into a monthly plan for their function",
        "Works in a role-specific Staff Workspace; no admin console access"
      ]
    },
    questions: [
      { key: "prd_ship", label: "SaaS or AI products you took from 0 to 1 *", placeholder: "User problem, architecture, adoption..." },
      { key: "prioritization", label: "How you balance client requests vs. core roadmap *", placeholder: "Your prioritization framework..." },
    ],
  },
  {
    id: "director-growth",
    title: "Director of Growth & Demand Generation",
    tier: "directors",
    tierLabel: "Director / Head",
    reportsTo: "CBO / CMO",
    location: "Hybrid",
    compensation: "Base + Performance Bonus",
    equityOrTrack: "Performance Track",
    recommendedAgreementType: "executive-loi-trial",
    summary: "Scale qualified inbound pipeline across Google Ads, Meta, LinkedIn, SEO/AEO, and outbound sequences.",
    deliverables: ["Manage paid ROAS & lead quality", "Build repeatable outbound funnels", "Weekly pipeline reporting"],
    brief: {
      "mission": "Bring in a steady flow of qualified enquiries and consultations.",
      "responsibilities": [
        "Plan and run growth experiments",
        "Own the website conversion funnel",
        "Report on lead volume and quality"
      ],
      "focusAreas": [
        "Funnel conversion",
        "Paid and organic channels",
        "Analytics"
      ],
      "owns": [
        "Growth plan and experiments",
        "Conversion reporting",
        "Channel budgets (approved)"
      ],
      "mustNot": [
        "Buy lead lists or send unsolicited bulk messages",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Reports weekly in writing to the role named above",
        "Turns company goals into a monthly plan for their function",
        "Works in a role-specific Staff Workspace; no admin console access"
      ]
    },
    questions: [
      { key: "paid_organic", label: "Ad budgets & B2B lead funnels you managed *", placeholder: "Google Ads, LinkedIn, conversion rates..." },
      { key: "first_month", label: "Your 30-day plan to lower CPL and boost consultations *", placeholder: "Targeting, landing pages, hooks..." },
    ],
  },
  {
    id: "director-agency-ops",
    title: "Director of Agency & Client Operations",
    tier: "directors",
    tierLabel: "Director / Head",
    reportsTo: "COO / CEO",
    location: "Hybrid",
    compensation: "Competitive + Delivery Bonus",
    equityOrTrack: "Leadership Track",
    recommendedAgreementType: "executive-loi-trial",
    summary: "Coordinate multi-client delivery schedules, resource allocation, client communication, and handover quality.",
    deliverables: ["Zero missed client deadlines", "Manage quotation-to-handover flow", "Client satisfaction reviews"],
    brief: {
      "mission": "Keep every client engagement on track from quotation to handover.",
      "responsibilities": [
        "Run the 9-step engagement process for all clients",
        "Assign staff to engagements and balance workload",
        "Handle escalations and client communication standards"
      ],
      "focusAreas": [
        "Engagement health",
        "Staff allocation",
        "Client communication"
      ],
      "owns": [
        "Engagement allocation",
        "Escalation log",
        "Delivery checklists"
      ],
      "mustNot": [
        "Re-assign a client's data or project outside the platform",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Reports weekly in writing to the role named above",
        "Turns company goals into a monthly plan for their function",
        "Works in a role-specific Staff Workspace; no admin console access"
      ]
    },
    questions: [
      { key: "multi_client", label: "How many concurrent client projects have you managed? *", placeholder: "Tools, cadence, conflict resolution..." },
      { key: "scope_control", label: "How you handle mid-sprint client scope changes *", placeholder: "Change requests, timeline protection..." },
    ],
  },
  {
    id: "head-people-hr",
    title: "Head of People & Human Resources",
    tier: "directors",
    tierLabel: "Director / Head",
    reportsTo: "COO / CEO",
    location: "Hybrid",
    compensation: "Competitive",
    equityOrTrack: "Leadership Track",
    recommendedAgreementType: "full-time-employment",
    summary: "Build talent acquisition pipelines, technical/executive hiring loops, digital agreement onboarding, and HR compliance.",
    deliverables: ["Source & screen tech/sales talent", "Manage digital agreements & NDAs", "Maintain DPDP HR compliance"],
    brief: {
      "mission": "Hire, onboard and grow the people who build LIT.",
      "responsibilities": [
        "Run hiring for all open roles",
        "Own onboarding, agreements and staff workspaces setup",
        "Run reviews, policies and payroll coordination"
      ],
      "focusAreas": [
        "Hiring",
        "Onboarding",
        "People policies"
      ],
      "owns": [
        "Hiring pipeline",
        "Staff onboarding checklist",
        "HR policies"
      ],
      "mustNot": [
        "Share candidate or staff personal data outside HR systems",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Reports weekly in writing to the role named above",
        "Turns company goals into a monthly plan for their function",
        "Works in a role-specific Staff Workspace; no admin console access"
      ]
    },
    questions: [
      { key: "tech_hiring", label: "Tech & leadership hiring you led in India *", placeholder: "Roles closed, sourcing channels, speed..." },
      { key: "hr_compliance", label: "Your experience with Indian employment contracts & NDAs *", placeholder: "Offer letters, IP, onboarding..." },
    ],
  },

  // TIER 3: MANAGERS & LEADS (5)
  {
    id: "engineering-manager",
    title: "Engineering Manager",
    tier: "managers",
    tierLabel: "Manager / Lead",
    reportsTo: "Director of Engineering",
    location: "Hybrid",
    compensation: "Competitive",
    equityOrTrack: "Full-Time",
    recommendedAgreementType: "full-time-employment",
    summary: "Lead daily sprint execution, PR reviews, and delivery reliability across Next.js, TypeScript, and Python services.",
    deliverables: ["Weekly sprint velocity", "Zero critical production bugs", "Clear task breakdown"],
    brief: {
      "mission": "Lead a team of engineers to ship assigned client projects well.",
      "responsibilities": [
        "Plan sprints for assigned engagements",
        "Review code and unblock engineers",
        "Report progress to clients through the platform"
      ],
      "focusAreas": [
        "Sprint delivery",
        "Code quality",
        "Team coaching"
      ],
      "owns": [
        "Team sprint plan",
        "Engagement progress updates",
        "Engineer 1:1s"
      ],
      "mustNot": [
        "Merge code that has not passed review and tests",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Daily stand-up with their team, weekly report upward",
        "Runs assigned client engagements through the 9-step engagement flow",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "sprint_mgmt", label: "Engineering squad size & stack you managed *", placeholder: "Next.js, Python, Supabase, CI/CD..." },
      { key: "unblock", label: "How you unblock engineers without micromanaging *", placeholder: "Code reviews, architecture notes..." },
    ],
  },
  {
    id: "product-manager",
    title: "Product Manager",
    tier: "managers",
    tierLabel: "Manager / Lead",
    reportsTo: "Director of Product",
    location: "Hybrid",
    compensation: "Competitive",
    equityOrTrack: "Full-Time",
    recommendedAgreementType: "full-time-employment",
    summary: "Translate client workflows into crisp specs, wireframes, and acceptance criteria for engineering squads.",
    deliverables: ["Write unambiguous user stories", "Lead client UAT sign-offs", "Track feature adoption"],
    brief: {
      "mission": "Turn client requirements into clear specifications the team can build.",
      "responsibilities": [
        "Write specifications and acceptance criteria",
        "Run requirement calls with clients",
        "Track scope changes as change requests"
      ],
      "focusAreas": [
        "Specifications",
        "Acceptance criteria",
        "Scope control"
      ],
      "owns": [
        "Project specifications",
        "Change request log",
        "Acceptance sign-offs"
      ],
      "mustNot": [
        "Add scope without a written change request",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Daily stand-up with their team, weekly report upward",
        "Runs assigned client engagements through the 9-step engagement flow",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "pm_work", label: "B2B SaaS or client portals you shipped as PM *", placeholder: "Problem, spec, launch metrics..." },
      { key: "uat_process", label: "How you run User Acceptance Testing with clients *", placeholder: "Checklists, bug triage, sign-off..." },
    ],
  },
  {
    id: "digital-marketing-manager",
    title: "Digital Marketing, SEO & Social Media Manager",
    tier: "managers",
    tierLabel: "Manager / Lead",
    reportsTo: "CMO / Director of Growth",
    location: "Hybrid",
    compensation: "Retainer / Full-Time",
    equityOrTrack: "Performance Track",
    recommendedAgreementType: "digital-marketing-handler",
    summary: "Execute Instagram Reels/Carousels, LinkedIn B2B content, SEO/AEO blogs, and Google/Meta ad campaigns.",
    deliverables: ["Daily Instagram & LinkedIn output", "Technical SEO/AEO blog growth", "Weekly analytics reporting"],
    brief: {
      "mission": "Grow LIT's reach and enquiries through SEO, content and social media.",
      "responsibilities": [
        "Run SEO, blog and social calendars",
        "Create content with the design team",
        "Track rankings, traffic and leads"
      ],
      "focusAreas": [
        "SEO",
        "Content",
        "Social media"
      ],
      "owns": [
        "Content calendar",
        "SEO reports",
        "Social accounts"
      ],
      "mustNot": [
        "Post client work without written approval",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Daily stand-up with their team, weekly report upward",
        "Runs assigned client engagements through the 9-step engagement flow",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "portfolio_social", label: "B2B social accounts or SEO campaigns you grew *", placeholder: "Links, reach, inbound leads..." },
      { key: "b2b_hooks", label: "Write one 3-second Reel hook for an AI agency *", placeholder: "Show how you hook founders & CTOs..." },
    ],
  },
  {
    id: "sales-account-manager",
    title: "Sales & Account Manager",
    tier: "managers",
    tierLabel: "Manager / Lead",
    reportsTo: "CBO",
    location: "Hybrid",
    compensation: "Base + Commission",
    equityOrTrack: "Commission Track",
    recommendedAgreementType: "commission-partner-agreement",
    summary: "Run Discovery calls, prepare scoped quotations in our portal, and convert qualified leads into signed SOWs.",
    deliverables: ["Run 15+ Discovery calls/week", "Send accurate quotations & proposals", "Close monthly revenue targets"],
    brief: {
      "mission": "Turn enquiries into happy, paying clients.",
      "responsibilities": [
        "Respond to enquiries and consultations",
        "Prepare quotations in the admin console",
        "Follow up and grow existing accounts"
      ],
      "focusAreas": [
        "Consultations",
        "Quotations",
        "Account growth"
      ],
      "owns": [
        "Assigned leads and accounts",
        "Quotation follow-ups",
        "Sales notes in the CRM"
      ],
      "mustNot": [
        "Offer free work, free demos or unapproved discounts",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Daily stand-up with their team, weekly report upward",
        "Runs assigned client engagements through the 9-step engagement flow",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "sales_exp", label: "Software / IT services sales experience *", placeholder: "Ticket sizes, B2B closing rate..." },
      { key: "objection", label: "How you handle 'Your competitor is cheaper' *", placeholder: "Value framing without discounting..." },
    ],
  },
  {
    id: "customer-success-manager",
    title: "Customer Success & Support Manager",
    tier: "managers",
    tierLabel: "Manager / Lead",
    reportsTo: "COO",
    location: "Hybrid",
    compensation: "Competitive",
    equityOrTrack: "Full-Time",
    recommendedAgreementType: "full-time-employment",
    summary: "Guide clients through onboarding checklists, manage support SLA tickets, and coordinate maintenance renewals.",
    deliverables: ["95%+ SLA response compliance", "Smooth client portal onboarding", "Proactive renewal check-ins"],
    brief: {
      "mission": "Make every client successful after they pay.",
      "responsibilities": [
        "Run onboarding for new clients",
        "Handle support tickets and SLAs",
        "Promote maintenance plans and renewals"
      ],
      "focusAreas": [
        "Onboarding",
        "Support",
        "Renewals"
      ],
      "owns": [
        "Client onboarding checklist",
        "Support ticket queue for assigned clients",
        "Renewal pipeline"
      ],
      "mustNot": [
        "Close a ticket without the client's confirmation",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Daily stand-up with their team, weekly report upward",
        "Runs assigned client engagements through the 9-step engagement flow",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "support_ops", label: "Ticketing & client onboarding tools you used *", placeholder: "SLA tracking, escalation workflows..." },
      { key: "client_calm", label: "Describe resolving a frustrated customer issue *", placeholder: "Steps taken and final outcome..." },
    ],
  },

  // TIER 4: CORE STAFF & SPECIALISTS (6)
  {
    id: "fullstack-engineer",
    title: "Full-Stack Engineer (Next.js / Python)",
    tier: "staff",
    tierLabel: "Engineering Staff",
    reportsTo: "Engineering Manager",
    location: "Hybrid",
    compensation: "Competitive",
    equityOrTrack: "Full-Time / Contract",
    recommendedAgreementType: "full-time-employment",
    summary: "Build production web apps, client portals, REST APIs, and PostgreSQL/Supabase schemas using Next.js & FastAPI.",
    deliverables: ["Clean TypeScript & React Server Components", "RLS-secured SQL migrations", "Unit & integration tests"],
    brief: {
      "mission": "Build reliable features for client projects and LIT products.",
      "responsibilities": [
        "Build features in Next.js, TypeScript and Python",
        "Write tests and fix bugs",
        "Update task progress daily"
      ],
      "focusAreas": [
        "Frontend and backend",
        "Database and APIs",
        "Testing"
      ],
      "owns": [
        "Assigned tasks and pull requests",
        "Tests for your code",
        "Bug fixes"
      ],
      "mustNot": [
        "Access production data you are not assigned to",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Works from tasks assigned in the Staff Workspace",
        "Daily progress notes on each assigned engagement",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "git_links", label: "GitHub / Live deployed projects you built *", placeholder: "Share 2-3 live URLs or GitHub repos..." },
      { key: "stack_depth", label: "Your experience with Next.js App Router, PostgreSQL & Python *", placeholder: "Years, toughest bug solved..." },
    ],
  },
  {
    id: "ai-ml-engineer",
    title: "AI / ML & Agent Engineer",
    tier: "staff",
    tierLabel: "AI Engineering Staff",
    reportsTo: "Head of AI & Automation",
    location: "Hybrid",
    compensation: "Competitive",
    equityOrTrack: "Full-Time / Contract",
    recommendedAgreementType: "full-time-employment",
    summary: "Build omnichannel WhatsApp/IG/Telegram/Discord AI agents, pgvector RAG pipelines, and streaming voice agents.",
    deliverables: ["Deterministic tool-calling agents", "Evaluation & guardrail scripts", "Low-latency streaming APIs"],
    brief: {
      "mission": "Build AI agents and chatbots that answer correctly and hand off safely.",
      "responsibilities": [
        "Build RAG pipelines and agent tools",
        "Write and run evaluation tests",
        "Connect agents to messaging channels"
      ],
      "focusAreas": [
        "RAG",
        "Agent tools",
        "Evaluation"
      ],
      "owns": [
        "Assigned AI tasks",
        "Evaluation results",
        "Prompt and tool configs"
      ],
      "mustNot": [
        "Train or test on client data outside approved environments",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Works from tasks assigned in the Staff Workspace",
        "Daily progress notes on each assigned engagement",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "agent_builds", label: "AI agents, chatbots, or RAG pipelines you shipped *", placeholder: "Models, vector stores, webhooks..." },
      { key: "voice_or_rag", label: "How you measure retrieval accuracy and latency *", placeholder: "Chunking, eval sets, fallback..." },
    ],
  },
  {
    id: "ui-ux-designer",
    title: "UI/UX Product Designer",
    tier: "staff",
    tierLabel: "Design Staff",
    reportsTo: "Director of Product",
    location: "Hybrid",
    compensation: "Competitive",
    equityOrTrack: "Full-Time / Contract",
    recommendedAgreementType: "contractor-msa",
    summary: "Craft crisp light-mode editorial interfaces, SaaS dashboards, Figma design tokens, and interactive prototypes.",
    deliverables: ["Figma component systems", "Mobile-first responsive layouts", "Interactive client prototypes"],
    brief: {
      "mission": "Design clear, accessible screens that clients and their customers enjoy using.",
      "responsibilities": [
        "Design screens and prototypes in Figma",
        "Run quick usability checks",
        "Hand off specs to engineers"
      ],
      "focusAreas": [
        "UI design",
        "UX research",
        "Design systems"
      ],
      "owns": [
        "Assigned designs",
        "Design system components",
        "Handoff files"
      ],
      "mustNot": [
        "Use unlicensed fonts, images or assets",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Works from tasks assigned in the Staff Workspace",
        "Daily progress notes on each assigned engagement",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "figma_url", label: "Figma / Dribbble / Behance portfolio link *", placeholder: "Direct link to SaaS or web UI case studies..." },
      { key: "design_tokens", label: "How you structure design tokens for engineering handoff *", placeholder: "Variables, states, accessibility..." },
    ],
  },
  {
    id: "qa-security-engineer",
    title: "QA & Security Engineer",
    tier: "staff",
    tierLabel: "Quality & Security",
    reportsTo: "Engineering Manager",
    location: "Hybrid",
    compensation: "Competitive",
    equityOrTrack: "Full-Time",
    recommendedAgreementType: "full-time-employment",
    summary: "Own Playwright E2E suites, RLS/auth boundary testing, PDF/email layout audits, and pre-deploy security checks.",
    deliverables: ["Automated Playwright & API tests", "Zero responsive/layout regressions", "RLS & XSS verification"],
    brief: {
      "mission": "Make sure nothing broken or unsafe reaches a client.",
      "responsibilities": [
        "Test features before release",
        "Run security checks on access and data",
        "Track and verify bug fixes"
      ],
      "focusAreas": [
        "Testing",
        "Security review",
        "Release checks"
      ],
      "owns": [
        "Test plans",
        "Bug reports",
        "Release sign-off checklist"
      ],
      "mustNot": [
        "Test against live client data without approval",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Works from tasks assigned in the Staff Workspace",
        "Daily progress notes on each assigned engagement",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "qa_tools", label: "Automated testing & security tools you use *", placeholder: "Playwright, Vitest, OWASP checks..." },
      { key: "bug_catch", label: "Describe a critical security or billing bug you caught *", placeholder: "How you reproduced and verified it..." },
    ],
  },
  {
    id: "bde-specialist",
    title: "Business Development Executive (BDE)",
    tier: "staff",
    tierLabel: "Growth & Sales",
    reportsTo: "Sales & Account Manager",
    location: "Hybrid",
    compensation: "Base + Commission",
    equityOrTrack: "Full-Time",
    recommendedAgreementType: "full-time-employment",
    summary: "Research B2B prospects, run personalized WhatsApp/LinkedIn/email outreach, and book qualified Discovery calls.",
    deliverables: ["Daily qualified outreach", "CRM hygiene & follow-up discipline", "Book Discovery consultations"],
    brief: {
      "mission": "Find and qualify new business for LIT.",
      "responsibilities": [
        "Research and reach out to potential clients",
        "Qualify leads and book consultations",
        "Log every activity in the CRM"
      ],
      "focusAreas": [
        "Prospecting",
        "Qualification",
        "Follow-up"
      ],
      "owns": [
        "Assigned prospect list",
        "Consultation bookings",
        "CRM activity"
      ],
      "mustNot": [
        "Promise prices, discounts or free work",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Works from tasks assigned in the Staff Workspace",
        "Daily progress notes on each assigned engagement",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "outbound_exp", label: "B2B outreach channels you have worked on *", placeholder: "LinkedIn, cold email, WhatsApp, calling..." },
      { key: "pitch_sample", label: "Write a 3-line pitch for our WhatsApp AI Agent service *", placeholder: "Keep it crisp and non-spammy..." },
    ],
  },
  {
    id: "hr-ops-specialist",
    title: "HR & People Operations Specialist",
    tier: "staff",
    tierLabel: "People & Operations",
    reportsTo: "Head of People & HR",
    location: "Hybrid",
    compensation: "Competitive",
    equityOrTrack: "Full-Time",
    recommendedAgreementType: "dpdp-hr-undertaking",
    summary: "Coordinate candidate screening, interview scheduling, digital agreement dispatch, payroll inputs, and team ops.",
    deliverables: ["Fast candidate turnaround", "100% digital agreement tracking", "Clean HR records & compliance"],
    brief: {
      "mission": "Keep hiring and people operations running smoothly.",
      "responsibilities": [
        "Screen applications and schedule interviews",
        "Prepare onboarding documents",
        "Maintain staff records"
      ],
      "focusAreas": [
        "Screening",
        "Scheduling",
        "Records"
      ],
      "owns": [
        "Application screening",
        "Interview schedule",
        "Staff records"
      ],
      "mustNot": [
        "Share applicant data outside HR systems",
        "Share client data, code or credentials outside LIT systems",
        "Make promises on price, scope or dates that are not in a signed quotation",
        "Bypass the agreement, approval or audit-log steps in the admin console"
      ],
      "operating": [
        "Works from tasks assigned in the Staff Workspace",
        "Daily progress notes on each assigned engagement",
        "Sees only the clients and projects assigned to them"
      ]
    },
    questions: [
      { key: "hr_tools", label: "HR, ATS, or onboarding workflows you managed *", placeholder: "Screening, offer letters, attendance..." },
      { key: "coord_exp", label: "How you keep hiring pipelines organized across 20+ roles *", placeholder: "Tracking, follow-ups, documentation..." },
    ],
  },
];

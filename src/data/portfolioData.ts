export type PortfolioProject = {
  slug: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  image: string;
  accentLabel?: string;
  externalUrl?: string;
  results?: string;
  client?: string;
  problem?: string;
  solution?: string;
  metrics?: { label: string; value: string }[];
  testimonialId?: string;
};

/**
 * Curated production case studies & architecture blueprints.
 * Visuals are rendered via live interactive WorkCardAnimation & WorkHeroConsole components.
 */
export const portfolioProjects: PortfolioProject[] = [
  {
    slug: "omniflow-ai",
    title: "OmniFlow AI — Omnichannel Support & Routing Engine",
    description:
      "Unified AI agent orchestrating customer conversations across WhatsApp, Instagram, Messenger, Discord, and Telegram with deterministic human handoff.",
    category: "AI SaaS",
    tags: ["Next.js", "TypeScript", "AI Agents", "Webhooks"],
    image: "/images/work/work-vaulthr-v2.svg",
    accentLabel: "WhatsApp · IG · Discord · TG",
    client: "B2B SaaS Support Teams",
    problem:
      "Support teams juggled disconnected inboxes across five messaging channels. Unstructured AI replies risked policy drift, and escalations lacked conversation context.",
    solution:
      "Engineered a single omnichannel state machine with typed intent routing, retrieval-grounded answers, and one-click human-in-the-loop takeover with full thread history.",
    metrics: [
      { label: "Channel Coverage", value: "5 Unified Channels" },
      { label: "Median Response", value: "< 380ms Routing" },
      { label: "Escalation", value: "Zero-Context-Loss Handoff" },
    ],
    results:
      "Consolidated multi-channel customer support into one auditable AI inbox with deterministic guardrails and predictable escalation.",
  },
  {
    slug: "kinetix-commerce",
    title: "Kinetix Commerce — Headless D2C & Subscription Store",
    description:
      "High-throughput direct-to-consumer commerce platform featuring real-time inventory locking, recurring billing, and instant edge storefront caching.",
    category: "E-Commerce",
    tags: ["Next.js", "Razorpay", "PostgreSQL", "Edge Cache"],
    image: "/images/work/work-greenleaf-v2.svg",
    accentLabel: "Edge Storefront · Subscriptions",
    client: "D2C Consumer Brands",
    problem:
      "Marketplace fees compressed margins while legacy storefront templates stalled during flash launches and oversold low-stock SKUs.",
    solution:
      "Built a custom headless storefront with atomic inventory reservations, UPI/Card subscription rails, and an operator console for SKU bundles and fulfillment.",
    metrics: [
      { label: "Cart Latency", value: "Sub-90ms Updates" },
      { label: "Checkout Rails", value: "UPI + Cards + AutoPay" },
      { label: "Stock Integrity", value: "Atomic SKU Locking" },
    ],
    results:
      "Delivered an owned brand storefront capable of handling flash-sale traffic spikes without overselling or checkout drop-offs.",
  },
  {
    slug: "carepulse-health",
    title: "CarePulse — Clinical Triage & Appointment Suite",
    description:
      "ABDM-ready outpatient scheduling, automated WhatsApp/SMS visit reminders, and role-isolated clinician dashboards for multi-specialty clinics.",
    category: "Health Care",
    tags: ["Next.js", "FastAPI", "FHIR", "RBAC"],
    image: "/images/work/work-mediconnect-v2.svg",
    accentLabel: "ABDM / FHIR · Zero Double-Booking",
    client: "Multi-Specialty Clinics",
    problem:
      "Paper registers and manual phone confirmations caused frequent double-bookings, high no-show rates, and fragmented patient visit histories.",
    solution:
      "Deployed a patient self-scheduling portal paired with automated pre-visit nudges, doctor room allocation, and strict role-based access control.",
    metrics: [
      { label: "Scheduling", value: "Self-Serve Slot Engine" },
      { label: "Reminders", value: "Automated SMS & WhatsApp" },
      { label: "Compliance", value: "RBAC + Audit Trail" },
    ],
    results:
      "Eliminated manual booking conflicts and streamlined front-desk check-ins across distributed outpatient clinics.",
  },
  {
    slug: "ledgergrid-os",
    title: "LedgerGrid OS — Multi-Tenant B2B Billing & Ops",
    description:
      "Enterprise SaaS operations workspace with automated quotation-to-invoice pipelines, GST-ready PDF ledgers, and cryptographic audit logs.",
    category: "SaaS",
    tags: ["React", "Node.js", "PostgreSQL", "PDF Engine"],
    image: "/images/work/work-luxe-interiors-v2.svg",
    accentLabel: "Multi-Tenant · GST Ledgers",
    client: "Mid-Market Service Teams",
    problem:
      "Finance and operations teams relied on manual spreadsheets to reconcile proposals, client approvals, and recurring invoices across departments.",
    solution:
      "Architected a unified tenant workspace linking client portals, automated quotation/invoice PDF generation, and role-scoped approval workflows.",
    metrics: [
      { label: "Billing Cycle", value: "Proposal → Invoice Sync" },
      { label: "Isolation", value: "Strict Tenant Scoping" },
      { label: "Auditability", value: "Immutable Event Logs" },
    ],
    results:
      "Replaced fragmented billing spreadsheets with a single source of truth for proposals, client approvals, and revenue tracking.",
  },
  {
    slug: "voxdesk-ai",
    title: "VoxDesk AI — Low-Latency Voice & Lead Qualification",
    description:
      "Real-time conversational voice and web intake agent that qualifies inbound leads, checks calendar availability, and syncs structured notes to CRM.",
    category: "AI SaaS",
    tags: ["WebRTC", "Streaming STT", "TypeScript", "CRM Sync"],
    image: "/images/work/work-urbanfit-v2.svg",
    accentLabel: "340ms Voice Turn · CRM Sync",
    client: "High-Volume Inbound Teams",
    problem:
      "After-hours calls and unformatted contact submissions went unanswered for hours, causing qualified prospects to drop before discovery calls.",
    solution:
      "Implemented a streaming voice and structured web-intake pipeline with sub-400ms turn latency, slot verification, and instant CRM webhook dispatch.",
    metrics: [
      { label: "Voice Latency", value: "340ms Median Turn" },
      { label: "Lead Capture", value: "24/7 Structured Intake" },
      { label: "Handoff", value: "Instant Calendar Sync" },
    ],
    results:
      "Enabled round-the-clock prospect qualification with clean, structured discovery briefs waiting in the sales pipeline.",
  },
  {
    slug: "aromakitchen-ops",
    title: "AromaKitchen — Cloud Ordering & Kitchen Telemetry",
    description:
      "Multi-outlet restaurant ordering platform featuring live kitchen dispatch boards, dynamic prep-time estimates, and unified payment settlement.",
    category: "E-Commerce",
    tags: ["Next.js", "Supabase", "UPI", "Realtime"],
    image: "/images/work/work-freshbite-v2.jpg",
    accentLabel: "Live Kitchen Dispatch · UPI",
    client: "Multi-Outlet Cloud Kitchens",
    problem:
      "Phone-based order intake and manual ticket writing slowed peak-hour kitchen throughput and delayed payment reconciliation across branches.",
    solution:
      "Shipped a location-aware ordering storefront synced to real-time kitchen display consoles, with automated UPI/Card checkout and branch analytics.",
    metrics: [
      { label: "Order Flow", value: "Live Kitchen Console" },
      { label: "Settlement", value: "UPI + Card Checkout" },
      { label: "Visibility", value: "Branch-Level Telemetry" },
    ],
    results:
      "Unified guest ordering and back-of-house kitchen fulfillment across outlets with real-time status tracking.",
  },
];

export function getProjectBySlug(slug: string): PortfolioProject | undefined {
  return portfolioProjects.find((project) => project.slug === slug);
}

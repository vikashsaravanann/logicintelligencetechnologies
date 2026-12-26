export interface NavItem {
  label: string;
  href: string;
  description?: string;
  highlight?: boolean;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const PRIMARY_NAV: NavItem[] = [
  { label: "HOME", href: "/" },
  { label: "PRODUCTS", href: "/products" },
  { label: "SERVICES", href: "/services" },
  { label: "WORK", href: "/work" },
  { label: "PRICING", href: "/pricing" },
  { label: "CONTACT US", href: "/contact" },
];

export const PRIMARY_CTA = {
  label: "Book Consultation — ₹49",
  href: "/book-consultation",
} as const;

/**
 * Balanced 3x2 mega-menu groups (6-7 items per card) so Desktop/Laptop/TV
 * cards align with uniform heights and zero zig-zag steps.
 */
export const MORE_NAV_GROUPS: NavGroup[] = [
  {
    id: "company",
    label: "COMPANY",
    items: [
      { href: "/about", label: "COMPANY", description: "WHO WE ARE" },
      { href: "/about/founder", label: "FOUNDER PROFILE", description: "VIKASH SARAVANAN PROFILE" },
      { href: "/company/facts", label: "COMPANY AT A GLANCE", description: "FACT SHEET" },
      { href: "/jobs", label: "CAREERS", description: "24 OPEN ROLES" },
      { href: "/investors", label: "INVESTORS", description: "PARTNERSHIP OVERVIEW" },
      { href: "/partners", label: "PARTNERS", description: "CSC CIRCLE · OFFICIAL PARTNER" },
    ],
  },
  {
    id: "products",
    label: "PRODUCTS",
    items: [
      { href: "/products", label: "PRODUCTS", description: "SAAS, WEBSITES & AI AGENTS" },
      { href: "/healthcare", label: "HEALTH CARE", description: "HOSPITAL & CLINIC PLATFORM", highlight: true },
      { href: "/logicvoice", label: "LOGIC VOICE", description: "VOICE-FIRST AI ASSISTANT" },
      { href: "/groundline", label: "GROUNDLINE", description: "VISION-TO-ACTION AI" },
      { href: "/logic", label: "LOGIC SUPER INTELLIGENCE", description: "SWIFT, CORE, PRISM, FORGE & APEX" },
      { href: "/downloads", label: "DOWNLOAD CLI & APPS", description: "DESKTOP, CLI & MCP BRIDGE" },
      { href: "/products/facts", label: "PRODUCT OVERVIEW", description: "PUBLIC FACT SHEET" },
    ],
  },
  {
    id: "services",
    label: "SERVICES & PRICING",
    items: [
      { href: "/services", label: "SERVICES", description: "ALL 20 SERVICES WITH STARTING PRICES" },
      { href: "/services/website-repair", label: "WEBSITE REPAIR", description: "13 REPAIRS WITH A FIXED PRICE" },
      { href: "/services/website-repair/casino-links", label: "CASINO LINK CHECK", description: "IS YOUR WEBSITE LINKING TO CASINOS?" },
      { href: "/industries", label: "INDUSTRIES", description: "SECTOR EXPERIENCE" },
      { href: "/work", label: "WORK", description: "CASE STUDIES" },
      { href: "/packages", label: "PACKAGES", description: "FIXED-SCOPE BUNDLES" },
      { href: "/pricing", label: "PRICING", description: "STARTING PRICES IN INR" },
      { href: "/maintenance/plans", label: "MAINTENANCE PLANS", description: "POST-LAUNCH SERVICE & SUPPORT TIERS" },
      { href: "/checklist", label: "PROJECT PLANNER", description: "INTERACTIVE PROJECT CHECKLIST" },
    ],
  },
  {
    id: "insights",
    label: "INSIGHTS & DOCS",
    items: [
      { href: "/blog", label: "BLOG", description: "ENGINEERING AND BUSINESS" },
      { href: "/architecture", label: "ARCHITECTURE", description: "SYSTEMS & STACK CONFIGURATOR" },
      { href: "/docs", label: "DEVELOPER DOCS", description: "QUICKSTART, MCP, API, COOKBOOK & CLI" },
      { href: "/console", label: "DEVELOPER CONSOLE", description: "SCOPED API KEYS & TELEMETRY" },
      { href: "/verify", label: "VERIFY AGREEMENT", description: "SHA-256 CONTRACT VERIFIER" },
      { href: "/ai-transparency", label: "AI TRANSPARENCY", description: "HOW WE USE AI" },
    ],
  },
  {
    id: "support",
    label: "CONTACT & TRUST",
    items: [
      { href: "/contact", label: "CONTACT US", description: "REACH OUR ENGINEERING TEAM" },
      { href: "/book-consultation", label: "BOOK CONSULTATION — ₹49", description: "PAID STRATEGY CALL" },
      { href: "/support", label: "SUPPORT", description: "TICKETS & SLA DESK" },
      { href: "/security", label: "SECURITY", description: "ZERO-TRUST & DPDP CONTROLS" },
      { href: "/status", label: "PLATFORM STATUS", description: "LIVE SERVICE HEALTH" },
      { href: "/data-retention", label: "DATA RETENTION", description: "WHAT WE KEEP AND FOR HOW LONG" },
      { href: "/cookie-policy", label: "COOKIE POLICY", description: "ESSENTIAL & PREFERENCE STORAGE" },
    ],
  },
  {
    id: "legal",
    label: "LEGAL",
    items: [
      { href: "/privacy", label: "PRIVACY POLICY" },
      { href: "/terms", label: "TERMS OF SERVICE" },
      { href: "/dpa", label: "DATA PROCESSING ADDENDUM" },
      { href: "/acceptable-use", label: "ACCEPTABLE USE POLICY" },
      { href: "/refund-policy", label: "REFUND POLICY" },
      { href: "/delivery-policy", label: "SERVICE DELIVERY POLICY" },
      { href: "/accessibility", label: "ACCESSIBILITY" },
    ],
  },
];

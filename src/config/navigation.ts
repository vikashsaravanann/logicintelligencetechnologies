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

export const SECONDARY_CTA = {
  label: "View Pricing",
  href: "/pricing",
} as const;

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
      { href: "/logic", label: "LOGIC SUPER INTELLIGENCE", description: "AI WORKSPACE · OPUS, CADENCE & SYMPHONY" },
      { href: "/downloads", label: "DOWNLOAD CLI & APPS", description: "LOGIC CLI, MCP BRIDGE & DESKTOP APP" },
      { href: "/products/facts", label: "PRODUCT OVERVIEW", description: "PUBLIC FACT SHEET" },
      { href: "/partners", label: "PARTNERS", description: "CSC CIRCLE · OFFICIAL TECHNOLOGY PARTNER" },
    ],
  },
  {
    id: "services",
    label: "SERVICES & PRICING",
    items: [
      { href: "/services", label: "SERVICES", description: "ALL 20 SERVICES WITH STARTING PRICES" },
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
    label: "INSIGHTS & TRUST",
    items: [
      { href: "/blog", label: "BLOG", description: "ENGINEERING AND BUSINESS" },
      { href: "/architecture", label: "ARCHITECTURE", description: "SYSTEMS & STACK CONFIGURATOR" },
      { href: "/docs", label: "DEVELOPER DOCS", description: "QUICKSTART, MCP, API & COOKBOOK" },
      { href: "/docs/quickstart", label: "QUICKSTART", description: "CLI SIGN-IN OR API KEY IN 60S" },
      { href: "/docs/mcp", label: "UNIVERSAL MCP", description: "OAUTH 2.1 + STREAMABLE HTTP" },
      { href: "/docs/auth", label: "AUTH & API KEYS", description: "OAUTH 2.1 PKCE + SCOPED KEYS" },
      { href: "/docs/api", label: "API DOCS", description: "REST API (/V1) SPECIFICATIONS" },
      { href: "/docs/cookbook", label: "COOKBOOK", description: "8 PRODUCTION RECIPES" },
      { href: "/docs/cli", label: "LOGIC CLI", description: "TERMINAL AGENT & 13 SKILLS" },
      { href: "/console", label: "DEVELOPER CONSOLE", description: "SCOPED API KEYS & TELEMETRY" },
      { href: "/security", label: "SECURITY", description: "ZERO-TRUST & DPDP CONTROLS" },
      { href: "/verify", label: "VERIFY AGREEMENT", description: "SHA-256 CONTRACT VERIFIER" },
      { href: "/ai-transparency", label: "AI TRANSPARENCY", description: "HOW WE USE AI" },
      { href: "/data-retention", label: "DATA RETENTION", description: "WHAT WE KEEP AND FOR HOW LONG" },
    ],
  },
  {
    id: "support",
    label: "CONTACT & SUPPORT",
    items: [
      { href: "/contact", label: "CONTACT US", description: "REACH OUR ENGINEERING TEAM" },
      { href: "/book-consultation", label: "BOOK CONSULTATION — ₹49", description: "PAID STRATEGY CALL" },
      { href: "/support", label: "SUPPORT", description: "TICKETS & SLA DESK" },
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
      { href: "/cookie-policy", label: "COOKIE POLICY" },
      { href: "/refund-policy", label: "REFUND POLICY" },
      { href: "/delivery-policy", label: "SERVICE DELIVERY POLICY" },
      { href: "/accessibility", label: "ACCESSIBILITY" },
    ],
  },
];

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
  { label: "LOGIC VOICE", href: "/products/logic-voice" },
  { label: "HEALTHCARE", href: "/healthcare", highlight: true },
  { label: "PRODUCTS", href: "/products" },
  { label: "SOLUTIONS", href: "/services" },
  { label: "INDUSTRIES", href: "/industries" },
  { label: "WORK", href: "/work" },
  { label: "COMPANY", href: "/about" },
  { label: "CONTACT US", href: "/contact" },
];

export const PRIMARY_CTA = {
  label: "Book Consultation",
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
      { href: "/company/facts", label: "COMPANY FACTS", description: "FACT SHEET" },
      { href: "/jobs", label: "LEADERSHIP JOBS", description: "CEO AND DIRECTOR SEATS" },
      { href: "/investors", label: "INVESTORS", description: "PARTNERSHIP OVERVIEW" },
    ],
  },
  {
    id: "products",
    label: "PRODUCTS",
    items: [
      { href: "/products", label: "PRODUCTS", description: "SAAS, WEBSITES & AI AGENTS" },
      { href: "/healthcare", label: "HEALTHCARE", description: "SMART HOSPITAL OS & PLANS", highlight: true },
      { href: "/products/logic-voice", label: "LOGIC VOICE & AI AGENTS", description: "VOICE, VOICE SHIELD, WHATSAPP, IG, DISCORD & TELEGRAM BOTS" },
      { href: "/products/facts", label: "PRODUCT FACTS", description: "PUBLIC FACT SHEET" },
    ],
  },
  {
    id: "services",
    label: "SERVICES & PRICING",
    items: [
      { href: "/services", label: "SOLUTIONS", description: "WEBSITES, SAAS & CHATBOTS" },
      { href: "/industries", label: "INDUSTRIES", description: "SECTOR EXPERIENCE" },
      { href: "/work", label: "WORK", description: "CASE STUDIES" },
      { href: "/packages", label: "VIEW PACKAGES", description: "FIXED-SCOPE BUNDLES" },
      { href: "/pricing", label: "VIEW PRICING", description: "PLANS IN USD / INR" },
      { href: "/maintenance/plans", label: "MAINTENANCE PLANS", description: "POST-LAUNCH SERVICE & SUPPORT TIERS" },
      { href: "/checklist", label: "PROJECT CHECKLIST", description: "INTERACTIVE DIGITAL CHECKLIST" },
    ],
  },
  {
    id: "resources",
    label: "RESOURCES",
    items: [
      { href: "/resources", label: "RESOURCES", description: "FRAMEWORKS AND BRIEFS" },
      { href: "/blog", label: "BLOG", description: "ENGINEERING AND BUSINESS" },
      { href: "/architecture", label: "ARCHITECTURE", description: "SYSTEMS & STACK CONFIGURATOR" },
      { href: "/docs/api", label: "API DOCS", description: "REST & WEBSOCKET SPECIFICATIONS" },
      { href: "/security", label: "SECURITY", description: "ZERO-TRUST & DPDP CONTROLS" },
      { href: "/verify", label: "VERIFY AGREEMENT", description: "SHA-256 CONTRACT VERIFIER" },
    ],
  },
  {
    id: "support",
    label: "CONTACT & SUPPORT",
    items: [
      { href: "/contact", label: "CONTACT US", description: "REACH OUR ENGINEERING TEAM" },
      { href: "/book-consultation", label: "BOOK CONSULTATION", description: "SCHEDULE A CALL" },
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
      { href: "/accessibility", label: "ACCESSIBILITY" },
    ],
  },
];

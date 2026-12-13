/**
 * Workspace presets for every job opening on /jobs.
 *
 * When a Super Admin creates a staff workspace and picks the person's job role,
 * these presets fill in the department, the baseline system role and the
 * optional modules, so each workspace shows only the tools that job needs.
 * Presets are a starting point: the Super Admin can still add or remove
 * modules before creating the workspace.
 *
 * No preset ever grants Super Admin. Money (pricing, payments, revenue) stays
 * with the Super Admin; staff modules are technical-draft or preparation only.
 */
import { OPEN_ROLES } from "@/data/jobsRolesData";

export type PresetSystemRole = "admin" | "operations" | "support" | "developer" | "viewer";

/** Optional staff modules (capability ids) a workspace can be given. */
export type StaffModuleId =
  | "leads.read"
  | "support.read"
  | "support.reply"
  | "quotation.technical_draft.create"
  | "invoice.preparation.create"
  | "documents.read"
  | "documents.upload"
  | "automations.read"
  | "seo.read";

export interface StaffRolePreset {
  roleId: string;
  department: string;
  systemRole: PresetSystemRole;
  modules: StaffModuleId[];
  /** One line shown at the top of the person's staff dashboard. */
  focus: string;
}

const ENGINEERING: StaffModuleId[] = ["documents.read", "documents.upload", "quotation.technical_draft.create", "automations.read"];
const SUPPORT: StaffModuleId[] = ["support.read", "support.reply", "documents.read"];
const SALES: StaffModuleId[] = ["leads.read", "quotation.technical_draft.create", "documents.read"];
const MARKETING: StaffModuleId[] = ["seo.read", "leads.read", "documents.read"];
const PEOPLE: StaffModuleId[] = ["documents.read", "documents.upload"];

export const STAFF_ROLE_PRESETS: Record<string, Omit<StaffRolePreset, "roleId">> = {
  // C-suite (never Super Admin; money stays with the founder)
  "co-founder": { department: "Executive Management", systemRole: "admin", modules: [...ENGINEERING, "leads.read", "support.read"], focus: "Product, engineering standards and delivery of every client project." },
  cto: { department: "Executive Management", systemRole: "admin", modules: [...ENGINEERING, "support.read", "seo.read"], focus: "Architecture, security and engineering velocity across all projects." },
  coo: { department: "Operations & Delivery", systemRole: "operations", modules: ["leads.read", "support.read", "invoice.preparation.create", "documents.read", "automations.read"], focus: "Delivery timelines, client operations and team throughput." },
  cfo: { department: "Executive Management", systemRole: "viewer", modules: ["invoice.preparation.create", "documents.read"], focus: "Invoice preparation and financial documents. Payments are confirmed by Cashfree." },
  cbo: { department: "Sales & Growth", systemRole: "operations", modules: SALES, focus: "Pipeline, enquiries and technical quotation drafts." },
  cco: { department: "Client Success", systemRole: "support", modules: [...SUPPORT, "leads.read"], focus: "Client satisfaction, support quality and renewals." },
  cmo: { department: "Sales & Growth", systemRole: "operations", modules: MARKETING, focus: "Brand, SEO and inbound demand." },
  // Directors & heads
  "director-engineering": { department: "Engineering", systemRole: "developer", modules: ENGINEERING, focus: "Engineering delivery and code quality on assigned projects." },
  "head-ai-automation": { department: "Engineering", systemRole: "developer", modules: ENGINEERING, focus: "AI agents, chatbots and automations for assigned clients." },
  "director-product": { department: "Design & Creative", systemRole: "developer", modules: ["documents.read", "documents.upload", "quotation.technical_draft.create"], focus: "Product scope, specifications and design reviews." },
  "director-growth": { department: "Sales & Growth", systemRole: "operations", modules: MARKETING, focus: "Demand generation, SEO and campaign results." },
  "director-agency-ops": { department: "Operations & Delivery", systemRole: "operations", modules: ["leads.read", "support.read", "invoice.preparation.create", "documents.read", "automations.read"], focus: "Client project operations from onboarding to handover." },
  "head-people-hr": { department: "Operations & Delivery", systemRole: "viewer", modules: PEOPLE, focus: "Hiring, onboarding documents and people operations." },
  // Managers
  "engineering-manager": { department: "Engineering", systemRole: "developer", modules: ENGINEERING, focus: "Sprint planning and delivery for assigned projects." },
  "product-manager": { department: "Design & Creative", systemRole: "developer", modules: ["documents.read", "documents.upload", "quotation.technical_draft.create"], focus: "Requirements, specifications and acceptance for assigned projects." },
  "digital-marketing-manager": { department: "Sales & Growth", systemRole: "operations", modules: MARKETING, focus: "SEO, social media and website analytics." },
  "sales-account-manager": { department: "Sales & Growth", systemRole: "operations", modules: SALES, focus: "Enquiries, follow-ups and quotation drafts." },
  "customer-success-manager": { department: "Client Success", systemRole: "support", modules: SUPPORT, focus: "Support tickets and client communication for assigned clients." },
  // Engineering & staff
  "fullstack-engineer": { department: "Engineering", systemRole: "developer", modules: ["documents.read", "documents.upload"], focus: "Building and shipping features on assigned projects." },
  "ai-ml-engineer": { department: "Engineering", systemRole: "developer", modules: ["documents.read", "documents.upload", "automations.read"], focus: "AI agent, RAG and automation work on assigned projects." },
  "ui-ux-designer": { department: "Design & Creative", systemRole: "developer", modules: ["documents.read", "documents.upload"], focus: "Designs and prototypes for assigned projects." },
  "qa-security-engineer": { department: "QA & Security", systemRole: "developer", modules: ["documents.read", "documents.upload", "automations.read"], focus: "Testing, security checks and release sign-off." },
  "bde-specialist": { department: "Sales & Growth", systemRole: "operations", modules: ["leads.read", "documents.read"], focus: "New enquiries and first contact with prospects." },
  "hr-ops-specialist": { department: "Operations & Delivery", systemRole: "viewer", modules: PEOPLE, focus: "Candidate screening, agreements and HR records." },
};

/** Presets in the same order as the jobs page, with the job title attached. */
export const STAFF_ROLE_OPTIONS = OPEN_ROLES.filter((r) => STAFF_ROLE_PRESETS[r.id]).map((r) => ({
  roleId: r.id,
  title: r.title,
  tierLabel: r.tierLabel,
  ...STAFF_ROLE_PRESETS[r.id],
}));

/** Find the preset for a stored job title (exact title match, case-insensitive). */
export function presetForJobTitle(jobTitle: string | null | undefined): (StaffRolePreset & { title: string }) | null {
  if (!jobTitle) return null;
  const t = jobTitle.trim().toLowerCase();
  const hit = STAFF_ROLE_OPTIONS.find((o) => o.title.toLowerCase() === t);
  return hit ?? null;
}

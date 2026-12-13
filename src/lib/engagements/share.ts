import { COMPANY } from '@/config/company';
import { ClientEngagement } from './types';

/**
 * Generates ready-to-copy client invitation email text for manual dispatch.
 * Safe for use in client components and server components.
 */
export function generatePortalEmailCopyText(engagement: Pick<ClientEngagement, 'engagement_ref' | 'company_name' | 'contact_name' | 'project_title'>): string {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || COMPANY.websiteUrl).replace(/\/$/, '');
  const portalUrl = `${siteUrl}/engagement/${engagement.engagement_ref}`;
  const workspaceUrl = `${siteUrl}/client/login?ref=${engagement.engagement_ref}`;

  return `Subject: LIT | Your Client Lifecycle Portal & Workspace: ${engagement.project_title} (${engagement.engagement_ref})

Dear ${engagement.contact_name || 'Client Partner'},

Your dedicated client portals for ${engagement.company_name} are now live and ready to access. Below are your official private invitation links:

1. CLIENT ENGAGEMENT PORTAL:
${portalUrl}

2. CLIENT ENTERPRISE WORKSPACE & DASHBOARD:
${workspaceUrl}

Engagement Reference: ${engagement.engagement_ref}
Project Scope: ${engagement.project_title}
Authorized Organization: ${engagement.company_name}

ABOUT YOUR CLIENT ENGAGEMENT PORTAL:
Through your engagement portal you can follow every step of the project:
1. Requirements: your checklist and discovery answers
2. Quotation & acceptance: review the itemised quote and accept it
3. Agreement: sign online; the signed document gets a SHA-256 verification code
4. Advance payment: pay online through Cashfree; your invoice and receipt are emailed automatically
5. Onboarding & technical plan: share access details securely; we confirm the build plan
6. Development & milestones: track progress and request changes
7. Delivery & acceptance: review the delivered work
8. Final payment & handover: pay the balance online; code, credentials and documentation are handed over
9. Support & maintenance: optional Maintenance & Care plan

ABOUT YOUR CLIENT WORKSPACE:
Your workspace dashboard provides continuous access to deliverables, progress, change requests, invoices and project documents.

PAYMENTS & REGISTRATION:
- All payments are made online through Cashfree Payments. Every payment gets a GST invoice and receipt automatically.
- MSME registered enterprise: ${COMPANY.registration.msmeUdyamNumber} (Eachanari, Coimbatore, Tamil Nadu).

If you have any questions or require revisions, please reply directly to this email or visit your portal at ${portalUrl}.

Warm regards,
Vikash Saravanan, Founder
Logic Intelligence Technologies
${COMPANY.websiteUrl}
Email: ${COMPANY.email} | Phone: ${COMPANY.phone}
`;
}

/**
 * Generates formatted WhatsApp share text.
 * Safe for use in client components and server components.
 */
export function generatePortalWhatsAppText(engagement: Pick<ClientEngagement, 'engagement_ref' | 'company_name' | 'contact_name'>): string {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || COMPANY.websiteUrl).replace(/\/$/, '');
  const portalUrl = `${siteUrl}/engagement/${engagement.engagement_ref}`;
  const workspaceUrl = `${siteUrl}/client/login?ref=${engagement.engagement_ref}`;

  return `Hello ${engagement.contact_name}, your official Client Portals for ${engagement.company_name} are ready.\n\n1. Engagement portal: ${portalUrl}\n2. Client Workspace Dashboard: ${workspaceUrl}\n\n(Ref: ${engagement.engagement_ref})`;
}

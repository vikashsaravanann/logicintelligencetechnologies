import { COMPANY } from "@/config/company";
import type { AgreementClauseSection } from "./agreement-catalog";
import type { AgreementRenderContext, ExtendedAgreementDefinition } from "./extended-catalog";

/**
 * LIT/40 — Exclusive Technology Partner & Payment Processing Agreement between
 * Logic Intelligence Technologies and Coimbatore Startup Community (CSC).
 *
 * Bilateral: LIT issues it (represented by its Founder & CEO) and CSC's Founder &
 * President counter-signs through the secure agreement link.
 */

const PRIOR_MANDATE = {
  reference: "CSC-AGR-2026-249A12",
  effective: "1 November 2026",
  signedOn: "27 November 2026",
  sha256: "9727ae66645c1bbdd2414981175a9d4152afff2a4a67fae2d14b39a230739214",
};

const CSC_PLATFORM = "https://csc.logicintelligencetechnologies.in";
const VERIFY_URL = `${COMPANY.websiteUrl.replace(/\/$/, "")}/verify-agreement`;

function prettyDate(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return value;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function inr(n: number): string {
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

const FEE_EXAMPLES = [500, 799, 1000, 1500, 2000].map((price) => [
  inr(price),
  inr(Math.round(price * 0.04 * 100) / 100),
  inr(Math.round(price * 0.96 * 100) / 100),
]);

function clauses(ctx: AgreementRenderContext): AgreementClauseSection[] {
  const lit = COMPANY.legalName;
  const csc = (ctx.recipientOrg || "Coimbatore Startup Community").replace(/\s*\(CSC\)\s*$/i, "");
  return [
    {
      id: "csc-01",
      number: "01",
      title: "Parties, Recitals & Appointment",
      body: `This Exclusive Technology Partner & Payment Processing Agreement ("Agreement", Reference: ${ctx.referenceCode}) is made between ${lit} ("LIT"), an MSME enterprise registered under Udyam number ${COMPANY.registration.msmeUdyamNumber}, of ${COMPANY.address}, represented by ${COMPANY.founder.name}, Founder & Chief Executive Officer; and ${csc} ("CSC"), a non-profit startup community based in Coimbatore, Tamil Nadu, represented by ${ctx.recipientName}, ${ctx.recipientRole} (${ctx.recipientEmail}). LIT and CSC are each a "Party" and together the "Parties".`,
      bullets: [
        `1.1 Relationship to the earlier mandate. This Agreement builds on the initial mandate ${PRIOR_MANDATE.reference} (effective ${PRIOR_MANDATE.effective}; accepted by ${COMPANY.founder.name} on ${PRIOR_MANDATE.signedOn}; SHA-256 ${PRIOR_MANDATE.sha256}). Where the two differ, this Agreement prevails. This Agreement takes effect from ${prettyDate(ctx.effectiveDate)}, continues until terminated under Section 10, and renews automatically each year.`,
        `1.2 Appointment. CSC appoints LIT as its sole and exclusive Official Technology Partner for all CSC digital properties, including ${CSC_PLATFORM.replace("https://", "")} and any future CSC domains, websites, member databases, digital membership ID systems, and event registration, ticketing, payment and check-in systems (together, the "Platform").`,
        "1.3 Exclusivity during the term. While this Agreement is in force, CSC shall not appoint or engage any other software agency, IT consultancy, freelance developer or technology partner to build, host, manage, copy or co-brand the Platform, without LIT's prior written consent. This covenant protects the security and integrity of a single shared Platform, applies only during the term of this Agreement, and places no restriction on CSC after termination.",
        "1.4 Independent parties. The words \"partner\" and \"partnership\" describe a working relationship only. Nothing in this Agreement creates a legal partnership, joint venture, agency or employment relationship, and neither Party may bind the other.",
      ],
      mandatoryAck: true,
    },
    {
      id: "csc-02",
      number: "02",
      title: "Scope of Technical Services",
      body: "LIT shall provide the following services for the Platform, using commercially reasonable care and skill:",
      bullets: [
        "2.1 Platform engineering: design, development, deployment, scaling and maintenance of the CSC Circle web platform (Next.js App Router, server-side caching, Supabase PostgreSQL with row-level security).",
        "2.2 Digital membership IDs: CSC Circle digital membership ID cards with dynamic QR codes and SHA-256 signed credentials, Apple Wallet (.pkpass) and Google Wallet passes, and offline verification.",
        "2.3 Events: paid and unpaid event registration, payment gateway checkout, attendee verification, on-ground QR check-in, and attendance logs.",
        "2.4 Communications: transactional email, email/SMS one-time passwords, WhatsApp notifications where enabled, automated payment reconciliation, and digital receipts.",
        "2.5 Change requests: new features outside this scope are scoped and agreed in writing before work starts.",
      ],
    },
    {
      id: "csc-03",
      number: "03",
      title: "Pro Bono Engineering & Infrastructure Costs",
      body: "LIT contributes core engineering and ongoing technical platform management pro bono, as CSC's Official Technology Partner. No recurring software licence or development fee is charged for the services in Section 2.",
      bullets: [
        "3.1 Domains are CSC's cost. CSC alone pays for every domain name purchase, registration, annual renewal, and any SSL or DNS charge for CSC digital properties. CSC shall provide the domain, or the funds for it, before LIT configures it. LIT has no obligation to buy or renew any domain from its own funds.",
        "3.2 Third-party usage costs. Usage beyond LIT's baseline allocation — including high-volume WhatsApp Business API or SMS credits, upgraded cloud database or storage tiers, and third-party subscriptions requested by CSC — is paid by CSC directly to the vendor, or reimbursed to LIT at actual vendor cost with the vendor invoice. LIT gives notice before any such cost is incurred.",
        "3.3 Ownership of domains. Domains bought by CSC are registered in CSC's name and remain CSC's property.",
      ],
      mandatoryAck: true,
    },
    {
      id: "csc-04",
      number: "04",
      title: "Paid Event Fee Policy (Online and Offline)",
      body: `This Section applies to every paid CSC event — online or offline — whose registrations or ticket payments are processed through the Platform (${CSC_PLATFORM}).`,
      bullets: [
        "4.1 Payment gateway and platform processing fee: 4.0% of the gross ticket price on each successful paid transaction, for every price tier. This fee covers the payment gateway's charges (MDR) and the GST the gateway charges on them, the paid-ticketing database and server upkeep, automated webhook payment verification and reconciliation, and automated digital receipts with unique payment reference IDs.",
        "4.2 Optional financial reporting package: ₹499.00 per event, only when CSC or an event organiser asks for it. It comprises (a) Financial Reporting Fee ₹199.00 — consolidated event financial summary, gross-to-net statement and partner revenue-split calculation; (b) Payment Reconciliation Fee ₹150.00 — transaction-by-transaction audit against gateway settlement batches, UTR/reference matching and payout validation; and (c) Data Handling & Document Handover Fee ₹150.00 — registration ledger export and an organised bundle of all invoices, receipts and payment references.",
        "4.3 Opt-out. The ₹499.00 package is entirely optional. If CSC does not request it for an event, ₹0 is charged under clause 4.2 and only the 4.0% fee in clause 4.1 applies.",
        "4.4 Settlement. Online payments follow the gateway's standard T+2 settlement cycle (a payment made on day T settles on day T+2, excluding bank holidays). LIT hands over the net payout — with the report, ledger and receipts where the package was chosen — promptly after all settlement batches for the event are credited.",
        "4.5 Revenue splits. Net event revenue is split as agreed for each event between the participating organisations (for example 50% / 50% for two, or 33.33% each for three, with any ₹0.01 rounding difference reconciled to the lead organiser). A request that needs new split logic or database restructuring is quoted separately and approved in writing before work starts.",
        "4.6 Event sign-off. At least 48 hours before paid ticketing opens, CSC confirms in writing (email is sufficient): (a) ticket prices and tiers, (b) partner split ratios, (c) the registration cut-off date, and (d) Option A (4.0% fee plus the ₹499.00 reporting package) or Option B (4.0% fee only).",
        "4.7 Refunds and chargebacks. Gateway charges and the 4.0% fee on a processed transaction are not refundable. CSC is responsible for event cancellations, participant refunds, chargebacks and payment disputes, and the refunded amount is adjusted against CSC's payout.",
        "4.8 Taxes. Logic Intelligence Technologies is not registered for GST at present, so no GST is added to the fees in this Section. If LIT registers for GST, GST at the applicable rate will be added and shown on its invoices from the date of registration, with written notice to CSC.",
      ],
      table: {
        headers: ["Ticket price", "4.0% fee", "Net before split"],
        rows: FEE_EXAMPLES,
      },
      mandatoryAck: true,
    },
    {
      id: "csc-05",
      number: "05",
      title: "Service Levels & Maintenance",
      body: "LIT targets 99.5% monthly availability for the Platform, with health monitoring, error alerts and incident response.",
      bullets: [
        "5.1 Planned maintenance is scheduled off-peak, with advance notice to CSC.",
        "5.2 Emergency maintenance may be carried out without notice during an active security threat, attack, critical vulnerability or upstream outage, with a summary to CSC afterwards.",
        "5.3 Service providers. The Platform runs on third-party providers, including Vercel (hosting), Supabase on AWS (database and storage), Upstash (Redis), Cashfree Payments (payments), and Google Workspace and SMS/WhatsApp providers (messages). LIT is not liable for outages of these providers or for force majeure events, but will work to restore service as quickly as possible.",
        "5.4 The availability target is a service goal, not a financial guarantee; no service credits apply to pro bono services.",
      ],
    },
    {
      id: "csc-06",
      number: "06",
      title: "Intellectual Property & Attribution",
      body: `All source code, architecture, database schemas, algorithms, UI component libraries, automation workflows and developer tooling created or used by LIT — before or during this Agreement — remain the sole intellectual property of ${lit}.`,
      bullets: [
        "6.1 Licence to CSC. LIT grants CSC a non-exclusive, non-transferable licence to use the Platform for CSC's activities while this Agreement is in force. The licence ends when this Agreement ends.",
        "6.2 CSC's brand and content. CSC keeps sole ownership of its name, logo, member data, articles, event photos and other content it supplies, and grants LIT a licence to use them only to run the Platform.",
        `6.3 Attribution. CSC shall display "Official Technology Partner: ${lit} (LIT)" in the Platform footer, on member ID verification pages, on event tickets and on official website credits.`,
        "6.4 Reference. LIT may name CSC as a partner and describe the Platform in its portfolio, without sharing any member personal data.",
      ],
      mandatoryAck: true,
    },
    {
      id: "csc-07",
      number: "07",
      title: "Data Protection, Security & Confidentiality",
      body: "Under the Digital Personal Data Protection Act, 2023, CSC is the Data Fiduciary for its members' personal data and LIT is its Data Processor, processing that data only on CSC's documented instructions and only to run the Platform.",
      bullets: [
        "7.1 Security. LIT applies encryption at rest (AES-256, as provided by its cloud providers), encrypted connections in transit (TLS 1.2 or higher), role-based access with row-level security, and audit logs.",
        "7.2 No sale of data. LIT shall not sell, rent or otherwise monetise member personal data, or use it for any purpose other than the Platform.",
        "7.3 Breach notice. LIT shall notify CSC without undue delay, and in any case within 72 hours of becoming aware, of a personal data breach affecting the Platform, and shall help CSC meet its notice duties to the Data Protection Board and affected members.",
        "7.4 Consent and notices. CSC is responsible for the privacy notices and consents shown to its members; LIT provides the technical means to display and record them.",
        "7.5 Confidentiality. Each Party keeps the other's non-public information — including source code, credentials, keys, financial statements and internal communications — confidential, during this Agreement and after it ends.",
      ],
    },
    {
      id: "csc-08",
      number: "08",
      title: "Warranties & Limitation of Liability",
      body: "Each Party confirms that it has the authority to enter into this Agreement and that the person signing for it is authorised to do so.",
      bullets: [
        "8.1 Except as stated in this Agreement, the Platform is provided as is, and LIT gives no other warranties, express or implied.",
        "8.2 Each Party's total liability under this Agreement is capped at the total fees actually received by LIT from CSC under this Agreement in the six (6) months before the claim arose.",
        "8.3 Neither Party is liable for indirect or consequential loss, including loss of profit, revenue or goodwill.",
        "8.4 The cap and exclusions do not apply to breach of confidentiality, infringement of the other Party's intellectual property, or fraud.",
      ],
    },
    {
      id: "csc-09",
      number: "09",
      title: "Force Majeure",
      body: "Neither Party is liable for delay or failure caused by events beyond its reasonable control, including natural disasters, epidemics, government action, war, civil unrest, power or internet failure, or the failure of a third-party provider, provided it notifies the other Party promptly and resumes performance as soon as practicable.",
    },
    {
      id: "csc-10",
      number: "10",
      title: "Term, Termination & 90-Day Transition",
      body: "This Agreement continues until terminated. Either Party may terminate it by giving ninety (90) days' written notice to the other.",
      bullets: [
        "10.1 Either Party may terminate immediately by written notice if the other commits a material breach that remains unremedied thirty (30) days after written notice of it.",
        "10.2 During the notice period LIT keeps the Platform running and settles all pending event payouts and reports.",
        "10.3 On termination LIT provides CSC, within thirty (30) days, with an export of CSC's member records and event registration data in standard CSV or JSON format, and then deletes CSC's personal data from the Platform, except where the law requires it to be kept.",
        "10.4 LIT keeps all of its source code, architecture and other intellectual property. Clauses on fees already earned, confidentiality, intellectual property, liability and disputes survive termination.",
      ],
    },
    {
      id: "csc-11",
      number: "11",
      title: "Governing Law & Disputes",
      body: "This Agreement is governed by the laws of India.",
      bullets: [
        "11.1 The Parties shall first try to settle any dispute by good-faith discussion between their authorised representatives within thirty (30) days.",
        "11.2 Any dispute not settled is referred to a sole arbitrator appointed by mutual agreement under the Arbitration and Conciliation Act, 1996. The seat and venue of arbitration is Coimbatore, Tamil Nadu, and the language is English.",
        "11.3 Subject to the arbitration clause, the courts at Coimbatore, Tamil Nadu have exclusive jurisdiction.",
      ],
    },
    {
      id: "csc-12",
      number: "12",
      title: "General Terms & Electronic Execution",
      body: "This Agreement, with its schedules and the earlier mandate referred to in clause 1.1, is the entire agreement between the Parties on its subject.",
      bullets: [
        "12.1 Changes to this Agreement must be agreed in writing by both Parties. Email confirmation from each Party's authorised representative is sufficient for event sign-offs under clause 4.6.",
        `12.2 Notices are given by email: to LIT at ${COMPANY.email}, and to CSC at ${ctx.recipientEmail}, or to any address a Party later notifies in writing.`,
        "12.3 If any provision is held invalid, the rest of this Agreement remains in force.",
        "12.4 Neither Party may assign this Agreement without the other's written consent, except LIT may assign it to a successor entity (including a private limited company it incorporates) that takes over its business, with notice to CSC.",
        "12.5 Any stamp duty payable on this Agreement shall be borne equally by the Parties.",
        `12.6 Electronic execution. This Agreement is executed electronically and is valid under Section 10A of the Information Technology Act, 2000 and the Indian Contract Act, 1872. LIT executes it by issuing it through its digital agreement system, signed by ${COMPANY.founder.name}, Founder & CEO. CSC executes it when ${ctx.recipientName}, ${ctx.recipientRole}, accepts it through the secure agreement link. On counter-signature, the system records the time (UTC), IP address and device details, seals the exact text with a SHA-256 hash, and emails the signed copy to both Parties. Anyone can check that hash at ${VERIFY_URL}.`,
      ],
      mandatoryAck: true,
    },
  ];
}

export const CSC_TECHNOLOGY_PARTNER_AGREEMENT: ExtendedAgreementDefinition = {
  type: "csc-technology-partner",
  code: "LIT/40",
  referencePrefix: "DIG-CSC",
  category: "contractor_partner",
  categoryLabel: "Contractors & Partners",
  title: "Exclusive Technology Partner & Payment Processing Agreement",
  subtitle:
    "Logic Intelligence Technologies × Coimbatore Startup Community: pro bono platform engineering, CSC-paid domains, and the paid-event fee policy (4.0% per transaction; optional ₹499 reporting).",
  defaultRoleLabel: "Founder & President",
  legalFrameworks: [
    "Section 10A IT Act 2000",
    "Indian Contract Act 1872",
    "DPDP Act 2023",
    "Arbitration and Conciliation Act 1996",
  ],
  roleSpecificClauses: clauses,
};

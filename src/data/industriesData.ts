export interface IndustryData {
  slug: string;
  title: string;
  subtitle: string;
  iconName: string;
  summary: string;
  challenges: string[];
  solutions: string[];
  features: string[];
  compliance: string[];
}

export const industriesData: IndustryData[] = [
  {
    slug: "healthcare",
    title: "Healthcare & MedTech Systems",
    subtitle: "HIPAA- and DPDP-Aware Medical Platforms & Patient Records",
    iconName: "Activity",
    summary: "Engineering secure, real-time clinical workflows, electronic health records (EHR), telemedicine platforms, and AI-assisted medical diagnostic interfaces.",
    challenges: [
      "Strict data privacy regulations and patient confidential records",
      "Fragmented legacy software across hospital departments",
      "Latency during live telemedicine consultations"
    ],
    solutions: [
      "End-to-end encrypted telemetry and FHIR/HL7 interoperability",
      "Automated clinical scheduling and patient onboarding portals",
      "AI-driven triage assistance and triage document summarization"
    ],
    features: [
      "Doctor & Patient Portals",
      "E-Prescription & Pharmacy API Integration",
      "Remote Health Monitoring Dashboards",
      "Secure Multi-Tenant Clinic Management"
    ],
    compliance: ["HIPAA (US)", "DPDP Act 2023", "ISO 27001 practices"]
  },
  {
    slug: "education",
    title: "Education & EdTech Platforms",
    subtitle: "High-Capacity Learning Management Systems & Virtual Classrooms",
    iconName: "GraduationCap",
    summary: "Architecting interactive educational platforms, proctored examination portals, AI grading systems, and student lifecycle management software.",
    challenges: [
      "Handling massive concurrent traffic spikes during live classes and exams",
      "Lack of engagement in asynchronous e-learning modules",
      "Manual administrative overhead in grading and attendance"
    ],
    solutions: [
      "WebRTC-powered live lecture streaming with low-latency chat",
      "Interactive quiz builders with automated AI evaluation",
      "Centralized student fee collection with automated receipt generation"
    ],
    features: [
      "LMS Course Builder & Video Vault",
      "Automated Attendance via Computer Vision / QR",
      "Parent-Teacher Engagement Mobile App",
      "Certificate Generation & Blockchain Verification"
    ],
    compliance: ["FERPA (US)", "COPPA (US)"]
  },
  {
    slug: "retail",
    title: "Retail & E-Commerce Infrastructure",
    subtitle: "Omnichannel POS, High-Velocity Online Stores & Inventory Sync",
    iconName: "ShoppingBag",
    summary: "Transforming retail businesses with multi-store inventory synchronization, high-converting digital storefronts, and automated logistics integration.",
    challenges: [
      "Stock mismatches between physical retail outlets and digital storefronts",
      "Cart abandonment caused by checkout friction or slow load speeds",
      "Complex multi-tier promotional pricing and discounting logic"
    ],
    solutions: [
      "Real-time event-driven inventory synchronization across warehouses",
      "Headless e-commerce architecture guaranteeing sub-second page loads",
      "Unified payment processing with UPI, cards, and Buy-Now-Pay-Later"
    ],
    features: [
      "Custom Headless E-Commerce Frontends",
      "Cloud POS Integration",
      "Automated WhatsApp Order Updates",
      "Dynamic Product Recommendation Engine"
    ],
    compliance: ["PCI-DSS via certified gateways", "TLS encryption"]
  },
  {
    slug: "manufacturing",
    title: "Manufacturing & Supply Chain ERP",
    subtitle: "Production Scheduling, IoT Tracking & Warehouse Automation",
    iconName: "Factory",
    summary: "Empowering industrial enterprises with real-time shop floor visibility, supply chain telemetry, predictive equipment maintenance, and ERP automation.",
    challenges: [
      "Unplanned machinery downtime stalling critical production lines",
      "Paper-based dispatch logs creating shipping delays and disputes",
      "Lack of real-time material tracking across multi-stage assembly"
    ],
    solutions: [
      "IoT telemetry ingestion pipelines streaming equipment metrics",
      "Custom ERP software with barcode/RFID dispatch verification",
      "Predictive analytics forecasting raw material procurement needs"
    ],
    features: [
      "Shop Floor Work-Order Management",
      "Inventory & Batch Tracking",
      "Vendor Portal & Purchase Order Automation",
      "Machinery Health Monitoring"
    ],
    compliance: ["Industry 4.0", "Role-based access & audit trails"]
  },
  {
    slug: "finance",
    title: "Financial Technology & Banking",
    subtitle: "Automated Invoicing, Payment Gateways & Compliance Ledgers",
    iconName: "Landmark",
    summary: "Building robust FinTech applications, micro-lending platforms, automated reconciliations, and cryptographic transaction ledgers.",
    challenges: [
      "Strict financial auditability and tamper-proof ledgering",
      "High fraud risk during user verification and fund disbursement",
      "Complex regulatory reporting cycles"
    ],
    solutions: [
      "Double-entry bookkeeping database architecture with immutable audit logs",
      "Automated KYC/AML verification with document scanning OCR",
      "Instant bank payout integration via NPCI / IMPS / bank payout rails"
    ],
    features: [
      "Automated Invoicing & Collections Engine",
      "KYC Document Verification Pipeline",
      "Real-Time Fraud Detection Heuristics",
      "Multi-Currency Wallet Architecture"
    ],
    compliance: ["RBI guidelines", "PCI-DSS via certified gateways", "GDPR / DPDP Act 2023"]
  },
  {
    slug: "startups",
    title: "High-Growth Startups & Scaleups",
    subtitle: "Rapid MVP Prototyping, Scalable Backend Foundations & Cloud Cost Control",
    iconName: "Rocket",
    summary: "Helping founders launch validated MVPs in weeks, not months, while establishing cloud architecture that gracefully scales to hundreds of thousands of users.",
    challenges: [
      "Limited runway requiring rapid execution to achieve product-market fit",
      "Technical debt from outsourced prototypes that cannot scale",
      "High cloud infrastructure bills without architecture optimization"
    ],
    solutions: [
      "4-week MVP development sprint with modern Next.js/Supabase foundations",
      "Serverless architecture keeping baseline hosting costs near zero",
      "Built-in telemetry, conversion tracking, and analytics from Day 1"
    ],
    features: [
      "Production-Ready SaaS Starter Kits",
      "Subscription Billing & Tier Access Control",
      "AI Co-Pilots & Workflow Automation",
      "Investor-Ready Tech Architecture Diagrams"
    ],
    compliance: ["Scalable Microservices", "Modern CI/CD"]
  },
  {
    "slug": "hospitality-travel",
    "title": "Hospitality & Travel",
    "subtitle": "Hotel, Resort & Travel Agency Websites with Online Enquiries and Quotes",
    "iconName": "Plane",
    "summary": "Websites and booking tools for hotels, homestays, resorts and travel agencies: room galleries, booking enquiries, live trip quotations and WhatsApp follow-up.",
    "challenges": [
      "Guests book through marketplaces that take a large commission",
      "Enquiries arrive on WhatsApp, calls and email with no single record",
      "Travel quotes take hours to prepare by hand"
    ],
    "solutions": [
      "A fast direct-booking website with room and package pages",
      "A live trip cost calculator that produces a quotation in minutes",
      "Every enquiry captured in one inbox with WhatsApp follow-up"
    ],
    "features": [
      "Room & package galleries",
      "Booking enquiry with advance online payment",
      "Live travel quotation calculator",
      "Google Maps, reviews and WhatsApp chat"
    ],
    "compliance": [
      "DPDP Act 2023",
      "Secure online payments via Logic Intelligence Technologies"
    ]
  },
  {
    "slug": "restaurants-food",
    "title": "Restaurants & Food Businesses",
    "subtitle": "Online Ordering, Kitchen Screens and Billing for Restaurants and Cloud Kitchens",
    "iconName": "UtensilsCrossed",
    "summary": "Ordering and operations software for restaurants, cafés and cloud kitchens: your own online ordering, a kitchen display, table QR menus and GST billing.",
    "challenges": [
      "Delivery apps charge high commissions on every order",
      "Orders from several outlets and channels get missed in the kitchen",
      "Billing and stock are tracked on paper or in separate tools"
    ],
    "solutions": [
      "Your own ordering website and QR menu with UPI payments",
      "One kitchen screen for orders from every outlet",
      "Billing, GST invoices and daily sales reports in one place"
    ],
    "features": [
      "Online ordering & QR table menus",
      "Kitchen display system",
      "GST billing & daily reports",
      "WhatsApp order updates"
    ],
    "compliance": [
      "DPDP Act 2023",
      "GST-ready invoices"
    ]
  },
  {
    "slug": "real-estate",
    "title": "Real Estate & Builders",
    "subtitle": "Property Listings, Lead Capture and CRM for Builders and Agents",
    "iconName": "Building2",
    "summary": "Websites and CRM for builders, brokers and property agents: project and listing pages, site-visit booking and a lead pipeline your sales team actually uses.",
    "challenges": [
      "Leads from portals, ads and walk-ins are scattered and go cold",
      "Sales teams follow up late or not at all",
      "Project information is hard to keep current across channels"
    ],
    "solutions": [
      "Listing and project pages with enquiry and site-visit booking",
      "A CRM pipeline with follow-up reminders for every lead",
      "AI chat on WhatsApp and the website to answer buyers 24/7"
    ],
    "features": [
      "Property & project listings",
      "Site-visit booking",
      "Lead CRM with reminders",
      "WhatsApp AI assistant"
    ],
    "compliance": [
      "DPDP Act 2023",
      "Consent-based lead capture"
    ]
  },
  {
    "slug": "professional-services",
    "title": "Professional Services",
    "subtitle": "CRM, Billing and Client Portals for Consultants, Agencies and Firms",
    "iconName": "Briefcase",
    "summary": "Software for consultants, agencies, CA and legal firms: client onboarding, CRM, quotations, GST billing and a secure client portal for documents.",
    "challenges": [
      "Client details, documents and invoices are spread across email and spreadsheets",
      "Quotations and invoices take too long to prepare",
      "Clients keep asking for status updates"
    ],
    "solutions": [
      "One CRM for leads, clients and follow-ups",
      "Quotations and GST invoices generated in minutes with online payment links",
      "A client portal for documents, status and payments"
    ],
    "features": [
      "Lead & client CRM",
      "Quotations, GST invoices and payment links",
      "Secure client document portal",
      "Appointment booking"
    ],
    "compliance": [
      "DPDP Act 2023",
      "Role-based access control"
    ]
  }
];

/** Distinct card visuals, all self-hosted (no third-party hotlinks). */
const INDUSTRY_VISUALS: Record<string, string> = {
  healthcare: "/images/work/mediconnect.jpg",
  education: "/images/industries/education.jpg",
  retail: "/images/industries/retail.jpg",
  manufacturing: "/assets/jobs/studio-hero.jpg",
  finance: "/images/services/billing-software.jpg",
  startups: "/images/company/company-story-02.jpg",
  "hospitality-travel": "/images/work/work-luxe-interiors.webp",
  "restaurants-food": "/images/work/work-freshbite.webp",
  "real-estate": "/images/work/greenleaf.jpg",
  "professional-services": "/assets/jobs/sales-room.jpg",
};

export function getIndustryVisual(slug: string): string {
  return INDUSTRY_VISUALS[slug] ?? "/images/company/company-story-01.jpg";
}

export function getIndustryBySlug(slug: string) {
  return industriesData.find((i) => i.slug === slug);
}

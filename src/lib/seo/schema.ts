import { LOGIC_MODELS } from "@/config/logic-models";
import { productsData } from "@/data/productsData";
import { OPEN_ROLES } from "@/data/jobsRolesData";
import { SERVICE_STARTER_PLANS } from "@/config/catalog";
import { COMPANY } from "@/config/company";
import { FOUNDER } from "@/config/founder";
import { packagesData } from "@/data/packagesData";

export const SITE = COMPANY.websiteUrl.replace(/\/$/, "");
export const LOGO_48 = `${SITE}/icon-48.png`;
export const LOGO_192 = `${SITE}/icon-192.png`;
export const LOGO_512 = `${SITE}/icon.png`;
export const ORG_ID = `${SITE}/#organization`;
export const WEBSITE_ID = `${SITE}/#website`;
export const FOUNDER_ID = `${SITE}/#founder`;
export const CSC_ID = `${SITE}/partners/csc-circle#organization`;
const PRODUCT_IDS = productsData.map((p) => productId(p.slug));

export function productId(slug: string) {
  return slug === "lit-healthcare" ? `${SITE}/healthcare#product` : `${SITE}/products/${slug}#product`;
}

const COMPANY_SUMMARY =
  "Logic Intelligence Technologies (LIT) is an MSME-registered AI and software engineering company in Coimbatore, Tamil Nadu, India, founded by Vikash Saravanan. It offers 20 services with published starting prices, from websites and custom software to AI agents, and builds its own products: Logic Voice, Health Care, Groundline and Campus Drivers.";

export function breadcrumb(items: Array<{ name: string; path: string }>) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.path.startsWith("http") ? item.path : `${SITE}${item.path}`,
    })),
  };
}

export function itemListNode(
  name: string,
  items: Array<{ name: string; path: string }>
) {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: item.path.startsWith("http") ? item.path : `${SITE}${item.path}`,
    })),
  };
}

export function organizationNode() {
  return {
    "@type": ["Organization", "Corporation", "LocalBusiness"],
    "@id": ORG_ID,
    name: "Logic Intelligence Technologies",
    alternateName: "Logic Intelligence Technologies",
    url: SITE,
    email: COMPANY.email,
    telephone: COMPANY.phone,
    image: LOGO_512,
    logo: {
      "@type": "ImageObject",
      "@id": `${SITE}/#logo`,
      url: LOGO_192,
      contentUrl: LOGO_192,
      width: 192,
      height: 192,
      caption: "Logic Intelligence Technologies",
    },
    description: COMPANY_SUMMARY,
    identifier: {
      "@type": "PropertyValue",
      propertyID: "Udyam Registration Number (MSME, Government of India)",
      value: COMPANY.registration.msmeUdyamNumber,
    },
    slogan: COMPANY.tagline,
    knowsAbout: [
      "Full-stack web development", "Custom software development", "SaaS development",
      "AI agents", "AI chatbots", "AI voice agents", "Workflow automation", "CRM software",
      "E-commerce development", "Mobile app development", "Healthcare software", "SEO",
    ],
    owns: PRODUCT_IDS.map((id) => ({ "@id": id })),
    foundingDate: "2025",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Coimbatore",
      addressRegion: "Tamil Nadu",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 11.0168,
      longitude: 76.9558,
    },
    areaServed: ["Coimbatore", "Tamil Nadu", "India", "Global"],
    sameAs: [
      COMPANY.linkedinUrl,
      COMPANY.instagramUrl,
      COMPANY.twitterUrl,
      COMPANY.facebookUrl,
      COMPANY.youtubeUrl,
      COMPANY.telegramUrl,
      COMPANY.threadsUrl,
    ].filter(Boolean),
    founder: { "@id": FOUNDER_ID },
    employee: { "@id": FOUNDER_ID },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "sales",
        telephone: COMPANY.phone,
        email: COMPANY.contactEmail,
        availableLanguage: ["English", "Tamil"],
      },
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        telephone: COMPANY.phone,
        email: COMPANY.supportEmail,
        availableLanguage: ["English", "Tamil"],
      },
    ],
  };
}

export function websiteNode() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE,
    name: COMPANY.displayName,
    description: COMPANY.tagline,
    publisher: { "@id": ORG_ID },
    inLanguage: "en-IN",
  };
}

export function founderNode() {
  return {
    "@type": "Person",
    "@id": FOUNDER_ID,
    name: FOUNDER.name,
    alternateName: FOUNDER.alternateNames,
    url: `${SITE}/about/founder`,
    jobTitle: "Founder and Chief Executive Officer",
    hasOccupation: [
      { "@type": "Occupation", name: "Founder and Chief Executive Officer", occupationLocation: { "@type": "City", name: "Coimbatore" } },
      { "@type": "Occupation", name: "Chief Technology Officer, Coimbatore Startup Community (CSC)" },
    ],
    affiliation: [{ "@id": CSC_ID }],
    description: FOUNDER.shortBio,
    image: {
      "@type": "ImageObject",
      url: FOUNDER.imageUrl,
    },
    worksFor: [{ "@id": ORG_ID }, { "@id": CSC_ID }],
    nationality: { "@type": "Country", name: "India" },
    homeLocation: { "@type": "City", name: "Coimbatore, Tamil Nadu, India" },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: FOUNDER.education.institution,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Coimbatore",
        addressRegion: "Tamil Nadu",
        addressCountry: "IN",
      },
    },
    knowsAbout: [
      ...FOUNDER.expertise.programmingLanguages,
      ...FOUNDER.expertise.backendAndApiEngineering,
      ...FOUNDER.expertise.frontendEngineering,
      ...FOUNDER.expertise.databaseAndCloudInfrastructure,
      ...FOUNDER.expertise.automationAndAi,
    ],
    sameAs: [
      `${SITE}/about/founder`,
      FOUNDER.linkedinUrl,
      FOUNDER.instagramUrl,
      FOUNDER.companyUrl,
    ],
  };
}

export function faqPage(url: string, pairs: Array<{ q: string; a: string }>) {
  return {
    "@type": "FAQPage",
    url,
    mainEntity: pairs.map((p) => ({
      "@type": "Question",
      name: p.q,
      acceptedAnswer: { "@type": "Answer", text: p.a },
    })),
  };
}

export function packageOffers() {
  return {
    "@type": "ItemList",
    name: "LOGIC INTELLIGENCE TECHNOLOGIES packages",
    itemListElement: packagesData.map((pack, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Service",
        name: pack.title,
        description: pack.subtitle,
        url: `${SITE}/packages/${pack.slug}`,
        provider: { "@id": ORG_ID },
        areaServed: "IN",
        offers: {
          "@type": "Offer",
          priceCurrency: "INR",
          price: pack.pricePaise / 100,
          availability: "https://schema.org/InStock",
          url: `${SITE}/packages/${pack.slug}`,
        },
      },
    })),
  };
}


export const HOW_TO_STEPS = [
  { name: "Book a ₹49 consultation", text: "Share goals, constraints, and timeline." },
  { name: "Review the architecture plan", text: "Review the itemised quotation, sign the agreement and pay online." },
  {
    name: "Go live and hand over source",
    text: "DNS, SSL, Search Console, and repository on full payment.",
  },
];

export const PACKAGES_FAQ: Array<{ q: string; a: string }> = [
  {
    q: "What is included in the Digital Launch Pack?",
    a: "A business website of up to 5 pages with domain, hosting and SSL set up, SEO basics, WhatsApp, Google Maps, a contact form and 1 month of support. Starting from ₹29,999.",
  },
  {
    q: "Can packages be customized?",
    a: "Yes. Fixed-scope packs set a clear floor; Enterprise and custom SOWs expand scope after a discovery call.",
  },
  {
    q: "Do you hand over source code?",
    a: "Yes. On full payment you receive repository access, DNS/SSL guidance, and Search Console setup.",
  },
];

export const JOBS_FAQ: Array<{ q: string; a: string }> = [
  {
    q: "Are these partnership seats or employment roles?",
    a: "Employment and leadership seats. Titles are not for sale. Equity, if any, follows entity formation and performance.",
  },
  {
    q: "Where is the team based?",
    a: "Primary base is Coimbatore / Tamil Nadu, India. Early roles expect in-person collaboration with the founder.",
  },
  {
    q: "How do I apply?",
    a: "Use the application form on the Jobs page or email careers through the company contact channels with a short portfolio and CV.",
  },
];

/** Every open (unfilled) role, as valid JobPosting nodes. */
export function jobPostings(filledRoleIds: ReadonlySet<string> = new Set(), tier?: string) {
  const posted = "2026-12-01";
  const validThrough = "2027-06-30T23:59:59+05:30";
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return OPEN_ROLES.filter((r) => !filledRoleIds.has(r.id) && (!tier || r.tier === tier)).map((role) => {
    const brief = role.brief;
    const description = [
      `<p>${esc(brief?.mission ?? role.summary)}</p>`,
      `<p><strong>Work mode:</strong> Hybrid. Open to applicants across India and worldwide.</p>`,
      `<p><strong>What you will deliver:</strong></p><ul>${role.deliverables.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>`,
      brief?.responsibilities?.length
        ? `<p><strong>Responsibilities:</strong></p><ul>${brief.responsibilities.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>`
        : "",
    ].join("");
    return {
      "@type": "JobPosting",
      "@id": `${SITE}/jobs/apply/${role.id}#job`,
      title: role.title,
      description,
      identifier: { "@type": "PropertyValue", name: "Logic Intelligence Technologies", value: role.id },
      datePosted: posted,
      validThrough,
      employmentType: "FULL_TIME",
      hiringOrganization: { "@type": "Organization", "@id": ORG_ID, name: "Logic Intelligence Technologies", sameAs: SITE, logo: LOGO_512 },
      // Hybrid: an office location plus remote work (Google's documented pattern).
      jobLocation: {
        "@type": "Place",
        address: { "@type": "PostalAddress", addressLocality: "Coimbatore", addressRegion: "Tamil Nadu", addressCountry: "IN" },
      },
      jobLocationType: "TELECOMMUTE",
      applicantLocationRequirements: { "@type": "Country", name: "India" },
      directApply: true,
      url: `${SITE}/jobs/apply/${role.id}`,
    };
  });
}

export const HOWTO_STEPS = HOW_TO_STEPS;

export const DEMO_FAQ: Array<{ q: string; a: string }> = [
  {
    q: "How does the initial consultation work?",
    a: "You pay ₹49 online through Logic Intelligence Technologies, pick a slot, and our technical lead reviews your requirements. We then send an itemised quotation. There are no free demos.",
  },
  {
    q: "How long until a reply?",
    a: "Typically 48–72 hours with next steps after you submit the form.",
  },
  {
    q: "What happens after the consultation?",
    a: "You receive an itemised quotation with an online payment link. You accept it, sign the agreement, and pay the advance. Source and go-live handoff follow full payment.",
  },
];

export const AI_FAQ: Array<{ q: string; a: string }> = [
  {
    q: "What is the LIT AI Agent assistant?",
    a: "The interactive AI Assistant experience for the AI Agent product — a company knowledge workspace for product, packages, and process questions grounded in official materials.",
  },
  {
    q: "Does it replace human support?",
    a: "No. It accelerates answers; complex delivery and sales still go through the team.",
  },
];

export function logicSuperIntelligenceNode() {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE}/logic#product`,
    name: "Logic Super Intelligence",
    alternateName: ["Logic SI", ...LOGIC_MODELS.map((m) => m.label)],
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Multimodal AI Assistant",
    operatingSystem: "Web, iOS, Android",
    brand: { "@type": "Brand", name: "Logic Intelligence Technologies" },
    description:
      `Logic Super Intelligence by Logic Intelligence Technologies unites ${LOGIC_MODELS.map((m) => m.label).join(", ")} in one multimodal workspace with PDF and scanned OCR reading, universal voice input and natural neural speech, live research, coding and token-based plan tiers.`,
    featureList: [
      LOGIC_MODELS.map((m) => m.label).join(", "),
      "PDF, scanned image OCR, DOCX, CSV, HTML and code analysis",
      "Cross-device voice input and natural neural female speech output",
      "Live web research, Deep Research, Canvas and Guided Learning modes",
      "English, Tamil and Tanglish support",
    ],
    url: `${SITE}/logic`,
    creator: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: "0",
      highPrice: "4999",
      offerCount: "4",
      url: `${SITE}/logic`,
    },
  };
}

export function logicVoiceProductNode() {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE}/logicvoice#product`,
    name: "Logic Voice",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    brand: { "@type": "Brand", name: "Logic Intelligence Technologies" },
    description:
      "Logic Voice is a voice-first AI assistant by Logic Intelligence Technologies. It turns natural speech into structured actions and requires human approval before any action that changes data.",
    url: `${SITE}/logicvoice`,
    publisher: { "@id": ORG_ID },
    manufacturer: { "@id": ORG_ID },
  };
}

export function groundlineProductNode() {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE}/groundline#product`,
    name: "Groundline",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    brand: { "@type": "Brand", name: "Logic Intelligence Technologies" },
    description:
      "Groundline is a human-guided vision-to-action AI by Logic Intelligence Technologies. It reads visible facts from a product photo for a typed goal and keeps the person in control of every step.",
    url: `${SITE}/groundline`,
    publisher: { "@id": ORG_ID },
    manufacturer: { "@id": ORG_ID },
  };
}

export function healthcarePlatformNode() {
  return {
    "@type": "SoftwareApplication",
    "@id": `${SITE}/healthcare#product`,
    name: "Health Care",
    applicationCategory: "HealthApplication",
    operatingSystem: "Web",
    brand: {
      "@type": "Brand",
      name: "Logic Intelligence Technologies",
    },
    description:
      "Health Care is a comprehensive hospital and clinic management platform by Logic Intelligence Technologies, providing multi-organization deployment with role-based workspaces, patient management, clinical records, pharmacy, billing, and healthcare operations.",
    url: `${SITE}/healthcare`,
    provider: { "@id": ORG_ID },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: "5999",
      highPrice: "149999",
      offerCount: "4",
      url: `${SITE}/healthcare/plans`,
    },
  };
}

/** Public commercial name: AI Agent. Route kept for SEO continuity. */
export function aiWebsiteAgentsProductNode() {
  return {
    "@type": "Product",
    "@id": `${SITE}/products/ai-website-agents/#product`,
    name: "AI Agent",
    brand: {
      "@type": "Brand",
      name: "Logic Intelligence Technologies",
    },
    description:
      "AI Agent by Logic Intelligence Technologies — understands approved business knowledge, answers questions, qualifies leads, captures enquiries and supports human handoff. Interactive assistant experience at /ai.",
    url: `${SITE}/products/ai-website-agents`,
    manufacturer: { "@id": ORG_ID },
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: "39.00",
      availability: "https://schema.org/InStock",
      url: `${SITE}/products/ai-website-agents`,
    },
  };
}

export function aiVoiceAgentsProductNode() {
  return {
    "@type": "Product",
    "@id": `${SITE}/products/ai-voice-agents/#product`,
    name: "AI Voice Agent",
    brand: {
      "@type": "Brand",
      name: "Logic Intelligence Technologies",
    },
    description:
      "AI Voice Agent for business calls, enquiry handling, lead qualification, appointment workflows, structured extraction and human escalation.",
    url: `${SITE}/products/ai-voice-agents`,
    manufacturer: { "@id": ORG_ID },
    offers: {
      "@type": "Offer",
      priceCurrency: "USD",
      price: "149.00",
      availability: "https://schema.org/InStock",
      url: `${SITE}/products/ai-voice-agents`,
    },
  };
}

/** Coimbatore Startup Community, LIT's technology partner. */
export function cscNode() {
  return {
    "@type": "Organization",
    "@id": CSC_ID,
    name: "Coimbatore Startup Community (CSC)",
    alternateName: "CSC Circle",
    url: `${SITE}/partners/csc-circle`,
    address: { "@type": "PostalAddress", addressLocality: "Coimbatore", addressRegion: "Tamil Nadu", addressCountry: "IN" },
    member: { "@id": FOUNDER_ID },
  };
}

/** Service node with its published INR starting price (no upper price: scope decides). */
export function serviceNode(slug: string, name: string, description: string) {
  const plan = SERVICE_STARTER_PLANS.find((p) => p.slug === slug);
  const url = `${SITE}/services/${slug}`;
  return {
    "@type": "Service",
    "@id": `${url}#service`,
    name,
    serviceType: name,
    description,
    url,
    provider: { "@id": ORG_ID },
    areaServed: [{ "@type": "Country", name: "India" }, { "@type": "Place", name: "Worldwide" }],
    ...(plan
      ? {
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "INR",
            price: (plan.startingPricePaise / 100).toFixed(2),
            priceSpecification: {
              "@type": "PriceSpecification",
              priceCurrency: "INR",
              minPrice: (plan.startingPricePaise / 100).toFixed(2),
              description: "Starting price. The final price depends on your requirements.",
            },
            availability: "https://schema.org/InStock",
            seller: { "@id": ORG_ID },
          },
        }
      : {}),
  };
}

/** OfferCatalog of all service starting prices, for the pricing page. */
export function serviceOfferCatalog() {
  return {
    "@type": "OfferCatalog",
    "@id": `${SITE}/pricing#catalog`,
    name: "Logic Intelligence Technologies — service starting prices",
    url: `${SITE}/pricing`,
    itemListElement: SERVICE_STARTER_PLANS.map((p) => ({
      "@type": "Offer",
      priceCurrency: "INR",
      price: (p.startingPricePaise / 100).toFixed(2),
      url: `${SITE}/services/${p.slug}`,
      itemOffered: { "@id": `${SITE}/services/${p.slug}#service`, "@type": "Service", name: p.name },
    })),
  };
}

/** SoftwareApplication node for one of LIT's own products. */
export function productNode(slug: string) {
  const prod = productsData.find((p) => p.slug === slug);
  if (!prod) return null;
  const url = slug === "lit-healthcare" ? `${SITE}/healthcare` : `${SITE}/products/${slug}`;
  return {
    "@type": "SoftwareApplication",
    "@id": productId(slug),
    name: prod.name,
    alternateName: prod.tagline,
    description: prod.description,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: prod.category,
    operatingSystem: "Web",
    url,
    ...(prod.logo ? { image: `${SITE}${prod.logo}` } : {}),
    featureList: prod.features,
    creator: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    brand: { "@type": "Brand", name: prod.name },
    creativeWorkStatus: prod.status,
  };
}

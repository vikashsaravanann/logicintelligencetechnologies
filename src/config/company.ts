export const COMPANY = {
  /** Trading / brand name shown in UI and emails */
  legalName: 'Logic Intelligence Technologies',
  displayName: 'Logic Intelligence Technologies',
  /** For visible text: the same name with spaces that never break, so it always stands on one line. */
  nameOnOneLine: 'Logic\u00a0Intelligence\u00a0Technologies',
  /** Entity type for public copy. Matches LEGAL_CONFIG.entityType; the jobs
   *  page states incorporation is still pending, so no company-form suffix. */
  entityType: 'Technology Startup',
  entityLabel: 'Technology Startup',
  address: 'Eachanari, Coimbatore, Tamil Nadu 641021, India',
  location: {
    addressLine: 'Eachanari',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    postalCode: '641021',
    country: 'India',
  },
  registration: {
    msmeUdyamNumber: 'UDYAM-TN-03-0345274',
    enterpriseName: 'LOGIC INTELLIGENCE TECHNOLOGIES',
    enterpriseType: 'Micro Enterprise',
    majorActivity: 'Services',
    registeredAddress: 'Eachanari, Coimbatore, Tamil Nadu 641021',
    gstin: null, // Zero fabricated GSTIN; explicitly null until registered
    pan: null,
  },
  email: 'hello@logicintelligencetechnologies.in',
  contactEmail: 'contact@logicintelligencetechnologies.in',
  supportEmail: 'support@logicintelligencetechnologies.in',
  adminEmail: 'admin@logicintelligencetechnologies.in',
  phone: '+91 75500 67712',
  whatsappNumber: '917550067712',
  /** "Ask for reviews" link of our Google Business Profile. Empty: no button is shown. */
  googleReviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJIwxY8bRbqDsRPyQjh6rA_Oo',
  telegramBotUrl: 'https://t.me/LogicIntelligenceTechnologiesbot',
  telegramUrl: 'https://t.me/LogicIntelligenceTechnologiesbot',
  instagramUrl: 'https://www.instagram.com/logicintelligencetechnologies/',
  linkedinUrl: 'https://www.linkedin.com/company/logic-intelligence-technologies/',
  xUrl: 'https://x.com/logicintelltech',
  twitterUrl: 'https://x.com/logicintelltech',
  facebookUrl: 'https://www.facebook.com/logicintelligencetechnologies/',
  youtubeUrl: 'https://www.youtube.com/@logicintelligencetechnologies',
  threadsUrl: 'https://www.threads.com/@logicintelligencetechnologies/',
  websiteUrl: 'https://www.logicintelligencetechnologies.in',
  logoIconPath: '/apple-icon.png',
  logoFullPath: '/assets/logo.jpg',
  bannerPath: '/assets/og-banner.jpg',
  bannerPngPath: '/assets/og-banner.png',
  bannerJpgPath: '/assets/og-banner.jpg',
  /** The main slogan, exactly as on the start page. Search engines read it from the structured data. */
  tagline: 'Where logic meets human ingenuity.',
  foundedOn: '2026-05-07',
  founder: {
    name: 'Vikash Saravanan',
    title: 'Founder & CEO',
    photoPath: '/images/founder/founder-hero-portrait.jpg',
    photoPathWebp: '/images/founder/founder-hero-portrait.jpg',
    photoPathJpg: '/images/founder/founder-hero-portrait.jpg',
    bio: 'Vikash Saravanan is an AI and data science engineer and the Founder & CEO of Logic Intelligence Technologies. His work focuses on full-stack software engineering, intelligent automation, workflow systems, and scalable application architecture.',
    portfolioUrl: 'https://www.logicintelligencetechnologies.in/about/founder',
    linkedinUrl: 'https://www.linkedin.com/in/vikash-saravanan-j7528/',
    instagramUrl: 'https://www.instagram.com/vikash.saravanann/',
  },
  emails: {
    hello: 'hello@logicintelligencetechnologies.in',
    contact: 'contact@logicintelligencetechnologies.in',
    support: 'support@logicintelligencetechnologies.in',
    admin: 'admin@logicintelligencetechnologies.in',
    noReply: 'no-reply@logicintelligencetechnologies.in',
    vikash: 'vikash@logicintelligencetechnologies.in',
  },
  products: {
    healthcare: {
      name: 'Health Care',
      tagline: 'Smart Hospital Management & Healthcare Intelligence',
      category: 'Healthcare Technology',
      legalLine: 'Health Care — a product of Logic Intelligence Technologies',
      path: '/healthcare',
      plansPath: '/healthcare',
      description:
        'A comprehensive hospital and clinic management platform connecting clinical workflows, administrative operations, and facility management into a unified workspace with role-based access and subscription-based deployment.',
    },
    logicVoice: {
      name: 'Logic Voice',
      tagline: 'Voice-First Personal AI Assistant',
      category: 'AI Voice Assistant',
      legalLine: 'Logic Voice — an AI product by Logic Intelligence Technologies',
      path: '/logicvoice',
      description:
        'A voice-first personal AI assistant designed to let users interact naturally through speech, understanding, reasoning, planning, and executing approved tools.',
    },
  },
} as const;

/** Default WhatsApp opener used on every public WhatsApp button. */
export const WHATSAPP_DEFAULT_MESSAGE =
  "Hi Logic Intelligence Technologies, I'm reaching out from your website regarding a project inquiry. Could we discuss my requirements?";

/** Direct chat with the official business line (+91 75500 67712), message pre-filled and URI-encoded. */
export function whatsappChatUrl(message: string = WHATSAPP_DEFAULT_MESSAGE): string {
  return `https://wa.me/${COMPANY.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export const LEGAL_LAST_UPDATED = 'December 28, 2026';

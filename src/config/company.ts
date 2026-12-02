export const COMPANY = {
  /** Trading / brand name shown in UI and emails */
  legalName: 'Logic Intelligence Technologies',
  displayName: 'Logic Intelligence Technologies',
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
  beneficiary: {
    accountHolder: 'S VIKASH',
    upiId: '9342877474@ptaxis',
    brandName: 'Logic Intelligence Technologies',
    bankName: 'AXIS BANK (PTAXIS)',
  },
  email: 'hello@logicintelligencetechnologies.in',
  contactEmail: 'contact@logicintelligencetechnologies.in',
  supportEmail: 'support@logicintelligencetechnologies.in',
  adminEmail: 'admin@logicintelligencetechnologies.in',
  phone: '+91 7550067712',
  whatsappNumber: '917550067712',
  whatsappGroupUrl: 'https://chat.whatsapp.com/IHHqqbi0t3P8pC9Dyou53k?mode=gi_t',
  telegramBotUrl: 'https://t.me/LogicIntelligenceTechnologiesbot',
  telegramUrl: 'https://t.me/LogicIntelligenceTechnologiesbot',
  instagramUrl: 'https://www.instagram.com/logicintelligencetechnologies/',
  linkedinUrl: 'https://www.linkedin.com/company/logic-intelligence-technologies/',
  xUrl: 'https://x.com/logicintelltech',
  twitterUrl: 'https://x.com/logicintelltech',
  facebookUrl: 'https://www.facebook.com/logicintelligencetechnologies/',
  youtubeUrl: 'https://www.youtube.com/@logicintelligencetechnologies',
  threadsUrl: 'https://www.threads.com/@logicintelligencetechnologies/',
  githubUrl: 'https://github.com/vikashsaravanann',
  websiteUrl: 'https://www.logicintelligencetechnologies.in',
  logoIconPath: '/apple-icon.png',
  logoFullPath: '/assets/logo.jpg',
  bannerPath: '/assets/og-banner.jpg',
  bannerPngPath: '/assets/og-banner.png',
  bannerJpgPath: '/assets/og-banner.jpg',
  tagline: 'Intelligent Technology. Connected Possibilities.',
  founder: {
    name: 'Vikash Saravanan',
    title: 'Founder & CEO',
    photoPath: '/images/founder/founder-hero-portrait.jpg',
    photoPathWebp: '/images/founder/founder-hero-portrait.jpg',
    photoPathJpg: '/images/founder/founder-hero-portrait.jpg',
    bio: 'Vikash Saravanan is an AI and data science engineer and the Founder & CEO of Logic Intelligence Technologies. His work focuses on full-stack software engineering, intelligent automation, workflow systems, and scalable application architecture.',
    portfolioUrl: 'https://www.logicintelligencetechnologies.in/about/founder',
    linkedinUrl: 'https://www.linkedin.com/in/vikash-saravanan-j7528/',
    githubUrl: 'https://github.com/vikashsaravanann',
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
      plansPath: '/healthcare/plans',
      websiteUrl: 'https://healthcare.logicintelligencetechnologies.in',
      loginUrl: 'https://healthcare.logicintelligencetechnologies.in/login',
      organizationStoreUrl: 'https://healthcare.logicintelligencetechnologies.in/organization-store',
      description:
        'A comprehensive hospital and clinic management platform connecting clinical workflows, administrative operations, and facility management into a unified workspace with role-based access and subscription-based deployment.',
    },
    logicVoice: {
      name: 'Logic Voice',
      tagline: 'Voice-First Personal AI Assistant',
      category: 'AI Voice Assistant',
      legalLine: 'Logic Voice — an AI product by Logic Intelligence Technologies',
      path: '/products/logic-voice',
      websiteUrl: 'https://logicvoice.logicintelligencetechnologies.in/',
      githubUrl: 'https://github.com/vikashsaravanann/logic-voice',
      description:
        'A voice-first personal AI assistant designed to let users interact naturally through speech, understanding, reasoning, planning, and executing approved tools.',
    },
  },
} as const;

export const LEGAL_LAST_UPDATED = 'September 19, 2026';

// Backward-compatibility alias kept for any existing imports
export const companyConfig = COMPANY;

export interface ProductItem {
  slug: string;
  name: string;
  tagline: string;
  category: string;
  description: string;
  features: string[];
  techStack: string[];
  status: "Live" | "Beta" | "Enterprise Ready" | "Active Development" | "Prototype" | "In Development";
  metrics: { label: string; value: string }[];
  /** Square logo under /public/images/logos/products. */
  logo?: string;
  /** The prototype flow in 3–4 plain steps. */
  howItWorks?: string[];
}

export const productsData: ProductItem[] = [
  {
    slug: "logic-voice",
    name: "Logic Voice",
    logo: "/images/logos/products/logic-voice.webp",
    howItWorks: [
      "You speak a request in your own words.",
      "Logic Voice works out what you mean and plans the steps.",
      "It asks you to confirm anything sensitive before acting.",
      "It completes the task and answers you by voice.",
    ],
    tagline: "Voice-First Personal AI Assistant & Intelligent Automation",
    category: "AI Voice Assistant",
    description: "A voice-first personal AI assistant developed by Logic Intelligence Technologies, designed to let users interact naturally through speech with intelligent reasoning, planning, and approved tool execution.",
    features: [
      "Voice-first natural speech recognition and understanding",
      "Contextual reasoning, multi-step planning, and goal execution",
      "Approved tool execution with confirmations for sensitive actions",
      "Research synthesis, intelligent automation, and voice output"
    ],
    techStack: ["Python", "FastAPI", "STT / Speech Recognition", "TTS / Speech Synthesis", "Supabase", "Render"],
    status: "Active Development",
    metrics: [
      { label: "Interface", value: "Voice-First" },
      { label: "Action Model", value: "Tool-Assisted" },
      { label: "Target State", value: "Personal AI OS" }
    ],
  },
  {
    slug: "lit-healthcare",
    name: "Health Care",
    logo: "/images/logos/products/health-care.webp",
    howItWorks: [
      "Patients book online or at the front desk.",
      "Doctors see history, notes and prescriptions in one place.",
      "Pharmacy, billing and claims pick up from the same record.",
      "Admins see beds, staff and departments on one dashboard.",
    ],
    tagline: "Connected Health Care. Intelligent Decisions.",
    category: "Smart Hospital & Clinical Intelligence Platform",
    description: "Enterprise smart hospital operations and clinical intelligence platform developed by Logic Intelligence Technologies, providing modular clinical workflows, multi-tenant hospital operations, and healthcare automation.",
    features: [
      "Modular clinical workflows (IPD, OPD, ICU, Pharmacy, Diagnostics)",
      "Unified hospital operations & FHIR-ready multi-tenant architecture",
      "Deterministic safety gates and clinical governance workflows",
      "Integrated patient portal & automated administrative operations"
    ],
    techStack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "PostgreSQL", "FastAPI"],
    status: "Enterprise Ready",
    metrics: [
      { label: "Deployment", value: "Multi-Tenant" },
      { label: "Architecture", value: "FHIR-Ready" },
      { label: "Security", value: "Role-Based RLS" }
    ],
  },
  {
    slug: "voice-shield",
    name: "VoiceShield",
    logo: "/images/logos/products/voiceshield-round.webp",
    howItWorks: [
      "A call or voice message arrives.",
      "VoiceShield checks the audio for signs of cloning or synthesis.",
      "Suspicious voices get a live challenge only a real person can pass.",
      "Your team sees a clear pass, hold or block decision.",
    ],
    tagline: "Real-Time AI Voice Biometrics, Deepfake Defense & Acoustic Threat Firewall",
    category: "AI Security & Voice Biometrics",
    description: "An enterprise-grade real-time audio security firewall and voice biometric verification engine engineered by Logic Intelligence Technologies, defending telephony, SIP trunking, WebRTC, and voice interfaces against synthetic voice cloning and deepfake fraud.",
    features: [
      "Fast acoustic and spectral checks designed to run in real time, before any AI model is called",
      "Real-time synthetic voice cloning & deepfake anomaly detection",
      "Dynamic acoustic challenge-response liveness validation",
      "Raw audio is processed in memory and not stored, designed for DPDP Act 2023 requirements"
    ],
    techStack: ["Rust", "Python", "FastAPI", "WebRTC", "SIP Trunking", "PyTorch"],
    status: "Enterprise Ready",
    metrics: [
      { label: "Latency (design target)", value: "<15ms" },
      { label: "Detection", value: "Deepfake & Clone" },
      { label: "Raw Audio", value: "Not Stored" }
    ],
  },
  {
    slug: "groundline",
    name: "Groundline",
    logo: "/images/logos/products/groundline.webp",
    tagline: "Human-Guided Vision-to-Action AI",
    category: "Vision AI Assistant",
    description:
      "Groundline turns a photo of a product and a typed goal into structured, reviewable help. You stay in control: the camera only starts when you allow it, and nothing is submitted or bought on your behalf.",
    features: [
      "Camera starts only after explicit consent; image upload also supported",
      "Type what you want to achieve, in plain words",
      "AI image analysis returns structured, reviewable result fields",
      "No automatic purchases, form submissions or contact with third parties",
      "Planned: voice input, on-screen grounding and prepared actions for review",
    ],
    techStack: ["Next.js", "TypeScript", "FastAPI", "Python", "Supabase", "Render"],
    status: "Prototype",
    metrics: [
      { label: "Control", value: "Human-in-the-loop" },
      { label: "Camera", value: "Consent-First" },
      { label: "Stage", value: "Working Prototype" },
    ],
    howItWorks: [
      "Allow the camera or upload a photo of a product.",
      "Type your goal, for example “find a replacement part”.",
      "Groundline analyses the image and fills in clear result fields.",
      "You review every result and decide what to do next.",
    ],
  },
  {
    slug: "campus-drivers",
    name: "Campus Drivers",
    logo: "/images/logos/products/campus-drivers.webp",
    tagline: "Student Mobility, Gate Drops & Campus Travel",
    category: "Mobility Platform",
    description:
      "Campus Drivers is a mobility platform for students and colleges: book rides and gate drops, plan group travel, and join campus events, with a separate app for partner drivers and an admin console for safety and payouts.",
    features: [
      "Student app: rides, gate drops, travel bookings, dine-out and coupons",
      "Event tickets with QR check-in at the venue",
      "Partner app: ride queue, active trips, earnings and venue mode",
      "Safety centre for students and drivers",
      "Admin console: live trips, driver verifications, coupons and payout ledger",
      "Phone OTP sign-in and location search for pickups and drops",
      "Partner onboarding with document verification before the first trip",
      "Students and venues can publish their own events and venues for review",
      "Order and trip history with a detail page for every booking",
      "Tamil and English interface",
    ],
    techStack: ["Next.js", "TypeScript", "Supabase", "PostgreSQL", "Python"],
    status: "In Development",
    metrics: [
      { label: "Apps", value: "Student · Partner · Admin" },
      { label: "Check-in", value: "QR Tickets" },
      { label: "Languages", value: "Tamil & English" },
    ],
    howItWorks: [
      "A student books a ride, gate drop or event ticket.",
      "A verified partner driver accepts it from their queue.",
      "The trip is tracked, with safety tools for both sides.",
      "Admins see live trips, verifications and payouts in one console.",
    ],
  }
];

export function getProductVisual(slug: string): string {
  return `/images/products/${slug}.svg`;
}

export function getProductBySlug(slug: string) {
  return productsData.find((p) => p.slug === slug);
}

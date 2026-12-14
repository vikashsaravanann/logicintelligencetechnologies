/**
 * Verified founder profile — public, company-approved information only.
 */
export const FOUNDER = {
  name: 'Vikash Saravanan',
  professionalName: 'Vikash Saravanan',
  alternateNames: ['Vikash S'],
  title: 'Founder & CEO',
  company: 'Logic Intelligence Technologies',
  location: 'Coimbatore, Tamil Nadu, India',
  executiveOverview:
    'Vikash Saravanan is an AI systems engineer, full-stack developer, and the Founder & CEO of Logic Intelligence Technologies',
  shortBio:
    'Vikash Saravanan is an AI and Data Science engineer and the Founder & CEO of Logic Intelligence Technologies, an AI technology company developing intelligent AI products and automation solutions. Specializing in Python, FastAPI, React, Next.js, and autonomous systems, he architects scalable software and intelligent products including Logic Voice and Health Care. He is currently pursuing a Bachelor of Technology in Artificial Intelligence and Data Science at Rathinam Technical Campus in Coimbatore.',
  longBio:
    'Vikash Saravanan is a software engineer and technology entrepreneur working at the intersection of artificial intelligence and applied systems engineering. As the Founder & CEO of Logic Intelligence Technologies, he leads an AI technology company focused on intelligent software products, robust web platforms, intelligent API integrations, and autonomous automation tools including Logic Voice and Health Care.\n\nHe is pursuing a Bachelor of Technology in Artificial Intelligence and Data Science at Rathinam Technical Campus in Coimbatore from 2025 to 2029. His engineering philosophy emphasizes deterministic scaffolding, strict schema validation, state-machine-driven automation, and maintainable production architecture.\n\nA central focus of his work spans voice-first AI interfaces, healthcare technology architectures, and headless browser orchestration using Python and modern full-stack frameworks. By integrating AI models into structured architectures, he develops systems capable of interpreting voice and dynamic interfaces, making context-aware decisions, and executing controlled workflows.',
  companyOverview:
    'Logic Intelligence Technologies is an AI and software engineering company in Coimbatore. It offers 20 services, from websites and custom software to AI agents, and builds its own products: Logic Voice, VoiceShield, Health Care, Groundline and Campus Drivers.',
  companyCapabilities: {
    fullStackArchitecture:
      'Developing high-performance web platforms using React, Next.js, FastAPI, Supabase, PostgreSQL, and modern cloud deployment infrastructure.',
    autonomousRpaEngineering:
      'Designing headless automation systems that interact with dynamic web interfaces to execute structured data-entry and workflow tasks.',
    intelligentApiOrchestration:
      'Embedding custom AI logic into existing enterprise backends to support automated decision-making, structured processing, and workflow execution.',
    dataAndSystemsEngineering:
      'Leveraging raw data to engineer scalable, real-world solutions that address complex systemic challenges. Technical execution spans Python, SQL, advanced web frameworks, and robust network infrastructure.',
  },
  education: {
    degree: 'Bachelor of Technology in Artificial Intelligence and Data Science',
    institution: 'Rathinam Technical Campus',
    location: 'Coimbatore, Tamil Nadu, India',
    timeline: '2025–2029',
  },
  timeline: '2025–2029',
  credentials: [] as Array<{ title: string; issuingOrganization: string; type: string }>,
  expertise: {
    programmingLanguages: ['Python', 'JavaScript', 'TypeScript', 'SQL', 'HTML5', 'CSS3'],
    backendAndApiEngineering: ['FastAPI', 'Node.js', 'REST API design', 'Structured backend architecture', 'Supabase', 'PostgreSQL', 'Offline-first asynchronous data queues', 'Advanced RLS implementation'],
    frontendEngineering: ['React.js', 'Next.js', 'Tailwind CSS', 'Vite', 'shadcn/ui'],
    databaseAndCloudInfrastructure: ['Vercel', 'Git', 'GitHub', 'Netlify', 'Vitest'],
    automationAndAi: [
      'Playwright',
      'Headless browser orchestration',
      'Robotic Process Automation',
      'LLM API integration',
      'Basic ML modeling',
      'Computer Vision pipelines (YOLOv8)',
      'Automated Dataset Annotation',
      'n8n Automation workflows'
    ],
    networkAndSystems: [
      'Cisco Routers configuration',
      'Network & Systems Troubleshooting',
      'Offline-first architectures logic'
    ]
  },
  projects: [
    {
      name: 'Logic Voice - Logic Intelligence Technologies',
      url: 'https://www.logicintelligencetechnologies.in/products/logic-voice',
      description:
        'A voice-first personal AI assistant engineered for real-time speech recognition, natural-language reasoning, multi-step deterministic planning, and authorized tool execution. Logic Voice integrates bidirectional speech pipelines, low-latency audio processing, context-aware memory retention, and secure API scaffolding to execute complex computer workflows through conversational commands.',
      technologies: [
        'Python',
        'FastAPI',
        'Speech Recognition (STT)',
        'Voice Synthesis (TTS)',
        'Supabase',
        'Tool Execution Scaffolding',
        'Natural Language Understanding',
        'Low-Latency Streaming',
        'Asynchronous Queues',
      ],
    },
    {
      name: 'Logic Intelligence Technologies',
      url: 'https://www.logicintelligencetechnologies.in/',
      description:
        'The company platform: public website, online payments through Cashfree, client portal, staff workspaces, quotations, digital agreements with SHA-256 verification, and an admin console that runs every client engagement from enquiry to handover.',
      technologies: [
        'Next.js 16',
        'React 19',
        'TypeScript',
        'Python FastAPI',
        'PostgreSQL',
        'Supabase Auth & RLS',
        'Tailwind CSS',
        'Vercel',
        'Autonomous Agent Workflows',
      ],
    },
    {
      name: 'VoiceShield - Logic Intelligence Technologies',
      url: 'https://www.logicintelligencetechnologies.in/products/voice-shield',
      description:
        'Enterprise-grade AI voice biometrics and deepfake audio defense system engineered to protect telephony, financial services, and call centers from synthetic voice clones and unauthorized impersonation. VoiceShield conducts real-time acoustic frequency analysis, zero-shot voice clone detection, and spectral artifact inspection with zero raw audio retention for end-to-end privacy and compliance.',
      technologies: [
        'Python',
        'FastAPI',
        'Audio Forensics',
        'Acoustic Biometrics',
        'PyTorch',
        'WebRTC & SIP Telephony',
        'Synthetic Audio Defense',
        'Zero-Trust Telemetry',
        'Cryptographic Proofs',
      ],
    },
    {
      name: 'Health Care - Logic Intelligence Technologies',
      url: 'https://www.logicintelligencetechnologies.in/healthcare',
      description:
        'A hospital and clinic management platform for appointments, patient records, billing with GST invoices, pharmacy and lab workflows, with role-based access for every department.',
      technologies: ['Next.js', 'TypeScript', 'Supabase', 'PostgreSQL', 'Row-Level Security'],
    },
    {
      name: 'Groundline - Logic Intelligence Technologies',
      url: 'https://www.logicintelligencetechnologies.in/products/groundline',
      description:
        'Human-guided vision-to-action AI, now a prototype: it turns a product photo and a typed goal into results the user reviews and approves. The camera is used only with consent.',
      technologies: ['Next.js', 'TypeScript', 'FastAPI', 'Python', 'Supabase', 'Render'],
    },
    {
      name: 'Campus Drivers - Logic Intelligence Technologies',
      url: 'https://www.logicintelligencetechnologies.in/products/campus-drivers',
      description:
        'A student mobility platform in development: rides, gate drops and travel for students, a partner app for drivers, event QR check-in and an admin ledger.',
      technologies: ['Next.js', 'TypeScript', 'Supabase', 'PostgreSQL', 'Python'],
    },
    {
      name: 'Coimbatore Startup Community (CSC Circle)',
      url: 'https://www.logicintelligencetechnologies.in/partners/csc-circle',
      description:
        'The platform of the Coimbatore Startup Community, built and run by LIT as its official technology partner: member onboarding and directory, events with QR passes and check-in, Cashfree payments, digital agreements and a community admin workspace.',
      technologies: ['Next.js', 'TypeScript', 'Supabase', 'PostgreSQL', 'Row-Level Security', 'Cashfree'],
    },
  ],
  initiatives: [
    {
      project: 'CSC Circle platform',
      organization: 'Coimbatore Startup Community',
      role: 'Official Technology Partner (Logic Intelligence Technologies)',
      description:
        'Built and runs the community platform: event ticketing with Cashfree payments, QR check-in, member portal, and WhatsApp and email notifications.',
    },
    {
      project: 'Project Bumblebee',
      organization: 'Deccan Experts',
      role: 'Shortlisted Participant / Contributor',
      description:
        'Contributed to a specialized data-collection initiative focused on generating structured, high-fidelity datasets for training modern robot-learning models.',
    },
  ],
  portfolioUrl: 'https://www.logicintelligencetechnologies.in/about/founder',
  companyUrl: 'https://www.logicintelligencetechnologies.in/',
  linkedinUrl: 'https://www.linkedin.com/in/vikash-saravanan-j7528/',
  instagramUrl: 'https://www.instagram.com/vikash.saravanann/',
  imageUrl: 'https://www.logicintelligencetechnologies.in/images/founder/founder-hero-portrait.jpg',
  ogImageUrl: 'https://www.logicintelligencetechnologies.in/images/founder/founder-hero-portrait.jpg',
  schemaId: 'https://www.logicintelligencetechnologies.in/#founder',
} as const;

export type FounderConfig = typeof FOUNDER;

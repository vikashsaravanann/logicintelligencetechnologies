export type PortfolioProject = {
  slug: string;
  title: string;
  /** One short sentence a busy reader gets in two seconds. */
  headline: string;
  description: string;
  category: string;
  tags: string[];
  image: string;
  accentLabel?: string;
  results?: string;
  /** Who this kind of system is for. */
  client?: string;
  problem?: string;
  solution?: string;
  /** Four plain steps, from the customer's point of view. */
  howItWorks?: string[];
  metrics?: { label: string; value: string }[];
  testimonialId?: string;
};

/**
 * Solution case studies: systems we design and build for clients, written so
 * a non-technical reader understands them at a glance. Numbers are plain
 * facts about the system (channels, steps), not unverified performance claims.
 */
export const portfolioProjects: PortfolioProject[] = [
  {
    slug: "omniflow-ai",
    title: "OmniFlow AI — one assistant for every chat app",
    headline: "Your customers message on five apps. One AI answers all of them.",
    description:
      "An AI assistant that replies on WhatsApp, Instagram, Messenger, Telegram and Discord from one inbox, and hands the chat to a person whenever needed.",
    category: "AI Chatbots",
    tags: ["WhatsApp", "Instagram", "Messenger", "Telegram", "Discord"],
    image: "/images/work/work-vaulthr-v2.svg",
    accentLabel: "5 apps · 1 inbox",
    client: "Businesses with busy support or sales chats",
    problem:
      "Messages arrived on five different apps. The team switched between them all day, replies were slow at night, and when a chat was passed on, the next person had to ask everything again.",
    solution:
      "One AI assistant connected to all five apps. It answers only from the business's own approved information, saves every lead, and lets a team member take over the chat in one tap with the full history in front of them.",
    howItWorks: [
      "A customer sends a message on any of the five apps.",
      "The assistant finds the answer in your approved information.",
      "It replies, or books a call, and saves the lead.",
      "If it needs a person, your team takes over with the full chat.",
    ],
    metrics: [
      { label: "Chat apps", value: "5 in one inbox" },
      { label: "Replies", value: "24/7" },
      { label: "Handover to a person", value: "1 tap" },
    ],
    results:
      "Every message, from every app, is answered in one place — day and night — and nothing gets lost when a person steps in.",
  },
  {
    slug: "kinetix-commerce",
    title: "Kinetix Commerce — your own online store",
    headline: "Sell from your own store instead of paying marketplace fees.",
    description:
      "A brand-owned online store with one-time and subscription orders, UPI and card payments, and stock that never oversells during a sale.",
    category: "E-Commerce",
    tags: ["Online store", "Subscriptions", "UPI & cards", "Stock control"],
    image: "/images/work/work-greenleaf-v2.svg",
    accentLabel: "Own store · Subscriptions",
    client: "Direct-to-consumer brands",
    problem:
      "Marketplace fees ate into every sale, the old store slowed down during launches, and low-stock products were sometimes sold twice.",
    solution:
      "A fast store the brand owns, with subscriptions, UPI and card checkout, and stock that is held the moment a customer adds an item to the cart. A simple admin screen manages products, bundles and orders.",
    howItWorks: [
      "A shopper adds a product; that stock is held for them.",
      "They pay by UPI or card, once or as a subscription.",
      "The order appears instantly in the admin screen.",
      "The team packs and ships; the customer gets updates.",
    ],
    metrics: [
      { label: "Payments", value: "UPI + cards" },
      { label: "Orders", value: "One-time & subscription" },
      { label: "Overselling", value: "Prevented" },
    ],
    results: "The brand keeps its margin, owns its customer list, and can run launches without the store falling over.",
  },
  {
    slug: "carepulse-health",
    title: "CarePulse — clinic booking without the double-bookings",
    headline: "Patients book online. Reminders go out on their own.",
    description:
      "Online appointment booking for clinics, with WhatsApp and SMS reminders and a separate screen for each doctor and the front desk.",
    category: "Health Care",
    tags: ["Online booking", "WhatsApp reminders", "Doctor screens", "Access control"],
    image: "/images/work/work-mediconnect-v2.svg",
    accentLabel: "Booking · Reminders",
    client: "Multi-specialty clinics",
    problem:
      "Bookings lived in paper registers and phone calls. The same slot was often given twice, many patients forgot to come, and visit history was scattered.",
    solution:
      "Patients pick a free slot online. The system sends reminders before the visit, assigns the doctor's room, and shows each person only what their role needs.",
    howItWorks: [
      "A patient chooses a doctor and a free time online.",
      "They get a confirmation and a reminder before the visit.",
      "The front desk checks them in with one click.",
      "The doctor sees the patient's history on their screen.",
    ],
    metrics: [
      { label: "Booking", value: "Online, 24/7" },
      { label: "Reminders", value: "WhatsApp & SMS" },
      { label: "Double-bookings", value: "Blocked" },
    ],
    results: "The front desk stops juggling calls, the same slot can't be booked twice, and patients turn up more reliably.",
  },
  {
    slug: "ledgergrid-os",
    title: "LedgerGrid — quotes to invoices in one place",
    headline: "From quotation to paid invoice, without spreadsheets.",
    description:
      "A workspace that turns approved quotations into GST invoices, collects client approvals online, and keeps a record of every change.",
    category: "SaaS",
    tags: ["Quotations", "GST invoices", "Client approvals", "Audit trail"],
    image: "/images/work/work-luxe-interiors-v2.svg",
    accentLabel: "Quote → Invoice",
    client: "Service businesses and agencies",
    problem:
      "Quotations, client approvals and invoices were tracked in separate spreadsheets. Numbers drifted, approvals were lost in email, and nobody could see what was still unpaid.",
    solution:
      "One workspace where a quotation is sent, approved by the client online, and turned into a GST invoice automatically, with each team seeing only its own data.",
    howItWorks: [
      "Your team creates a quotation from a template.",
      "The client reviews and approves it online.",
      "A GST invoice is created from it automatically.",
      "Payments and pending amounts show on one dashboard.",
    ],
    metrics: [
      { label: "Flow", value: "Quote → Invoice" },
      { label: "Invoices", value: "GST-ready PDFs" },
      { label: "History", value: "Every change logged" },
    ],
    results: "One source of truth for quotes, approvals and revenue — no more reconciling spreadsheets at month end.",
  },
  {
    slug: "voxdesk-ai",
    title: "VoxDesk AI — a voice assistant that answers your calls",
    headline: "Every call answered, even after hours.",
    description:
      "An AI voice assistant that answers calls, asks the right questions, books a meeting in your calendar and sends the notes to your CRM.",
    category: "AI Voice",
    tags: ["Voice AI", "Lead qualification", "Calendar booking", "CRM"],
    image: "/images/work/work-urbanfit-v2.svg",
    accentLabel: "Calls · Bookings · CRM",
    client: "Teams that get many inbound calls",
    problem:
      "Calls after office hours went to voicemail and web enquiries sat unread for hours, so good prospects moved on before anyone called back.",
    solution:
      "A voice assistant that picks up immediately, asks a few qualifying questions, checks your calendar and books the meeting, then saves a clean summary to your CRM.",
    howItWorks: [
      "A prospect calls or fills in the enquiry form.",
      "The assistant asks what they need, in natural speech.",
      "It offers free times from your calendar and books one.",
      "A short summary lands in your CRM for the sales team.",
    ],
    metrics: [
      { label: "Calls answered", value: "24/7" },
      { label: "Meetings", value: "Booked automatically" },
      { label: "Notes", value: "Sent to your CRM" },
    ],
    results: "No more missed calls: every enquiry is answered, qualified and waiting in the pipeline the next morning.",
  },
  {
    slug: "aromakitchen-ops",
    title: "AromaKitchen — online ordering for restaurants",
    headline: "Orders go straight from the customer's phone to the kitchen screen.",
    description:
      "Online ordering for restaurants with several outlets: customers order and pay online, and each kitchen sees its orders live on a screen.",
    category: "E-Commerce",
    tags: ["Online ordering", "Kitchen screen", "UPI & cards", "Branch reports"],
    image: "/images/work/work-freshbite-v2.jpg",
    accentLabel: "Order → Kitchen",
    client: "Restaurants and cloud kitchens",
    problem:
      "Orders came in by phone and were written on paper tickets, which slowed the kitchen at peak hours and made it hard to match payments across branches.",
    solution:
      "An ordering site that sends each order to the right branch's kitchen screen, takes UPI and card payments, and gives the owner reports for every outlet.",
    howItWorks: [
      "A customer picks a branch and orders on their phone.",
      "They pay online by UPI or card.",
      "The order appears instantly on that kitchen's screen.",
      "The owner sees sales and timings for every branch.",
    ],
    metrics: [
      { label: "Orders", value: "Straight to the kitchen" },
      { label: "Payments", value: "UPI + cards" },
      { label: "Reports", value: "Per branch" },
    ],
    results: "Faster service at peak hours, no lost tickets, and one view of every branch's sales.",
  },
];

export function getProjectBySlug(slug: string): PortfolioProject | undefined {
  return portfolioProjects.find((project) => project.slug === slug);
}

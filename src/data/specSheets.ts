/**
 * Specification sheets for every starting plan: the 20 services and the 3 packages.
 *
 * Each sheet lists exactly what the starting price includes, what we need from
 * the client, and a realistic delivery timeline. Prices themselves live in
 * src/config/catalog.ts and are never repeated here.
 */

export interface SpecItem {
  title: string;
  desc: string;
}

export interface SpecSheet {
  /** Short line shown under the price, e.g. "Delivered in 2–3 weeks". */
  delivery: string;
  bestFor: string;
  inclusions: SpecItem[];
  whatYouNeed: string[];
  timeline: { day: string; desc: string }[];
  /** Third-party services we can connect (quoted separately if beyond baseline). */
  integrations?: string[];
  /** What moves the price above the starting plan. */
  priceDrivers?: string[];
}

/** Payment terms are the same for every online starting plan. */
export const STARTER_PAYMENT_TERMS = [
  "Pay the starting price online (UPI, cards, netbanking)",
  "Invoice and receipt emailed instantly",
  "Extra scope quoted in writing before work starts",
  "Custom quotes: 50% advance, 50% before go-live",
];

const support = (months: number): SpecItem => ({
  title: months === 1 ? "1 month of support" : `${months} months of support`,
  desc: "Bug fixes and small corrections to what we delivered, at no extra cost during this period.",
});

const warranty: SpecItem = {
  title: "30-day bug-fix warranty",
  desc: "Anything we built that does not work as agreed is fixed at no cost for 30 days after handover.",
};

const sourceCode: SpecItem = {
  title: "Full source code handover",
  desc: "On final payment you own the code, the repository and every account we set up for you.",
};

export const SPEC_SHEETS: Record<string, SpecSheet> = {
  // -------------------------------------------------------------------------
  // Packages
  // -------------------------------------------------------------------------
  "digital-launch-pack": {
    delivery: "Live in 5–7 working days",
    bestFor: "Small local businesses, freelancers and shops going online for the first time",
    inclusions: [
      { title: "Business website, up to 5 pages", desc: "Home, About, Services, Gallery or Portfolio, and Contact, designed in your brand colours." },
      { title: "Mobile responsive design", desc: "Checked on iPhone, Android, tablet and desktop before delivery." },
      { title: "Domain, hosting and SSL set up", desc: "We connect your domain, set up hosting and turn on HTTPS (the padlock in the browser)." },
      { title: "Basic SEO setup", desc: "Page titles, descriptions, sitemap and Google Search Console, so Google can find you." },
      { title: "Contact form", desc: "Enquiries from the website arrive in your email instantly." },
      { title: "WhatsApp chat button", desc: "A floating button so visitors can message you directly." },
      { title: "Google Maps location", desc: "Your location embedded so customers can find and navigate to you." },
      { title: "Social media links", desc: "Instagram, Facebook, LinkedIn or YouTube linked from every page." },
      { title: "1 revision round", desc: "One full round of changes after you review the first version." },
      support(1),
    ],
    whatYouNeed: [
      "Your business name and logo (or we design one at extra cost)",
      "Photos of your business, products or work",
      "Your services list with short descriptions",
      "Contact details and location",
      "Colour preference (we guide you if unsure)",
    ],
    timeline: [
      { day: "Day 1", desc: "You share content; we start the design" },
      { day: "Day 2–3", desc: "Homepage design shared for approval" },
      { day: "Day 4–5", desc: "All pages built" },
      { day: "Day 6", desc: "Your review and one revision round" },
      { day: "Day 7", desc: "Website goes live" },
    ],
  },
  "business-pro-pack": {
    delivery: "Live in 3–4 weeks",
    bestFor: "Hotels, travel agencies, restaurants and growing businesses that want leads and online payments",
    inclusions: [
      { title: "Everything in the Digital Launch Pack", desc: "Design, hosting, SSL, SEO basics, WhatsApp, Maps and contact form." },
      { title: "Up to 10 pages", desc: "More room for services, case studies, team, FAQs and landing pages." },
      { title: "Admin panel", desc: "Update text, photos, prices and blog posts yourself, without a developer." },
      { title: "Booking or quotation system", desc: "Hotel room enquiries or a travel trip-cost calculator that captures complete leads." },
      { title: "Online payments by Logic Intelligence Technologies", desc: "Accept UPI, cards and netbanking for bookings, deposits or products." },
      { title: "Blog section", desc: "Publish articles to bring in search traffic over time." },
      { title: "Lead notifications", desc: "Every enquiry is emailed to you and saved in the admin panel." },
      { title: "Speed and SEO tuning", desc: "Image optimisation, schema markup and Core Web Vitals checks." },
      { title: "Premium animations", desc: "Smooth scroll and hover effects that keep the site fast." },
      { title: "2 revision rounds", desc: "Two full rounds of changes before launch." },
      support(3),
    ],
    whatYouNeed: [
      "Logo, brand colours and photos",
      "Page content, or bullet points we can write from",
      "Room types, tour packages or price list for the booking/quotation system",
      "Your online merchant payment account (we help you set this up if needed)",
      "One person who can approve designs quickly",
    ],
    timeline: [
      { day: "Week 1", desc: "Requirements, sitemap and homepage design" },
      { day: "Week 2", desc: "All page designs approved; build starts" },
      { day: "Week 3", desc: "Admin panel, booking/quotation and payments built" },
      { day: "Week 4", desc: "Testing, two revision rounds and go-live" },
    ],
  },
  "enterprise-pack": {
    delivery: "Planned milestones, typically 8–16 weeks",
    bestFor: "Large businesses, startups and teams that need custom software built to their exact process",
    inclusions: [
      { title: "Discovery and scope workshop", desc: "We map your process, users and data before any design or code." },
      { title: "Dedicated project manager", desc: "One point of contact who runs the plan, the updates and the reviews." },
      { title: "Custom web platform or software", desc: "Built around your workflow, not a template." },
      { title: "Advanced backend and database", desc: "Secure APIs, role-based access and a database designed to grow." },
      { title: "Integrations", desc: "Payments, CRM, WhatsApp, email or your existing systems, as scoped." },
      { title: "Security review", desc: "Access rules, input validation and a pre-launch security check." },
      { title: "Staging environment", desc: "Review every milestone on a private test site before it goes live." },
      { title: "Documentation and handover", desc: "Admin guide, technical notes and a handover session for your team." },
      sourceCode,
      support(6),
    ],
    whatYouNeed: [
      "A decision-maker for scope and milestone approvals",
      "Access to the systems we need to integrate with",
      "Sample data and existing documents or spreadsheets",
      "Brand guidelines, if you have them",
    ],
    timeline: [
      { day: "Weeks 1–2", desc: "Discovery, scope document and architecture" },
      { day: "Weeks 3–4", desc: "Design and data model approved" },
      { day: "Weeks 5–12", desc: "Build in milestones, each reviewed on staging" },
      { day: "Final weeks", desc: "Testing, security review, launch and handover" },
    ],
  },

  // -------------------------------------------------------------------------
  // 20 services
  // -------------------------------------------------------------------------
  "full-stack-development": {
    delivery: "Delivered in 3–5 weeks",
    bestFor: "Businesses that need a complete web application, not just a website",
    inclusions: [
      { title: "Up to 8 pages or screens", desc: "Public pages plus the logged-in screens your users need." },
      { title: "Admin panel", desc: "Manage users, content and records from one dashboard." },
      { title: "User login and roles", desc: "Secure sign-in with separate access for admins, staff and customers." },
      { title: "Database design", desc: "A structured database built for your data, with backups." },
      { title: "REST APIs", desc: "Clean APIs that connect the front-end, the database and other tools." },
      { title: "Mobile responsive", desc: "Works on phones, tablets and desktops." },
      { title: "Deployment with SSL", desc: "Launched on your domain with HTTPS and performance tuning." },
      { title: "Basic SEO", desc: "Titles, descriptions and sitemap for public pages." },
      warranty,
      sourceCode,
    ],
    whatYouNeed: [
      "A list of the users and what each one should be able to do",
      "Screens or apps you like, for reference",
      "Logo, colours and content",
      "Domain name (or we help you buy one)",
    ],
    timeline: [
      { day: "Week 1", desc: "Requirements, data model and screen plan" },
      { day: "Week 2", desc: "Designs approved; build starts" },
      { day: "Weeks 3–4", desc: "Front-end, back-end and admin panel" },
      { day: "Week 5", desc: "Testing, fixes and launch" },
    ],
    integrations: ["Online payments", "Google login", "WhatsApp Business API", "Email (SMTP / Zoho)", "Google Maps", "Analytics (GA4)"],
    priceDrivers: ["More than 8 pages or extra user roles", "Complex dashboards and reports", "Third-party API integrations", "Multi-language content", "Data migration from an old system"],
  },
  "hotel-website": {
    delivery: "Live in 1–2 weeks",
    bestFor: "Hotels, resorts and homestays that want direct bookings without commission",
    inclusions: [
      { title: "5 pages", desc: "Home, Rooms, Gallery, About and Contact." },
      { title: "Room gallery", desc: "Each room type with photos, amenities and starting rates." },
      { title: "Booking enquiry form", desc: "Guests send dates, room type and guest count straight to you." },
      { title: "WhatsApp booking button", desc: "Guests can message the front desk in one tap." },
      { title: "Google Maps and directions", desc: "Your location and nearby attractions." },
      { title: "Mobile responsive", desc: "Most guests book on phones; we design for that first." },
      { title: "Basic SEO", desc: "Set up to appear for searches like \"hotels in your city\"." },
      { title: "SSL and hosting setup", desc: "Secure HTTPS website on your domain." },
      warranty,
    ],
    whatYouNeed: ["Photos of rooms, property and surroundings", "Room types, amenities and starting rates", "Check-in/check-out policy", "Contact numbers and location"],
    timeline: [
      { day: "Days 1–2", desc: "Content collected; homepage design" },
      { day: "Days 3–6", desc: "All pages built" },
      { day: "Days 7–9", desc: "Your review and revisions" },
      { day: "Day 10", desc: "Website goes live" },
    ],
    integrations: ["WhatsApp chat", "Google Maps", "Booking engines (on request)", "Google Reviews", "Online advance payments"],
    priceDrivers: ["Online room booking with live availability", "More than 5 pages", "Multiple properties", "Channel manager integration"],
  },
  "travel-agency-website": {
    delivery: "Live in 2 weeks",
    bestFor: "Travel agencies and tour operators that want ready-to-close leads",
    inclusions: [
      { title: "6 pages", desc: "Home, Packages, Destinations, About, Reviews and Contact." },
      { title: "Live trip cost calculator", desc: "Visitors pick destination, days and travellers and see an estimate." },
      { title: "Package listing", desc: "Each tour with itinerary, inclusions and starting price." },
      { title: "WhatsApp lead capture", desc: "Every quote request arrives on WhatsApp and email with full details." },
      { title: "Mobile responsive", desc: "Designed for travellers browsing on phones." },
      { title: "Basic SEO", desc: "Destination pages set up for search." },
      { title: "SSL and hosting setup", desc: "Secure HTTPS website on your domain." },
      warranty,
    ],
    whatYouNeed: ["Your tour packages and itineraries", "Pricing rules for the calculator (per person, per day, season)", "Destination photos", "WhatsApp number for leads"],
    timeline: [
      { day: "Days 1–3", desc: "Packages and pricing rules collected; design" },
      { day: "Days 4–8", desc: "Pages and calculator built" },
      { day: "Days 9–12", desc: "Testing the calculator with real trips; revisions" },
      { day: "Day 14", desc: "Website goes live" },
    ],
    integrations: ["WhatsApp lead capture", "Online payments", "Google Maps", "Email enquiries"],
    priceDrivers: ["Live fare or hotel APIs", "More than 6 pages", "Customer login and booking history", "Multi-currency quotes"],
  },
  "software-development": {
    delivery: "Delivered in 4–6 weeks",
    bestFor: "Businesses replacing spreadsheets or paper with their own software",
    inclusions: [
      { title: "1 core business module", desc: "For example inventory, job tracking, orders or approvals, built to your process." },
      { title: "Role-based login", desc: "Owners, managers and staff each see only what they need." },
      { title: "Data entry and search", desc: "Fast forms, filters and search across your records." },
      { title: "Reports and exports", desc: "Summary reports with Excel/PDF export." },
      { title: "Audit trail", desc: "See who changed what, and when." },
      { title: "Deployment", desc: "Hosted securely in the cloud with daily backups." },
      { title: "Training session", desc: "A walkthrough for your team before go-live." },
      warranty,
      sourceCode,
    ],
    whatYouNeed: ["Your current process (spreadsheets, forms or notes)", "The roles who will use the software", "Sample data", "A person who can test and approve"],
    timeline: [
      { day: "Week 1", desc: "Process mapping and screen plan" },
      { day: "Weeks 2–4", desc: "Module built and reviewed weekly" },
      { day: "Week 5", desc: "Testing with your real data" },
      { day: "Week 6", desc: "Training and go-live" },
    ],
    integrations: ["Online payments", "Email and SMS alerts", "Excel / CSV import-export", "REST APIs of your existing tools"],
    priceDrivers: ["Additional modules", "More user roles", "Integrations with existing software", "Offline or desktop needs", "Data migration"],
  },
  "game-development": {
    delivery: "Delivered in 5–8 weeks",
    bestFor: "Brands, educators and studios that want a simple, polished 2D game",
    inclusions: [
      { title: "Simple 2D game", desc: "Web (browser) or Android, with one core game mechanic." },
      { title: "1 level pack", desc: "A set of levels with increasing difficulty." },
      { title: "Score and progress saving", desc: "Players keep their best scores and progress." },
      { title: "Game art and sound", desc: "Licensed or custom 2D art and sound effects." },
      { title: "Menus and settings", desc: "Start, pause, sound and restart controls." },
      { title: "Store-ready build", desc: "Play Store package or a web build ready to host." },
      warranty,
      sourceCode,
    ],
    whatYouNeed: ["Game idea and reference games you like", "Brand assets if it is a branded game", "Target platform (web or Android)", "Play Console account for store release"],
    timeline: [
      { day: "Week 1", desc: "Game design document and art style" },
      { day: "Weeks 2–5", desc: "Playable builds every week" },
      { day: "Weeks 6–7", desc: "Levels, sound and polish" },
      { day: "Week 8", desc: "Testing and release build" },
    ],
    integrations: ["Leaderboards", "Ad networks (on request)", "In-app purchases (on request)", "Analytics"],
    priceDrivers: ["More levels or game modes", "Multiplayer", "3D graphics", "iOS release in addition to Android/web"],
  },
  "ecommerce-website": {
    delivery: "Live in 2–3 weeks",
    bestFor: "Shops and brands selling products online",
    inclusions: [
      { title: "Up to 50 products", desc: "Product pages with photos, variants, price and stock." },
      { title: "Cart and online checkout", desc: "UPI, cards, netbanking and wallets, paid straight to your account." },
      { title: "Order management", desc: "See, update and ship orders from the admin panel." },
      { title: "GST invoices", desc: "Automatic GST invoice for every order." },
      { title: "Customer accounts", desc: "Customers can sign in and see their orders." },
      { title: "Order emails", desc: "Confirmation and shipping emails sent automatically." },
      { title: "Mobile responsive", desc: "Shopping that works smoothly on phones." },
      { title: "Basic SEO", desc: "Product and category pages set up for search." },
      warranty,
    ],
    whatYouNeed: ["Product list with photos, prices and stock", "GSTIN for invoices", "Shipping and return policy", "Online payment merchant account (we help you set it up)"],
    timeline: [
      { day: "Week 1", desc: "Store design and product upload format" },
      { day: "Week 2", desc: "Catalogue, cart, checkout and admin" },
      { day: "Week 3", desc: "Test orders, payments and go-live" },
    ],
    integrations: ["Online checkout", "Shiprocket / courier APIs", "WhatsApp order updates", "GST invoices", "Google Merchant feed"],
    priceDrivers: ["More than 50 products", "Product variants and bulk import", "Multi-vendor marketplace", "Loyalty, coupons and subscriptions"],
  },
  "mobile-app-development": {
    delivery: "Delivered in 5–8 weeks",
    bestFor: "Businesses that need their own Android app",
    inclusions: [
      { title: "Android app", desc: "Built with a cross-platform framework, so iOS can be added later." },
      { title: "Up to 6 screens", desc: "For example login, home, list, detail, profile and settings." },
      { title: "API backend", desc: "A secure server and database behind the app." },
      { title: "User login", desc: "Phone or email sign-in." },
      { title: "Push notifications", desc: "Send updates and reminders to your users." },
      { title: "Play Store submission", desc: "We prepare the listing and publish the app." },
      warranty,
      sourceCode,
    ],
    whatYouNeed: ["Screens or apps you like, for reference", "Logo and brand colours", "Google Play Console account", "Content for the store listing"],
    timeline: [
      { day: "Week 1", desc: "Screen plan and designs" },
      { day: "Weeks 2–5", desc: "App and backend built, with weekly test builds" },
      { day: "Weeks 6–7", desc: "Testing on real devices" },
      { day: "Week 8", desc: "Play Store submission" },
    ],
    integrations: ["Firebase push notifications", "Online payments", "Google Maps", "Google / phone login"],
    priceDrivers: ["More than 6 screens", "iOS in addition to Android", "Offline sync", "Real-time chat or tracking"],
  },
  "seo-optimization": {
    delivery: "Monthly plan · first report in 30 days",
    bestFor: "Businesses that want steady traffic from Google",
    inclusions: [
      { title: "5 target keywords", desc: "Chosen with you for buying intent, not just volume." },
      { title: "Technical SEO fixes", desc: "Speed, indexing, broken links and schema markup." },
      { title: "On-page optimisation", desc: "Titles, headings and content on your key pages." },
      { title: "2 blog posts per month", desc: "Written for your keywords and your customers." },
      { title: "Google Business Profile", desc: "Profile tuned for local search and Maps." },
      { title: "Monthly ranking report", desc: "Positions, traffic and what we did, in plain English." },
    ],
    whatYouNeed: ["Website admin or hosting access", "Google Search Console and Analytics access", "Your main services and service areas", "Competitors you want to beat"],
    timeline: [
      { day: "Week 1", desc: "Audit and keyword plan" },
      { day: "Weeks 2–3", desc: "Technical and on-page fixes" },
      { day: "Week 4", desc: "First blog posts and monthly report" },
      { day: "Every month", desc: "New content, fixes and report" },
    ],
    integrations: ["Google Search Console", "Google Analytics 4", "Google Business Profile", "Bing Webmaster Tools"],
    priceDrivers: ["More target keywords", "More blog posts per month", "Local SEO for several locations", "Competitive industries"],
  },
  "ui-ux-design": {
    delivery: "Delivered in 5–7 working days",
    bestFor: "Founders and teams who need a clear, modern design before development",
    inclusions: [
      { title: "Landing page design in Figma", desc: "One full landing page, section by section." },
      { title: "Desktop and mobile layouts", desc: "Both sizes designed, not just scaled." },
      { title: "Style guide", desc: "Colours, fonts, buttons and spacing your developers can follow." },
      { title: "Clickable prototype", desc: "Click through the page in Figma like a real site." },
      { title: "2 revision rounds", desc: "Two rounds of changes after your review." },
      { title: "Developer handoff", desc: "Organised Figma file with exportable assets." },
    ],
    whatYouNeed: ["What the page must achieve (sign-ups, bookings, sales)", "Logo and any brand guidelines", "Reference sites you like", "Your content, or bullet points"],
    timeline: [
      { day: "Day 1", desc: "Brief and reference review" },
      { day: "Days 2–3", desc: "First design" },
      { day: "Days 4–6", desc: "Two revision rounds" },
      { day: "Day 7", desc: "Final file and handoff" },
    ],
    integrations: ["Figma", "Design tokens for developers", "Prototype links for testing"],
    priceDrivers: ["More screens or pages", "User research and testing sessions", "Full design system", "Mobile app plus web"],
  },
  "logo-branding": {
    delivery: "Delivered in 4–6 working days",
    bestFor: "New businesses that need a professional logo",
    inclusions: [
      { title: "3 logo concepts", desc: "Three different directions to choose from." },
      { title: "2 revision rounds", desc: "Refine the concept you choose." },
      { title: "Colour and mono versions", desc: "Full colour, black and white versions." },
      { title: "All file formats", desc: "PNG, SVG and PDF for print and web." },
      { title: "Social media sizes", desc: "Profile picture versions for Instagram, WhatsApp and LinkedIn." },
      { title: "Full ownership", desc: "You own the final logo and all files." },
    ],
    whatYouNeed: ["Business name and tagline", "What your business does and who it serves", "Colours or styles you like (or dislike)"],
    timeline: [
      { day: "Day 1", desc: "Brief" },
      { day: "Days 2–3", desc: "3 concepts shared" },
      { day: "Days 4–5", desc: "Revisions" },
      { day: "Day 6", desc: "Final files delivered" },
    ],
    integrations: ["Brand files for print and web", "Social media kit (on request)"],
    priceDrivers: ["More concepts or revisions", "Full brand guideline book", "Stationery and packaging"],
  },
  "web-designing": {
    delivery: "Delivered in 1–2 weeks",
    bestFor: "Businesses and agencies that need page designs ready for development",
    inclusions: [
      { title: "Up to 5 page designs", desc: "Home plus four inner pages, designed in Figma." },
      { title: "Responsive layouts", desc: "Desktop, tablet and mobile versions." },
      { title: "Style guide", desc: "Colours, fonts and reusable components." },
      { title: "2 revision rounds", desc: "Two rounds of changes across all pages." },
      { title: "Design handoff files", desc: "Organised Figma file and exported images and icons." },
    ],
    whatYouNeed: ["Sitemap or list of pages", "Logo and brand colours", "Content or bullet points", "Reference sites you like"],
    timeline: [
      { day: "Days 1–2", desc: "Homepage design" },
      { day: "Days 3–6", desc: "Inner pages" },
      { day: "Days 7–9", desc: "Revisions" },
      { day: "Day 10", desc: "Handoff" },
    ],
    integrations: ["Figma", "Responsive layouts", "Handoff files for developers"],
    priceDrivers: ["More than 5 page designs", "Illustrations or custom icons", "Animation and interaction design"],
  },
  "web-deployment": {
    delivery: "Done in 1–2 working days",
    bestFor: "Anyone with a finished website that needs to go live properly",
    inclusions: [
      { title: "Domain and DNS setup", desc: "Your domain pointed to your site, with www and non-www working." },
      { title: "SSL certificate", desc: "HTTPS turned on and auto-renewing." },
      { title: "Hosting configuration", desc: "Set up on Vercel, a VPS or your chosen host." },
      { title: "Business email DNS records", desc: "MX, SPF, DKIM and DMARC so your emails reach inboxes." },
      { title: "Speed check", desc: "Caching and compression turned on." },
      { title: "Handover notes", desc: "Where everything is and how to renew it." },
    ],
    whatYouNeed: ["Your website files or repository", "Domain registrar login", "Hosting account (or we help you choose one)"],
    timeline: [
      { day: "Day 1", desc: "Hosting, domain and SSL" },
      { day: "Day 2", desc: "Email records, checks and handover" },
    ],
    integrations: ["Vercel / Netlify / VPS", "Cloudflare DNS and SSL", "Zoho / Google Workspace email DNS"],
    priceDrivers: ["Multiple sites or environments", "Migration from another host", "Uptime monitoring and backups"],
  },
  "business-website": {
    delivery: "Live in 5–7 working days",
    bestFor: "Small businesses that need a professional online presence",
    inclusions: [
      { title: "5 pages", desc: "Home, About, Services, Gallery and Contact." },
      { title: "Contact form", desc: "Enquiries delivered to your email instantly." },
      { title: "WhatsApp button", desc: "Visitors can message you in one tap." },
      { title: "SEO basics", desc: "Titles, descriptions and sitemap set up." },
      { title: "Mobile responsive", desc: "Looks right on every screen size." },
      { title: "1 revision round", desc: "One full round of changes before launch." },
      warranty,
    ],
    whatYouNeed: ["Logo and photos", "Services list and short descriptions", "Contact details", "Domain and hosting (or add our deployment service)"],
    timeline: [
      { day: "Day 1", desc: "Content collected; design starts" },
      { day: "Days 2–4", desc: "Pages built" },
      { day: "Days 5–6", desc: "Your review and revisions" },
      { day: "Day 7", desc: "Ready to go live" },
    ],
    integrations: ["WhatsApp chat", "Google Maps", "Contact form email", "Google Analytics"],
    priceDrivers: ["More than 5 pages", "Blog or CMS editing", "Multi-language", "Online payments"],
  },
  "crm-software": {
    delivery: "Delivered in 4–6 weeks",
    bestFor: "Sales teams that lose track of leads and follow-ups",
    inclusions: [
      { title: "Leads and contacts", desc: "Every lead in one place, with source and history." },
      { title: "Sales pipeline", desc: "Drag leads through your own stages, from enquiry to won." },
      { title: "Follow-up reminders", desc: "Tasks and reminders so no lead is forgotten." },
      { title: "3 user roles", desc: "Admin, manager and sales executive, each with the right access." },
      { title: "Reports dashboard", desc: "Leads by source, conversion rate and team performance." },
      { title: "Lead import", desc: "Bring in your existing leads from Excel." },
      warranty,
      sourceCode,
    ],
    whatYouNeed: ["Your sales stages", "Existing leads in Excel or CSV", "Team members and their roles"],
    timeline: [
      { day: "Week 1", desc: "Pipeline and roles mapped" },
      { day: "Weeks 2–4", desc: "CRM built, reviewed weekly" },
      { day: "Week 5", desc: "Data import and testing" },
      { day: "Week 6", desc: "Team training and go-live" },
    ],
    integrations: ["WhatsApp and email follow-ups", "Website lead forms", "Google Calendar", "Excel import"],
    priceDrivers: ["More user roles or teams", "Custom workflows and automations", "Integrations with accounting or ERP", "Mobile app"],
  },
  "school-management-software": {
    delivery: "Delivered in 4–6 weeks",
    bestFor: "Schools, coaching centres and academies",
    inclusions: [
      { title: "Students and classes", desc: "Student records, classes and sections in one place." },
      { title: "Attendance", desc: "Daily attendance with monthly summaries." },
      { title: "Fee collection records", desc: "Fees due, paid and pending, with receipts." },
      { title: "3 user roles", desc: "Admin, teacher and office staff." },
      { title: "Reports", desc: "Attendance and fee reports with Excel export." },
      { title: "Bulk import", desc: "Upload existing student lists from Excel." },
      warranty,
      sourceCode,
    ],
    whatYouNeed: ["Student list and class structure", "Fee structure", "Staff who will use the system"],
    timeline: [
      { day: "Week 1", desc: "Classes, fees and roles mapped" },
      { day: "Weeks 2–4", desc: "Modules built" },
      { day: "Week 5", desc: "Data import and testing" },
      { day: "Week 6", desc: "Staff training and go-live" },
    ],
    integrations: ["SMS / WhatsApp alerts to parents", "Online fee payments", "Excel import of students"],
    priceDrivers: ["Exams and report cards", "Transport and hostel modules", "Parent and student mobile app", "Multiple branches"],
  },
  "billing-software": {
    delivery: "Delivered in 3–4 weeks",
    bestFor: "Shops, distributors and service businesses that bill under GST",
    inclusions: [
      { title: "GST invoices", desc: "CGST/SGST or IGST worked out automatically, with your GSTIN." },
      { title: "Products and services list", desc: "Prices, HSN/SAC codes and tax rates saved once." },
      { title: "Payment tracking", desc: "Mark invoices paid, partly paid or due." },
      { title: "Customer ledger", desc: "Each customer's invoices, payments and balance." },
      { title: "Sales reports", desc: "Daily, monthly and GST summaries with export." },
      { title: "PDF and print", desc: "Professional invoice PDFs, ready to print or share on WhatsApp." },
      warranty,
      sourceCode,
    ],
    whatYouNeed: ["GSTIN and business details", "Product or service list with tax rates", "Your current invoice format"],
    timeline: [
      { day: "Week 1", desc: "Invoice format and tax rules" },
      { day: "Weeks 2–3", desc: "Billing, ledger and reports built" },
      { day: "Week 4", desc: "Testing with real invoices and go-live" },
    ],
    integrations: ["GST invoice format", "Online payment links", "WhatsApp / email invoices", "Excel export for your accountant"],
    priceDrivers: ["Inventory and stock", "Multiple branches or GSTINs", "E-invoicing and e-way bill", "Tally export"],
  },
  "api-development": {
    delivery: "Delivered in 2–3 weeks",
    bestFor: "Apps and teams that need a secure backend or integration",
    inclusions: [
      { title: "Up to 10 REST endpoints", desc: "Designed around your data and use cases." },
      { title: "Authentication", desc: "API keys or token-based sign-in." },
      { title: "Input validation and rate limits", desc: "Bad requests rejected safely; abuse throttled." },
      { title: "Database setup", desc: "Tables, indexes and access rules." },
      { title: "API documentation", desc: "Every endpoint documented with examples." },
      { title: "Deployment", desc: "Hosted with HTTPS and monitoring." },
      warranty,
      sourceCode,
    ],
    whatYouNeed: ["What the API must do", "Systems or apps it connects to", "Sample data"],
    timeline: [
      { day: "Week 1", desc: "Endpoint design and data model" },
      { day: "Week 2", desc: "Build and tests" },
      { day: "Week 3", desc: "Documentation and deployment" },
    ],
    integrations: ["OpenAPI / Swagger docs", "JWT or API-key auth", "Webhooks", "Rate limiting"],
    priceDrivers: ["More than 10 endpoints", "Third-party API integrations", "High-traffic scaling", "Public developer portal"],
  },
  "cloud-deployment": {
    delivery: "Done in 3–5 working days",
    bestFor: "Teams moving an app to reliable, monitored cloud hosting",
    inclusions: [
      { title: "1 application deployed", desc: "Your app running on Vercel, AWS or a VPS." },
      { title: "CI/CD pipeline", desc: "Every approved code change deploys automatically." },
      { title: "Environment and secrets setup", desc: "Production settings stored securely, not in code." },
      { title: "Monitoring and alerts", desc: "Uptime and error alerts sent to you." },
      { title: "Backups", desc: "Scheduled database backups with a tested restore." },
      { title: "Runbook", desc: "How to deploy, roll back and restore, written down." },
    ],
    whatYouNeed: ["Your code repository", "Cloud account (or we help you set one up)", "Domain access"],
    timeline: [
      { day: "Days 1–2", desc: "Hosting and pipeline" },
      { day: "Days 3–4", desc: "Monitoring and backups" },
      { day: "Day 5", desc: "Runbook and handover" },
    ],
    integrations: ["Vercel, Render, AWS or GCP", "GitHub Actions CI/CD", "Uptime monitoring", "Automated backups"],
    priceDrivers: ["Multiple services or environments", "Containers and Kubernetes", "Database replication", "24/7 on-call support"],
  },
  "custom-saas-development": {
    delivery: "MVP in 8–12 weeks",
    bestFor: "Founders launching a software product with paying customers",
    inclusions: [
      { title: "Multi-tenant MVP", desc: "Each customer company gets its own private workspace." },
      { title: "Sign-up and login", desc: "Email sign-up, team invites and roles." },
      { title: "Subscription billing", desc: "Plans and recurring online payments powered by Logic Intelligence Technologies." },
      { title: "Core product features", desc: "The 3–5 features that make your product worth paying for." },
      { title: "Admin console", desc: "See tenants, plans, usage and revenue." },
      { title: "Row-level security", desc: "Database rules so tenants can never see each other's data." },
      { title: "Staging and production", desc: "Separate test and live environments." },
      warranty,
      sourceCode,
    ],
    whatYouNeed: ["Product idea and target customer", "The core features for version 1", "Pricing plans", "Brand assets"],
    timeline: [
      { day: "Weeks 1–2", desc: "Product scope and architecture" },
      { day: "Weeks 3–8", desc: "Build in two-week milestones" },
      { day: "Weeks 9–10", desc: "Billing, admin and security review" },
      { day: "Weeks 11–12", desc: "Beta testing and launch" },
    ],
    integrations: ["Online subscription billing", "Email and in-app notifications", "Role-based access", "Analytics"],
    priceDrivers: ["More modules and roles", "Usage-based billing", "White-label / custom domains per tenant", "Enterprise SSO"],
  },
  "ai-agents-automation": {
    delivery: "Live in 2–3 weeks",
    bestFor: "Businesses that answer the same customer questions every day",
    inclusions: [
      { title: "1 AI agent", desc: "Trained on your approved content: services, prices, FAQs and policies." },
      { title: "Answers from your content (RAG)", desc: "The agent looks up your documents before it answers, so it does not make things up." },
      { title: "1 messaging channel", desc: "Your website, WhatsApp, Instagram, Messenger, Telegram or Discord." },
      { title: "Lead capture", desc: "Collects name, phone and requirement, and sends it to you." },
      { title: "Human handoff", desc: "Passes the chat to your team when it should." },
      { title: "Conversation log", desc: "Read every conversation and improve answers over time." },
      warranty,
    ],
    whatYouNeed: ["Your FAQs, price list and policies", "The channel you want it on", "Who receives leads and handoffs"],
    timeline: [
      { day: "Week 1", desc: "Content collected and agent set up" },
      { day: "Week 2", desc: "Testing with real questions; tuning" },
      { day: "Week 3", desc: "Channel connected and go-live" },
    ],
    integrations: ["WhatsApp, Instagram, Messenger, Telegram, Discord", "Your website chat", "Google Sheets / CRM", "Human handoff by email or WhatsApp"],
    priceDrivers: ["More channels or agents", "Actions in your systems (bookings, orders)", "Large knowledge bases", "Voice calling"],
  },
};

export function getSpecSheet(slug: string): SpecSheet | undefined {
  return SPEC_SHEETS[slug];
}

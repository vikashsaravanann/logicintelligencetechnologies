import "server-only";
import { AGENT_PLANS, CHATBOT_CHANNELS, formatPaise, HEALTHCARE_PLANS, MAINTENANCE_TIERS, PACKAGE_PLANS, SERVICE_STARTER_PLANS, VOICE_PLANS, type RecurringPlan } from "@/config/catalog";
import { COMPANY } from "@/config/company";
import { LOGIC_MODELS } from "@/config/logic-models";
import { REPLY_TIME } from "@/config/reply-times";
import { SUPPORT_LEVELS } from "@/config/support-levels";
import { table } from "@/lib/pdf/branded/blocks";
import { emphasise } from "@/lib/pdf/branded/emphasis";
import { BLACK, BrandedDocument, CW, L, R, ROW_LINE, TOP } from "@/lib/pdf/branded/document";
import { fullDate, hex, wrap } from "@/lib/pdf/branded/kit";
import { companyDocument } from "./parts";

/**
 * The profile for clients, partners and institutions, laid out with headings and lines, without boxes. Only public facts;
 * nothing that is planned is shown as finished. Prices and plans come from the catalogue, so they are never out of date.
 */

/** The colours of the brand, for lines only: all text is black, as in the other documents. */
const BLUE = hex("#0B94DE");
const TEAL = hex("#45D9D2");
const VIOLET = hex("#A17ED7");
const NAVY = hex("#0D1B3E");
const ACCENTS = [BLUE, TEAL, VIOLET, NAVY];

const SIZE = 8.8;
const LEADING = 13;
const COLUMN = L + 158;

class Profile {
  private section = 0;
  readonly contents: { title: string; about: string; page: number }[] = [];

  constructor(readonly r: BrandedDocument) {}

  /** A numbered chapter on a new page, with a coloured line across the page. */
  chapter(title: string, about: string, intro: string) {
    const { r } = this;
    r.newPage();
    this.section += 1;
    this.contents.push({ title, about, page: r.pages.length });
    r.text(String(this.section).padStart(2, "0"), L, 134, { font: r.f.brandSemi, size: 11, color: BLACK });
    r.text(title, L + 26, 134.4, { font: r.f.title, size: 17, color: BLACK });
    r.box(L, 144, CW, 2.2, { fill: ACCENTS[(this.section - 1) % ACCENTS.length], radius: 1.1 });
    r.y = 154;
    this.paragraph(intro);
    r.y += 4;
  }

  heading(title: string, keep = 46) {
    this.r.heading(title, keep);
    this.r.y += 2;
  }

  paragraph(text: string) {
    const { r } = this;
    if (r.y === TOP) r.y += 8;
    r.paragraph(emphasise(text, r.names), SIZE, LEADING);
    r.y += 6;
  }

  /** A name at the left and its text at the right, closed by a thin line. */
  entry(name: string, body: string, note?: string) {
    const { r } = this;
    const left = wrap(name, r.f.bold, SIZE, COLUMN - L - 16);
    const right = r.rich(emphasise(body, r.names), SIZE, R - COLUMN);
    const small = note ? wrap(note, r.f.regular, 7.6, R - COLUMN) : [];
    const h = Math.max(left.length * LEADING, right.length * LEADING + (small.length ? small.length * 11 + 2 : 0)) + 12;
    r.ensure(h);
    if (r.y === TOP) r.y += 8;
    left.forEach((line, i) => r.text(line, L, r.y + 14 + i * LEADING, { font: r.f.bold, size: SIZE, color: BLACK }));
    right.forEach((line, i) => r.drawLine(line, COLUMN, r.y + 14 + i * LEADING, SIZE));
    small.forEach((line, i) => r.text(line, COLUMN, r.y + 16 + right.length * LEADING + i * 11, { font: r.f.regular, size: 7.6, color: BLACK }));
    r.y += h;
    r.c.rect(L, r.y - 0.75, CW, 0.75, { fill: ROW_LINE });
  }

  entries(rows: readonly (readonly [string, string, string?])[]) {
    for (const [name, body, note] of rows) this.entry(name, body, note);
  }

  points(items: readonly string[]) {
    const { r } = this;
    for (const item of items) {
      const lines = r.rich(emphasise(item, r.names), SIZE, R - L - 16);
      r.ensure(lines.length * LEADING + 4);
      if (r.y === TOP) r.y += 8;
      r.box(L + 2, r.y + 8.4, 3.4, 3.4, { fill: BLUE, radius: 1.7 });
      lines.forEach((line, i) => r.drawLine(line, L + 14, r.y + 13 + i * LEADING, SIZE));
      r.y += lines.length * LEADING + 4;
    }
    r.y += 4;
  }

  /** The list of chapters on the second page, spread evenly, written when all page numbers are known. */
  writeContents() {
    const { r } = this;
    const c = r.pages[1];
    r.c = c;
    r.text("Contents", L, 134.4, { font: r.f.title, size: 17, color: BLACK });
    r.box(L, 144, CW, 2.2, { fill: BLUE, radius: 1.1 });
    const top = 154;
    const row = (756 - top) / this.contents.length;
    this.contents.forEach(({ title, about, page }, i) => {
      const y = top + i * row;
      const lines = wrap(about, r.f.regular, 8.6, 400);
      const text = y + (row - (13 + lines.length * 12)) / 2;
      r.text(String(i + 1).padStart(2, "0"), L, text + 10, { font: r.f.title, size: 13, color: BLACK });
      r.text(title, L + 38, text + 9.5, { font: r.f.bold, size: 10.5, color: BLACK });
      lines.forEach((line, n) => r.text(line, L + 38, text + 24 + n * 12, { font: r.f.regular, size: 8.6, color: BLACK }));
      r.right(String(page), R, text + 9.5, { font: r.f.bold, size: 10.5, color: BLACK });
      if (i < this.contents.length - 1) c.rect(L, y + row - 0.4, CW, 0.75, { fill: ROW_LINE });
    });
  }
}

const price = (paise: number) => formatPaise(paise);
const plan = (p: RecurringPlan): [string, string, string] => [p.name, p.features.join("; "), `${p.isFrom ? "From " : ""}${price(p.setupPaise)} once, ${price(p.monthlyPaise)} a month`];

export async function profilePdf(today: Date): Promise<Buffer> {
  const r = await companyDocument(null, ["Coimbatore Startup Community", "The Case Company", "Logic Super Intelligence", "Logic Voice", "Groundline", "Health Care", "Campus Drivers"]);
  const p = new Profile(r);

  // ---- Cover: everything stands on the middle line of the page or in three equal columns.
  const middle = L + CW / 2;
  const column = (n: number) => L + (CW / 3) * (n + 0.5);
  r.logo(r.lit, middle - 58, 128, 116);
  r.centred("COMPANY PROFILE", middle, 278, { font: r.f.brandSemi, size: 9.5, color: BLACK, spacing: 2.6 });
  r.centred("LOGIC INTELLIGENCE TECHNOLOGIES", middle, 310, { font: r.f.title, size: 22, color: BLACK, spacing: 0.8 });
  r.centred("Where logic meets human ingenuity.", middle, 336, { font: r.f.brand, size: 12, color: BLACK });
  wrap(`A founder-led studio for artificial intelligence and full-stack software in Coimbatore, India. We design, build and look after websites, web applications, AI agents and automation for businesses, and we develop our own products.`, r.f.regular, 9.4, 400)
    .forEach((line, i) => r.centred(line, middle, 368 + i * 14.5, { font: r.f.regular, size: 9.4, color: BLACK }));

  r.box(L, 436, CW, 2.2, { fill: BLUE, radius: 1.1 });
  const cover: [string, string][] = [
    ["FOUNDED", "7 May 2026"],
    ["FOUNDER & CEO", COMPANY.founder.name],
    ["LEGAL FORM", "Sole Proprietorship"],
    ["UDYAM (MSME)", COMPANY.registration.msmeUdyamNumber],
    ["LOCATION", "Coimbatore, Tamil Nadu, India"],
    ["WAY OF WORKING", "Online, with clients everywhere"],
  ];
  cover.forEach(([label, value], i) => {
    const x = column(i % 3);
    const y = 468 + Math.floor(i / 3) * 50;
    r.centred(label, x, y, { font: r.f.brandSemi, size: 6.8, color: BLACK, spacing: 1.1 });
    r.centred(value, x, y + 16, { font: r.f.bold, size: 9.6, color: BLACK });
  });
  r.box(L, 558, CW, 2.2, { fill: BLUE, radius: 1.1 });

  r.centred("WHAT WE DO", middle, 590, { font: r.f.brandSemi, size: 7.6, color: BLACK, spacing: 1.8 });
  [["Websites and applications", "Websites, online shops, SaaS, CRM and dashboards"], ["AI agents and automation", "WhatsApp, Instagram, Telegram, voice and workflows"], ["Our own products", "Logic Super Intelligence, Logic Voice, Groundline, Health Care, Campus Drivers"]].forEach(([name, text], i) => {
    r.centred(name, column(i), 614, { font: r.f.bold, size: 9.6, color: BLACK });
    wrap(text, r.f.regular, 8.2, CW / 3 - 22).forEach((line, n) => r.centred(line, column(i), 630 + n * 12, { font: r.f.regular, size: 8.2, color: BLACK }));
  });

  r.centred("Logic. Intelligence. Scale.", middle, 708, { font: r.f.brandSemi, size: 10.5, color: BLACK, spacing: 0.8 });
  r.centred(`${COMPANY.phone}   |   ${COMPANY.email}   |   www.logicintelligencetechnologies.in`, middle, 732, { font: r.f.regular, size: 8.4, color: BLACK });
  r.centred(`As of ${fullDate(today)}`, middle, 750, { font: r.f.regular, size: 7.6, color: BLACK });

  r.newPage(); // The contents are written at the end.

  // ---- 1
  p.chapter("About the company", "Who we are, our mission, what we stand for and who we work for", `${COMPANY.legalName} is a founder-led studio for artificial intelligence and full-stack software in Coimbatore, Tamil Nadu, India. We design, build and look after websites, web applications, AI agents and automation for businesses, and we develop our own products. We work online with clients everywhere.`);
  p.heading("Our mission");
  p.paragraph("We want technology to make important work clearer and easier. A business should be able to use modern software and artificial intelligence safely, without hidden costs and without becoming dependent on us.");
  p.heading("What we stand for");
  p.entries([
    ["Engineering first", "We build working software, not presentations. Before a system goes live we check it against a written list of 50 points in eight phases."],
    ["Grounded AI", "Our AI agents answer from your own approved content. When a question needs a person, they hand the conversation over to your team."],
    ["A person decides", "Actions with consequences, such as payments, contracts or medical decisions, always need the approval of a person."],
    ["Written scope", "You receive the scope, the price and the milestones in writing before we write production code."],
    ["Your code is yours", "With the handover after the final payment, the source code and the rights in your project belong to you."],
    ["No subcontractors", "The people you talk to are the people who build. We do not pass projects on to other companies."],
    ["Honest information", "We say openly what is finished and what is still in development, and we do not claim certificates that we do not hold."],
  ]);
  p.heading("Who we work for");
  p.points([
    "Small and medium businesses that need a website, an online shop, a CRM or billing software",
    "Clinics and hospitals, hotels, travel agencies, schools and other organisations with their own processes",
    "Startups that want to bring a first product or a SaaS platform to the market",
    "Communities and institutions that manage members, events and payments",
    "Developers who want to use language models, API keys and MCP connections in their own software",
  ]);

  // ---- 2
  p.chapter("Registration and leadership", "Legal form, Udyam registration, address, founder and official channels", "The official facts about the company, as they are registered today.");
  p.heading("Registration");
  p.entries([
    ["Legal name", COMPANY.legalName],
    ["Legal form", "Sole Proprietorship. The incorporation as a private limited company is planned; it has not taken place yet."],
    ["Udyam (MSME)", `${COMPANY.registration.msmeUdyamNumber}, ${COMPANY.registration.enterpriseType}, major activity: ${COMPANY.registration.majorActivity}`],
    ["GST", "Not registered. No GST is charged or shown on our invoices."],
    ["Address", COMPANY.address, "Our services are delivered online. Meetings take place by video call."],
  ]);
  p.heading("Leadership");
  p.entries([
    ["Founder & CEO", `${COMPANY.founder.name} founded the company on 7 May 2026, owns it and leads it. He is responsible for the strategy, the technology and the quality of every project.`],
    ["Further position", "Chief Technology Officer of the Coimbatore Startup Community"],
    ["Studies", "B.Tech in Artificial Intelligence and Data Science, Rathinam Technical Campus, Coimbatore (2025 to 2029)"],
  ]);
  p.heading("Official channels");
  p.entries([
    ["Website", COMPANY.websiteUrl],
    ["Email", `${COMPANY.email} (company), ${COMPANY.emails.vikash} (founder), ${COMPANY.supportEmail} (support)`],
    ["Phone and WhatsApp", `${COMPANY.phone}, Monday to Saturday, 10:00 to 19:00 (Indian time)`],
    ["Social media", "LinkedIn, Instagram, Facebook, X, YouTube and Threads: @logicintelligencetechnologies (X: @logicintelltech)"],
    ["Check a document", "Every agreement, quotation, invoice and receipt carries a SHA-256 code. Anyone can check it at www.logicintelligencetechnologies.in/verify."],
  ]);

  // ---- 3
  p.chapter("What we do", "Our five areas of work, how they fit together, and the industries we have prepared solutions for", "Five areas of work. They can be combined in one project.");
  p.entries([
    ["1. Websites, web applications and online shops", "Custom websites, full-stack web applications and shops with online payment. Fast on every phone, easy to find in search engines and simple to update.", "Next.js, React, TypeScript, Tailwind, PostgreSQL / Supabase"],
    ["2. SaaS, CRM, ERP and admin dashboards", "Software for your own processes or as a product for your customers: customers and enquiries, stock and billing, staff and roles, reports, all in one admin area.", "Role-based access, row-level security, subscriptions, exports"],
    ["3. AI agents for messages", "Agents for WhatsApp Business, Instagram, Telegram and your website. They answer day and night from your approved content, collect enquiries and hand over to your team, with reminders until somebody has answered.", "WhatsApp Business Cloud API, Instagram Messaging API, Telegram Bot API, retrieval from your documents (RAG)"],
    ["4. Voice assistants and automation", "AI voice assistants, and automation of tasks that people repeat every day, such as data entry, reports and reminders.", "Speech recognition and speech output, workflow automation, RPA"],
    ["5. Developer platform, SEO and AI visibility", "API keys for language models with prices in Indian rupees, MCP connections for AI tools, and technical SEO, so that search engines and AI assistants find your business.", "REST API, command-line program, MCP, structured data"],
  ]);
  p.heading("Industries we have prepared solutions for");
  p.points([
    "Health care: appointments, patient records, pharmacy, laboratory and billing",
    "Hotels and travel: rooms, packages, trip costs and enquiries on WhatsApp",
    "Education: students, attendance, fees and campus mobility",
    "Retail and e-commerce: products, orders, payments and invoices",
    "Communities and events: members, tickets with QR code and check-in",
    "Services and small businesses: websites, enquiries, billing and follow-up",
  ]);

  p.heading("How the areas work together", 60);
  p.paragraph("A clinic, for example, can have a website with online appointments, an agent on WhatsApp that answers questions at night, and a system for patient records and billing. All three use the same data, so that nobody has to type anything twice. You can start with one part and add the others later.");

  // ---- 4
  p.chapter("Services and prices", "All services, packages and plans for chatbots and AI agents with their starting prices", `These are the starting prices on ${fullDate(today)}. A larger scope is priced in a written quotation. The current list is at www.logicintelligencetechnologies.in/pricing.`);
  r.y += 4;
  table(r, [{ title: "Service", width: 32, bold: true }, { title: "Included in the starting price", width: 52 }, { title: "From", width: 16, align: "right" }], SERVICE_STARTER_PLANS.map((s) => [s.name, s.baselineScope.join(", "), `${price(s.startingPricePaise)}${s.unit === "month" ? " / month" : ""}`]), 7.8);
  const plans = (rows: [string, RecurringPlan][]) =>
    table(r, [{ title: "Plan", width: 26, bold: true }, { title: "Included", width: 46 }, { title: "Set-up", width: 13, align: "right" }, { title: "Per month", width: 15, align: "right" }], rows.map(([name, x]) => [name, x.features.join(", "), `${x.isFrom ? "from " : ""}${price(x.setupPaise)}`, price(x.monthlyPaise)]), 7.8);
  p.heading("Packages");
  p.entries(PACKAGE_PLANS.map((s) => [s.name, s.baselineScope.join("; "), `From ${price(s.startingPricePaise)}`]));

  p.heading("Which package fits?", 60);
  p.points([
    "Digital Launch Pack: for a new business that wants to be found online and receive enquiries",
    "Business Pro Pack: for a business that takes bookings, sends quotations or accepts payments online",
    "Enterprise Pack: for an organisation that needs its own platform with several roles and connections",
  ]);
  p.heading("Chatbots for one or more channels", 120);
  p.paragraph("These plans have a set-up price and a monthly price. Fees of the platforms, such as the conversation fees of Meta, are charged at cost.");
  plans(CHATBOT_CHANNELS.map((x) => [x.name, x]));
  r.newPage();
  p.heading("AI agents and voice agents", 100);
  plans([...AGENT_PLANS.map((x): [string, RecurringPlan] => [`AI agent: ${x.name}`, x]), ...VOICE_PLANS.map((x): [string, RecurringPlan] => [`Voice agent: ${x.name}`, x])]);

  p.heading("What an AI agent can do for you");
  p.points([
    "Answer questions about your services, prices and opening hours from your approved content",
    "Ask for the name, the phone number and the wish of a customer and save the enquiry",
    "Take requests for appointments and pass them on to your calendar or your team",
    "Hand over to a person and remind your team until the customer has an answer",
  ]);
  p.heading("What a price depends on");
  p.points([
    "The number of pages, functions and user roles",
    "Connections to other systems, such as payments, WhatsApp, accounting or an existing database",
    "The amount of content and data that has to be moved from an old system",
    "The number of conversations, minutes or documents that an AI agent handles in a month",
    "The date on which the system has to be ready",
  ]);
  p.heading("What is always included");
  p.points([
    "Layouts for phones, tablets and computers",
    "HTTPS, access rules and protected keys",
    "A test on our side and your own acceptance before the final payment",
    "The handover of the source code and of all accounts after the final payment",
  ]);

  // ---- 6
  p.chapter("How a project runs", "The four phases from the first talk to the handover, and what we check before a system goes live", "Every project follows the same four phases. You see the progress in your client portal and approve each step.");
  p.entries([
    ["1. Discovery and written scope", "We listen to your goals and ask about your processes, your users and your deadline. You receive the scope, the milestones, the price and the timeline in writing. Nothing is built before you agree.", "Result: written quotation and digital agreement"],
    ["2. Working prototype", "You try a first working version on your own phone or computer and tell us what to change. This is cheaper than changes at the end.", "Result: approved prototype"],
    ["3. Engineering and checks", "We build the complete system: pages, database, access rights, payments and connections. Automatic tests run on every change, and we go through our list of 50 points.", "Result: tested system for your acceptance"],
    ["4. Going live, handover and support", "We put the system online, move your data, and hand over the source code, the accounts and the documents. After that we support you, with or without a maintenance plan.", "Result: running system that belongs to you"],
  ]);
  p.heading("What we check before a system goes live");
  p.points([
    "Requirements and architecture: is everything built that was agreed?",
    "Database: correct relations, backups and access rules for each role",
    "Security: sign-in, protected keys, limits against misuse, safe forms",
    "Payments: correct amounts, invoices, receipts and refunds",
    "Speed and layout: every page on phones, tablets and computers",
    "Search engines and accessibility: titles, structure, contrast and keyboard use",
    "AI functions: correct sources, limits and the handover to a person",
    "Release: monitoring, error reports and a way back if something fails",
  ]);
  p.heading("Your part in the project");
  p.points(["One contact person who can decide", "Texts, pictures, logo and access to existing systems", "Feedback on the prototype and the acceptance of each milestone"]);

  // ---- 7
  p.chapter("Commercial terms", "Payment, documents, ownership, maintenance plans and how fast we answer", "Clear rules for money and documents, the same for every client.");
  p.entries([
    ["Payment", "50% in advance, before the work starts, and 50% at the final handover together with the source code. Other milestones can be agreed for large projects. The rules for refunds are at www.logicintelligencetechnologies.in/refund-policy."],
    ["Ways to pay", "Online through Cashfree Payments (UPI, cards, net banking), or by bank transfer against an invoice. We never ask you to pay to a personal account."],
    ["Documents", "Written quotation, digital agreement with a SHA-256 seal, invoice for every milestone and receipt for every payment"],
    ["Changes", "New wishes are written down as a change request with their effect on price and time. We start when you have approved them."],
    ["Ownership", "After the final payment the source code, the design and the rights in your project belong to you. Domain and hosting are registered in your name."],
    ["Confidentiality", "What you tell us stays confidential. We sign a non-disclosure agreement on request."],
  ]);
  p.heading("Monthly plans for maintenance and care (optional)");
  p.entries(Object.values(MAINTENANCE_TIERS).map((t) => [t.name, t.features.join("; "), t.response]));
  p.heading("How fast we answer");
  p.entries([...SUPPORT_LEVELS.map((s): [string, string] => [s.level, `First answer within ${s.firstAnswer}. ${s.forWhom}.`]), ["New enquiries", `Answer ${REPLY_TIME.enquiry}`]]);

  // ---- 8
  p.chapter("Products and platforms", "Logic Super Intelligence, Logic Voice, Groundline, Health Care and Campus Drivers", `These products are built and owned by ${COMPANY.legalName}. They are not separate companies. Each one shows its stage today.`);
  p.heading("Logic Super Intelligence", 90);
  p.paragraph("One AI workspace for chats, projects, documents and web research with sources. It works on the web, on phones and on computers, in English, Tamil and Tanglish. Developers use the same models through the API console, the command-line program and MCP connections.");
  p.entries([["Stage", "Available"], ["Address", "www.logicintelligencetechnologies.in/logic"], ["Your data", "Chats are used to improve the models only if a person switches this on. It is off by default."]]);
  r.y += 8;
  table(r, [{ title: "Model", width: 34, bold: true }, { title: "Made for", width: 66 }], LOGIC_MODELS.map((m) => [m.label, m.description]), 8);
  p.paragraph("The Logic models are built on open AI models.");
  p.heading("Logic Voice", 90);
  p.paragraph("A voice-first AI assistant for personal and business use. You speak a request in your own words. Logic Voice works out what you mean, plans the steps, asks you to confirm anything sensitive and answers you by voice.");
  p.entries([["Stage", "In active development"], ["Address", "logicvoice.logicintelligencetechnologies.in"]]);
  p.heading("Groundline", 90);
  p.paragraph("A voice-and-vision AI product that turns what it sees in the real world into checked digital actions. You allow the camera or upload a picture, say what you want to achieve, and review every result. Nothing is bought or sent without your approval.");
  p.entries([["Stage", "In active development, as a working prototype"], ["Address", "www.logicintelligencetechnologies.in/groundline"]]);
  p.heading("Health Care", 90);
  p.paragraph("Smart Hospital Platform for clinics and hospitals: appointments, patient records, wards, pharmacy, laboratory and billing in one system, with a workspace for every role. Decision support is always reviewed by a person.");
  p.entries([["Stage", "In pilot"], ["Address", "healthcare.logicintelligencetechnologies.in"], ["How it works", "Patients book online or at the front desk. Doctors see history, notes and prescriptions in one place. Pharmacy, billing and claims continue from the same record. The management sees beds, staff and departments on one dashboard."], ["For whom", "Clinics, hospitals and groups with several branches"], ...HEALTHCARE_PLANS.map((h): [string, string, string] => { const [name, text, cost] = plan(h); return [`Plan: ${name}`, text, cost]; })]);
  p.heading("Campus Drivers", 90);
  p.paragraph("A platform for students and colleges: rides and gate drops, group travel and campus events, with a separate app for verified partner drivers and an admin area for safety and payouts. In Tamil and English.");
  p.entries([
    ["Stage", "In development"],
    ["Address", "www.logicintelligencetechnologies.in/products/campus-drivers"],
    ["How it works", "A student books a ride, a gate drop or an event ticket. A verified partner driver accepts it. The trip is followed with safety tools for both sides. The admin area shows trips, checks of drivers and payouts."],
    ["Parts", "Student app, partner app for drivers, and an admin console with safety centre, coupons and payout ledger"],
  ]);

  // ---- 9
  p.chapter("Our work", "The platform of the Coimbatore Startup Community, The Case Company and our own systems", "Examples of systems that we have built or work on.");
  p.heading("Coimbatore Startup Community: CSC Circle", 100);
  p.paragraph(`${COMPANY.legalName} is the Exclusive / Official Technology Partner of the Coimbatore Startup Community under Agreement CSC-AGR-2026-249A12, effective from 1 November 2026. We built and run its platform.`);
  p.entries([
    ["Members", "Applications, member accounts, a directory and digital membership cards with a QR code"],
    ["Events", "Registration, online payment, digital passes, check-in by QR code at the door and reviews afterwards"],
    ["Communication", "Emails, WhatsApp messages and reminders, and an assistant that answers questions on WhatsApp"],
    ["Administration", "Members, events, finances with reports, consultations, and digital agreements with a SHA-256 seal"],
    ["Ownership", "The community owns its name, its brand, its content and the data of its members. We own the underlying code and license it to the community."],
    ["Address", "csc.logicintelligencetechnologies.in"],
  ]);
  p.heading("The Case Company", 80);
  p.paragraph("Engineering and improvements for the online shop thecasecompany.in, which sells custom printed mobile covers and cases.");
  p.heading("Our own company platform", 80);
  p.paragraph("The website, the client portal and the admin area of our company are our own work: enquiries, quotations, agreements, payments, invoices, projects and support in one system. New clients can see there how we build.");
  p.heading("What these projects have in common");
  p.points([
    "Payments, documents and messages work together without manual steps",
    "Every role sees only the information that it needs",
    "The team of the client manages its own content; we look after the technology",
    "Changes are tested before they reach the users",
  ]);

  // ---- 10
  p.chapter("Technology", "The tools we use, and how we protect systems and personal data", "We use tools that are widely known, so that other engineers can also continue your system.");
  p.entries([
    ["Websites and applications", "Next.js, React, TypeScript, Tailwind CSS"],
    ["Services and AI", "Python, FastAPI, Node.js, retrieval from your documents (RAG), MCP, language models with open weights"],
    ["Data", "Supabase / PostgreSQL with row-level security and pgvector, Redis, QStash"],
    ["Payments", "Cashfree Payments"],
    ["Messages", "WhatsApp Business Cloud API, Instagram Messaging API, Telegram Bot API, email"],
    ["Hosting", "Vercel and Render"],
    ["Quality", "Automatic tests on every change with GitHub Actions, type checks and code rules"],
    ["Devices", "Phones, tablets and computers with the current versions of Chrome, Safari, Edge and Firefox"],
  ]);
  p.heading("Security and data protection", 100);
  p.entries([
    ["Row-level security", "The database itself decides who may see each record."],
    ["Encrypted transport", "All connections use HTTPS / TLS."],
    ["Separate rights", "Clients, employees and administrators see only what they need."],
    ["Protected keys", "Keys and passwords are kept outside the code, only on the server."],
    ["Sealed documents", "A SHA-256 seal shows whether a signed agreement was changed."],
    ["Monitoring", "Failures are recorded and reported, so that we can act on them."],
    ["Data protection law", "We align our work with the Digital Personal Data Protection Act, 2023 and the Digital Personal Data Protection Rules, 2025. We ask only for data that is needed, explain why, and give access to or delete personal data on request."],
    ["Certificates", "The company has no ISO 27001 certificate and no SOC 2 report at this time."],
  ]);

  // ---- 11
  p.chapter("Contact", "How to start a project, what happens next, and all ways to reach us", "Tell us what you want to build. You receive an answer from a person, not only from a machine.");
  p.entries([
    ["Start a project", "Book a consultation by video call at www.logicintelligencetechnologies.in/book-consultation, or send your enquiry at www.logicintelligencetechnologies.in/contact."],
    ["Email", `${COMPANY.email}  |  ${COMPANY.emails.vikash}`],
    ["Phone and WhatsApp", COMPANY.phone],
    ["Hours", "Monday to Saturday, 10:00 to 19:00 (Indian time)"],
    ["LinkedIn", COMPANY.linkedinUrl],
    ["Address", COMPANY.address, "Our services are delivered online."],
  ]);
  p.heading("What happens after you write to us");
  p.entries([
    ["1. Answer", `You receive an answer ${REPLY_TIME.enquiry}.`],
    ["2. Conversation", "We talk by video call about your goals, your processes and your deadline."],
    ["3. Written quotation", "You receive the scope, the price and the milestones in writing and can ask for changes."],
    ["4. Start", "You sign the digital agreement and pay the first milestone. Then the work begins."],
  ]);
  p.heading("What helps us to answer quickly");
  p.points(["What should the system do, and for whom?", "Which systems do you use today?", "When do you need it, and what budget do you have in mind?"]);
  p.heading("Careers and partnerships");
  p.paragraph("Open roles are at www.logicintelligencetechnologies.in/jobs. For partnerships please write to us by email.");
  p.writeContents();
  r.footers("Company Profile");
  r.doc.setTitle(`Company Profile ${COMPANY.legalName}`);
  return Buffer.from(await r.doc.save());
}

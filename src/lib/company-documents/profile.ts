import "server-only";
import { AGENT_PLANS, CHATBOT_CHANNELS, CONSULTATION_FEE_PAISE, formatPaise, HEALTHCARE_PLANS, MAINTENANCE_TIERS, PACKAGE_PLANS, SERVICE_STARTER_PLANS, VOICE_PLANS, type RecurringPlan } from "@/config/catalog";
import { COMPANY } from "@/config/company";
import { LOGIC_MODELS } from "@/config/logic-models";
import { LOGIC_PLANS } from "@/config/logic-plans";
import { REPLY_TIME } from "@/config/reply-times";
import { SUPPORT_LEVELS } from "@/config/support-levels";
import { ENTERPRISE_CHECKLIST_PHASES, ENTERPRISE_CHECKPOINTS } from "@/data/enterpriseDeploymentChecklist";
import { JOB_CATEGORIES, OPEN_ROLES } from "@/data/jobsRolesData";
import { portfolioProjects } from "@/data/portfolioData";
import { servicesData } from "@/data/servicesData";
import { table } from "@/lib/pdf/branded/blocks";
import { fullDate } from "@/lib/pdf/branded/kit";
import { Booklet } from "./booklet";

/**
 * The profile for clients, partners and institutions, laid out with headings and lines, without boxes. Only public facts;
 * nothing that is planned is shown as finished. Prices and plans come from the catalogue, so they are never out of date.
 */

const price = (paise: number) => formatPaise(paise);
const plan = (p: RecurringPlan): [string, string, string] => [p.name, p.features.join("; "), `${p.isFrom ? "From " : ""}${price(p.setupPaise)} once, ${price(p.monthlyPaise)} a month`];

export async function profilePdf(today: Date): Promise<Buffer> {
  const p = await Booklet.create(["Coimbatore Startup Community", "The Case Company", "Logic Super Intelligence", "Logic Voice", "Groundline", "Health Care", "Campus Drivers"]);
  const { r } = p;
  p.joinAbove = 540;
  await p.cover({
    label: "COMPANY PROFILE",
    intro: "A founder-led studio for artificial intelligence and full-stack software in Coimbatore, India. We design, build and look after digital systems for businesses, and we develop our own products.",
    factsTitle: "THE COMPANY AT A GLANCE",
    facts: [
      { icon: "calendar", label: "FOUNDED", value: "7 May 2026" },
      { icon: "person", label: "FOUNDER & CEO", value: COMPANY.founder.name },
      { icon: "landmark", label: "LEGAL FORM", value: "Sole Proprietorship" },
      { icon: "badge", label: "UDYAM (MSME)", value: COMPANY.registration.msmeUdyamNumber },
      { icon: "pin", label: "LOCATION", value: "Coimbatore, Tamil Nadu, India" },
      { icon: "video", label: "WAY OF WORKING", value: "Online, with clients everywhere" },
    ],
    partTitle: "WHAT WE DO",
    partHeight: 106,
    part: (top) => p.columns(top, 106, [
      { icon: "code", name: "Websites and applications", text: "Business websites, online shops, SaaS platforms, CRM systems and dashboards" },
      { icon: "bot", name: "AI agents and automation", text: "Agents for WhatsApp, Instagram and Telegram, voice assistants and automatic workflows" },
      { icon: "layers", name: "Our own products", text: "Logic Super Intelligence, Logic Voice, Groundline, Health Care and Campus Drivers" },
    ]),
    today,
  });

  // ---- 1
  p.chapter("About the company", "Who we are and why the company exists: our mission, the seven principles that guide every project, from engineering first and written scope to honest information, and the kinds of businesses, clinics, startups, communities and developers that we work for.", `${COMPANY.legalName} is a founder-led studio for artificial intelligence and full-stack software in Coimbatore, Tamil Nadu, India. We design, build and look after websites, web applications, AI agents and automation for businesses, and we develop our own products. We work online with clients everywhere.`);
  p.heading("Our mission");
  p.paragraph("We want technology to make important work clearer and easier. A business should be able to use modern software and artificial intelligence safely, without hidden costs and without becoming dependent on us.");
  p.group("What we stand for", [
    ["Engineering first", "We build working software, not presentations. Before a system goes live we check it against a written list of 50 points in eight phases."],
    ["Grounded AI", "Our AI agents answer from your own approved content. When a question needs a person, they hand the conversation over to your team."],
    ["A person decides", "Actions with consequences, such as payments, contracts or medical decisions, always need the approval of a person."],
    ["Written scope", "You receive the scope, the price and the milestones in writing before we write production code."],
    ["Your code is yours", "With the handover after the final payment, the source code and the rights in your project belong to you."],
    ["No subcontractors", "The people you talk to are the people who build. We do not pass projects on to other companies."],
    ["Honest information", "We say openly what is finished and what is still in development, and we do not claim certificates that we do not hold."],
  ]);
  p.list("Who we work for", [
    "Small and medium businesses that need a website, an online shop, a CRM or billing software",
    "Clinics and hospitals, hotels, travel agencies, schools and other organisations with their own processes",
    "Startups that want to bring a first product or a SaaS platform to the market",
    "Communities and institutions that manage members, events and payments",
    "Developers who want to use language models, API keys and MCP connections in their own software",
  ]);

  p.group("The company in figures", [
    ["Services", `${SERVICE_STARTER_PLANS.length} services with a published starting price, and ${PACKAGE_PLANS.length} packages with a fixed scope`],
    ["Own products", `5 products, one of them with ${LOGIC_MODELS.length} language models`],
    ["Quality", `${ENTERPRISE_CHECKPOINTS.length} written checks in ${ENTERPRISE_CHECKLIST_PHASES.length} phases before a system goes live`],
    ["Answers", `New enquiries are answered ${REPLY_TIME.enquiry}`],
    ["Languages", "We work in English and Tamil. Our products also understand Tanglish."],
  ]);
  p.group("Dates in our history", [
    ["7 May 2026", `${COMPANY.founder.name} founds ${COMPANY.legalName} in Coimbatore.`],
    ["27 August 2026", "The company registers its own domain, logicintelligencetechnologies.in."],
    ["1 November 2026", "The company becomes the technology partner of the Coimbatore Startup Community."],
    ["Next step", "The incorporation as a private limited company is planned."],
  ]);

  // ---- 2
  p.chapter("Registration and leadership", "The official facts for banks, partners and authorities: legal name, legal form, Udyam registration, GST status and address. You also find the founder with his positions and studies, and the official channels, so that you can recognise real messages from us and check a document.", "The official facts about the company, as they are registered today.");
  p.group("Registration", [
    ["Legal name", COMPANY.legalName],
    ["Legal form", "Sole Proprietorship. The incorporation as a private limited company is planned; it has not taken place yet."],
    ["Udyam (MSME)", `${COMPANY.registration.msmeUdyamNumber}, ${COMPANY.registration.enterpriseType}, major activity: ${COMPANY.registration.majorActivity}`],
    ["GST", "Not registered. No GST is charged or shown on our invoices."],
    ["Address", COMPANY.address, "Our services are delivered online. Meetings take place by video call."],
  ]);
  p.group("Leadership", [
    ["Founder & CEO", `${COMPANY.founder.name} founded the company on 7 May 2026, owns it and leads it. He is responsible for the strategy, the technology and the quality of every project.`],
    ["Further position", "Chief Technology Officer of the Coimbatore Startup Community"],
    ["Studies", "B.Tech in Artificial Intelligence and Data Science, Rathinam Technical Campus, Coimbatore (2025 to 2029)"],
  ]);
  p.group("Official channels", [
    ["Website", COMPANY.websiteUrl],
    ["Email", `${COMPANY.email} (company), ${COMPANY.emails.vikash} (founder), ${COMPANY.supportEmail} (support)`],
    ["Phone and WhatsApp", `${COMPANY.phone}, Monday to Saturday, 10:00 to 19:00 (Indian time)`],
    ["Social media", "LinkedIn, Instagram, Facebook, X, YouTube and Threads: @logicintelligencetechnologies (X: @logicintelltech)"],
    ["Check a document", "Every agreement, quotation, invoice and receipt carries a SHA-256 code. Anyone can check it at www.logicintelligencetechnologies.in/verify."],
  ]);

  p.list("How the company is led", [
    "The founder decides about strategy, prices and the scope of every project, and signs every agreement of the company",
    "Payments are made only to the accounts of the company, against an invoice or on our secure payment page",
    "Access rights are given for one task and one person, and are taken back when the task ends",
    `The team is growing: ${OPEN_ROLES.length} roles in ${JOB_CATEGORIES.length} areas are open at www.logicintelligencetechnologies.in/jobs. Every new member signs a digital agreement before the first day.`,
  ]);
  p.list("How you recognise a real message from us", [
    "Our emails come from an address that ends with @logicintelligencetechnologies.in",
    `We call and write from ${COMPANY.phone}`,
    "We never ask for a password, a one-time code or a card number by email, phone or chat",
    "When you are not sure, write to us or check the document on our website before you pay or sign",
  ]);

  // ---- 3
  p.chapter("What we do", "Our five areas of work: websites and shops, business software, AI agents for messages, voice assistants with automation, and the developer platform. Then the industries for which we have prepared solutions, examples for every one of our services, and six solutions for tasks that many businesses have in common.", "Five areas of work. They can be combined in one project.");
  p.entries([
    ["1. Websites, web applications and online shops", "Custom websites, full-stack web applications and shops with online payment. Fast on every phone, easy to find in search engines and simple to update.", "Next.js, React, TypeScript, Tailwind, PostgreSQL / Supabase"],
    ["2. SaaS, CRM, ERP and admin dashboards", "Software for your own processes or as a product for your customers: customers and enquiries, stock and billing, staff and roles, reports, all in one admin area.", "Role-based access, row-level security, subscriptions, exports"],
    ["3. AI agents for messages", "Agents for WhatsApp Business, Instagram, Telegram and your website. They answer day and night from your approved content, collect enquiries and hand over to your team, with reminders until somebody has answered.", "WhatsApp Business Cloud API, Instagram Messaging API, Telegram Bot API, retrieval from your documents (RAG)"],
    ["4. Voice assistants and automation", "AI voice assistants, and automation of tasks that people repeat every day, such as data entry, reports and reminders.", "Speech recognition and speech output, workflow automation, RPA"],
    ["5. Developer platform, SEO and AI visibility", "API keys for language models with prices in Indian rupees, MCP connections for AI tools, and technical SEO, so that search engines and AI assistants find your business.", "REST API, command-line program, MCP, structured data"],
  ]);
  p.list("Industries we have prepared solutions for", [
    "Health care: appointments, patient records, pharmacy, laboratory and billing",
    "Hotels and travel: rooms, packages, trip costs and enquiries on WhatsApp",
    "Education: students, attendance, fees and campus mobility",
    "Retail and e-commerce: products, orders, payments and invoices",
    "Communities and events: members, tickets with QR code and check-in",
    "Services and small businesses: websites, enquiries, billing and follow-up",
  ]);

  p.heading("How the areas work together", 60);
  p.paragraph("A clinic, for example, can have a website with online appointments, an agent on WhatsApp that answers questions at night, and a system for patient records and billing. All three use the same data, so that nobody has to type anything twice. You can start with one part and add the others later.");

  p.heading("Examples for every service", 120);
  p.paragraph("What clients typically ask for in each service. The scope of your project is written down in your quotation.");
  table(r, [{ title: "Service", width: 34, bold: true }, { title: "Examples", width: 66 }], servicesData.map((s) => [s.title, s.whatWeBuild.slice(0, 5).join(", ").replace(/ \u2014 /g, ": ")]), 7.8);
  p.heading("Solutions for typical tasks", 100);
  p.paragraph("These examples show how we solve a task. They are designs of solutions, not references of clients.");
  p.entries(portfolioProjects.map((w): [string, string, string?] => [w.title, w.solution ?? w.description, w.client ? `For: ${w.client.charAt(0).toLowerCase()}${w.client.slice(1)}` : undefined]));

  // ---- 4
  p.chapter("Services and prices", "Every service with what is included and its starting price, the three packages and which one fits your business, the monthly plans for chatbots, AI agents and voice agents, what a price depends on, and what is always included. All prices come from our current price list.", `These are the starting prices on ${fullDate(today)}. A larger scope is priced in a written quotation. The current list is at www.logicintelligencetechnologies.in/pricing.`);
  r.y += 4;
  table(r, [{ title: "Service", width: 32, bold: true }, { title: "Included in the starting price", width: 52 }, { title: "From", width: 16, align: "right" }], SERVICE_STARTER_PLANS.map((s) => [s.name, s.baselineScope.join(", "), `${price(s.startingPricePaise)}${s.unit === "month" ? " / month" : ""}`]), 7.8);
  const plans = (rows: [string, RecurringPlan][]) =>
    table(r, [{ title: "Plan", width: 26, bold: true }, { title: "Included", width: 46 }, { title: "Set-up", width: 13, align: "right" }, { title: "Per month", width: 15, align: "right" }], rows.map(([name, x]) => [name, x.features.join(", "), `${x.isFrom ? "from " : ""}${price(x.setupPaise)}`, price(x.monthlyPaise)]), 7.8);
  p.group("Packages", PACKAGE_PLANS.map((s) => [s.name, s.baselineScope.join("; "), `From ${price(s.startingPricePaise)}`]));

  p.list("Which package fits?", [
    "Digital Launch Pack: for a new business that wants to be found online and receive enquiries",
    "Business Pro Pack: for a business that takes bookings, sends quotations or accepts payments online",
    "Enterprise Pack: for an organisation that needs its own platform with several roles and connections",
  ]);
  p.heading("Chatbots for one or more channels", 120);
  p.paragraph("These plans have a set-up price and a monthly price. Fees of the platforms, such as the conversation fees of Meta, are charged at cost.");
  plans(CHATBOT_CHANNELS.map((x) => [x.name, x]));
  p.heading("AI agents and voice agents", 100);
  plans([...AGENT_PLANS.map((x): [string, RecurringPlan] => [`AI agent: ${x.name}`, x]), ...VOICE_PLANS.map((x): [string, RecurringPlan] => [`Voice agent: ${x.name}`, x])]);

  p.list("What an AI agent can do for you", [
    "Answer questions about your services, prices and opening hours from your approved content",
    "Ask for the name, the phone number and the wish of a customer and save the enquiry",
    "Take requests for appointments and pass them on to your calendar or your team",
    "Hand over to a person and remind your team until the customer has an answer",
  ]);
  p.list("What a price depends on", [
    "The number of pages, functions and user roles",
    "Connections to other systems, such as payments, WhatsApp, accounting or an existing database",
    "The amount of content and data that has to be moved from an old system",
    "The number of conversations, minutes or documents that an AI agent handles in a month",
    "The date on which the system has to be ready",
  ]);
  p.list("What is always included", [
    "Layouts for phones, tablets and computers",
    "HTTPS, access rules and protected keys",
    "A test on our side and your own acceptance before the final payment",
    "The handover of the source code and of all accounts after the final payment",
  ]);

  p.group("Words in this price list", [
    ["Starting price", "The price for the scope that is named beside it. More pages, functions or connections are priced in your quotation before the work begins."],
    ["Set-up", "Paid once: installation, connection of the channels, your content and the first training of the agent."],
    ["Per month", "Operation, monitoring, updates and support of a running agent or chatbot."],
    ["At cost", "Fees of other companies, such as Meta for WhatsApp conversations, are passed on without a surcharge."],
  ]);

  // ---- 6
  p.chapter("How a project runs", "The four phases of every project: discovery with a written scope, a working prototype, engineering with automatic checks, and the handover with support. You see the result of each phase, what we check before a system goes live, and what we need from you during the project.", "Every project follows the same four phases. You see the progress in your client portal and approve each step.");
  p.entries([
    ["1. Discovery and written scope", "We listen to your goals and ask about your processes, your users and your deadline. You receive the scope, the milestones, the price and the timeline in writing. Nothing is built before you agree.", "Result: written quotation and digital agreement"],
    ["2. Working prototype", "You try a first working version on your own phone or computer and tell us what to change. This is cheaper than changes at the end.", "Result: approved prototype"],
    ["3. Engineering and checks", "We build the complete system: pages, database, access rights, payments and connections. Automatic tests run on every change, and we go through our list of 50 points.", "Result: tested system for your acceptance"],
    ["4. Going live, handover and support", "We put the system online, move your data, and hand over the source code, the accounts and the documents. After that we support you, with or without a maintenance plan.", "Result: running system that belongs to you"],
  ]);
  p.list("What we check before a system goes live", [
    "Requirements and architecture: is everything built that was agreed?",
    "Database: correct relations, backups and access rules for each role",
    "Security: sign-in, protected keys, limits against misuse, safe forms",
    "Payments: correct amounts, invoices, receipts and refunds",
    "Speed and layout: every page on phones, tablets and computers",
    "Search engines and accessibility: titles, structure, contrast and keyboard use",
    "AI functions: correct sources, limits and the handover to a person",
    "Release: monitoring, error reports and a way back if something fails",
  ]);
  p.heading(`Our ${ENTERPRISE_CHECKPOINTS.length} checks in ${ENTERPRISE_CHECKLIST_PHASES.length} phases`, 100);
  p.paragraph("The complete list with every requirement is at www.logicintelligencetechnologies.in/checklist. For each project we go through the checks that apply to it.");
  p.entries(ENTERPRISE_CHECKLIST_PHASES.map((x) => [`${x.phase}. ${x.title}`, x.checkpoints.map((c) => c.title.replace(/ \u2192 /g, ", ")).join("; "), `Checks ${x.range.replace("\u2013", " to ")}`]));
  p.list("What belongs to you after the handover", [
    "The complete source code of your project with its history",
    "The accounts for hosting, database and domain, registered in your name",
    "The documents: quotation, agreement, invoices, receipts and the description of the system",
    "The freedom to continue with us, with your own team or with another company",
  ]);
  p.list("Your part in the project", ["One contact person who can decide", "Texts, pictures, logo and access to existing systems", "Feedback on the prototype and the acceptance of each milestone"]);

  // ---- 7
  p.chapter("Commercial terms", "How payment in two milestones works, which documents you receive, how changes are priced, and who owns the source code. Also the optional plans for maintenance and care, how fast we answer each kind of request, and the rules for cancellation and refunds.", "Clear rules for money and documents, the same for every client.");
  p.entries([
    ["Payment", "50% in advance, before the work starts, and 50% at the final handover together with the source code. Other milestones can be agreed for large projects. The rules for refunds are at www.logicintelligencetechnologies.in/refund-policy."],
    ["Ways to pay", "Online on our secure payment page (UPI, cards, net banking), or by bank transfer against an invoice. We never ask you to pay to a personal account."],
    ["Documents", "Written quotation, digital agreement with a SHA-256 seal, invoice for every milestone and receipt for every payment"],
    ["Changes", "New wishes are written down as a change request with their effect on price and time. We start when you have approved them."],
    ["Ownership", "After the final payment the source code, the design and the rights in your project belong to you. Domain and hosting are registered in your name."],
    ["Confidentiality", "What you tell us stays confidential. We sign a non-disclosure agreement on request."],
  ]);
  p.group("Monthly plans for maintenance and care (optional)", Object.values(MAINTENANCE_TIERS).map((t) => [t.name, t.features.join("; "), t.response]));
  p.group("How fast we answer", [...SUPPORT_LEVELS.map((s): [string, string] => [s.level, `First answer within ${s.firstAnswer}. ${s.forWhom}.`]), ["New enquiries", `Answer ${REPLY_TIME.enquiry}`]]);

  p.group("Cancellation and refunds", [
    ["Consultation", "You can move it without extra cost up to 12 hours before the call. If you cancel by then, the fee is refunded in full."],
    ["Starting plans", "Full refund when you cancel in writing before the first call and before the work starts. After that, only work that has not started is refunded."],
    ["Milestones", "A milestone is refunded when you cancel before its work starts. Delivered and accepted milestones are not refunded."],
    ["Maintenance plans", "You can cancel at any time before the next billing date. The plan then runs until the end of the period that is paid."],
    ["Quality", "When work does not meet the criteria in your agreement, we correct it first. If it still does not meet them, you choose a proportional refund or a credit note."],
    ["Double payments", "An amount that was charged twice is refunded in full, without a request from you."],
  ]);
  p.paragraph("The complete rules are at www.logicintelligencetechnologies.in/refund-policy.");

  // ---- 8
  p.chapter("Products and platforms", "The five products that we build and own: Logic Super Intelligence with its five models, Logic Voice, Groundline, Health Care and Campus Drivers. For each one you read what it does, for whom it is made, where to find it, its plans if there are any, and its honest stage today.", `These products are built and owned by ${COMPANY.legalName}. They are not separate companies. Each one shows its stage today.`);
  p.heading("Logic Super Intelligence", 90);
  p.paragraph("One AI workspace for chats, projects, documents and web research with sources. It works on the web, on phones and on computers, in English, Tamil and Tanglish. Developers use the same models through the API console, the command-line program and MCP connections.");
  p.entries([["Stage", "Available"], ["Address", "www.logicintelligencetechnologies.in/logic"], ["Your data", "Chats are used to improve the models only if a person switches this on. It is off by default."]]);
  r.y += 8;
  table(r, [{ title: "Model", width: 34, bold: true }, { title: "Made for", width: 66 }], LOGIC_MODELS.map((m) => [m.label, m.description]), 8);
  p.paragraph("The Logic models are built on open AI models.");
  p.points([
    "Reads PDF files, scanned pages, Word files, tables and pictures, and answers questions about them",
    "Researches on the web and names its sources",
    "Keeps projects with their own instructions, files and conversations, and custom assistants for repeated tasks",
    "Understands speech and reads answers aloud",
    "Works in other software through API keys, the command-line program and MCP connections",
  ]);
  p.group("Plans of Logic Super Intelligence", LOGIC_PLANS.filter((x) => x.pricePaise !== null || x.id === "included").map((x) => [x.id === "included" ? "With your account" : x.name, x.tagline, x.pricePaise === null ? "Included" : `${price(x.pricePaise)} ${x.period}`]));
  p.heading("Logic Voice", 90);
  p.paragraph("A voice-first AI assistant for personal and business use. You speak a request in your own words. Logic Voice works out what you mean, plans the steps, asks you to confirm anything sensitive and answers you by voice.");
  p.entries([
    ["Stage", "In active development"],
    ["Address", "logicvoice.logicintelligencetechnologies.in"],
    ["How it works", "You speak. Speech becomes text, and your request is matched to an action. Questions are answered at once. Every action that writes, sends or deletes stops at a card that shows exactly what will happen, and waits for your approval."],
    ["Control", "One key stops every running action. The assistant can also be used with the keyboard and with typed text."],
    ["Your data", "Each account is separated in the database. Speech is turned into text and not kept as a recording."],
  ]);
  p.heading("Groundline", 90);
  p.paragraph("A voice-and-vision AI product that turns what it sees in the real world into checked digital actions. You allow the camera or upload a picture, say what you want to achieve, and review every result. Nothing is bought or sent without your approval.");
  p.entries([
    ["Stage", "In active development, as a working prototype"],
    ["Address", "www.logicintelligencetechnologies.in/groundline"],
    ["How it works", "You take or upload a photo of a product and write your goal, for example: find a replacement part. Groundline reads the picture and fills in clear result fields. You check every field and decide what to do next."],
    ["Safety", "The camera starts only after your permission. Groundline does not buy, submit forms or contact anybody by itself."],
    ["Planned", "Voice input, marks on the picture and prepared actions for your review"],
  ]);
  p.heading("Health Care", 90);
  p.paragraph("Smart Hospital Platform for clinics and hospitals: appointments, patient records, wards, pharmacy, laboratory and billing in one system, with a workspace for every role. Decision support is always reviewed by a person.");
  p.entries([["Stage", "In pilot"], ["Address", "healthcare.logicintelligencetechnologies.in"], ["How it works", "Patients book online or at the front desk. Doctors see history, notes and prescriptions in one place. Pharmacy, billing and claims continue from the same record. The management sees beds, staff and departments on one dashboard."], ["Areas", "Outpatients, inpatients, intensive care, pharmacy, laboratory and diagnostics, billing and claims, staff, and a portal for patients"], ["Protection", "Every hospital has its own separate records, and every role sees only what it needs. The structure is prepared for the FHIR standard for health data."], ["For whom", "Clinics, hospitals and groups with several branches"], ...HEALTHCARE_PLANS.map((h): [string, string, string] => { const [name, text, cost] = plan(h); return [`Plan: ${name}`, text, cost]; })]);
  p.heading("Campus Drivers", 90);
  p.paragraph("A platform for students and colleges: rides and gate drops, group travel and campus events, with a separate app for verified partner drivers and an admin area for safety and payouts. In Tamil and English.");
  p.entries([
    ["Stage", "In development"],
    ["Address", "www.logicintelligencetechnologies.in/products/campus-drivers"],
    ["How it works", "A student books a ride, a gate drop or an event ticket. A verified partner driver accepts it. The trip is followed with safety tools for both sides. The admin area shows trips, checks of drivers and payouts."],
    ["Parts", "Student app, partner app for drivers, and an admin console with safety centre, coupons and payout ledger"],
    ["Functions", "Sign-in with a one-time code, search for pickup and destination, event tickets with QR check-in, history of all trips, and checks of a driver's documents before the first trip"],
  ]);

  // ---- 9
  p.chapter("Our work", "Systems that we have built or work on: the membership and event platform of the Coimbatore Startup Community, the online shop of The Case Company, and the platform that runs our own company. You see what each system does, who owns it, and what these projects have in common.", "Examples of systems that we have built or work on.");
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
  p.entries([
    ["Website", "Services, prices, products, open roles and legal texts, with online booking and payment"],
    ["Client Workspace", "Every client signs in with an email address and sees every project in nine steps, with tasks, meetings, documents, invoices, messages and support tickets"],
    ["Staff Workspace", "Employees see the clients, tasks and messages that were assigned to them, and nothing else"],
    ["Admin Dashboard", "Enquiries, quotations, agreements, projects, payments and support for the management"],
    ["Documents", "Quotations, agreements, invoices and receipts are made by the system and carry a code that anyone can check"],
  ]);
  p.list("What these projects have in common", [
    "Payments, documents and messages work together without manual steps",
    "Every role sees only the information that it needs",
    "The team of the client manages its own content; we look after the technology",
    "Changes are tested before they reach the users",
  ]);

  // ---- 10
  p.chapter("Technology", "The widely known tools that we use for applications, artificial intelligence, data, payments, messages and hosting. Then the six measures that protect systems and personal data, how we follow the data protection law of India, and which certificates we do not hold.", "We use tools that are widely known, so that other engineers can also continue your system.");
  p.entries([
    ["Websites and applications", "Next.js, React, TypeScript, Tailwind CSS"],
    ["Services and AI", "Python, FastAPI, Node.js, retrieval from your documents (RAG), MCP, language models with open weights"],
    ["Data", "Supabase / PostgreSQL with row-level security and pgvector, Redis, QStash"],
    ["Payments", "Online payment (UPI, cards, net banking)"],
    ["Messages", "WhatsApp Business Cloud API, Instagram Messaging API, Telegram Bot API, email"],
    ["Hosting", "Vercel and Render"],
    ["Quality", "Automatic tests on every change with GitHub Actions, type checks and code rules"],
    ["Devices", "Phones, tablets and computers with the current versions of Chrome, Safari, Edge and Firefox"],
  ]);
  p.group("Security and data protection", [
    ["Row-level security", "The database itself decides who may see each record."],
    ["Encrypted transport", "All connections use HTTPS / TLS."],
    ["Separate rights", "Clients, employees and administrators see only what they need."],
    ["Protected keys", "Keys and passwords are kept outside the code, only on the server."],
    ["Sealed documents", "A SHA-256 seal shows whether a signed agreement was changed."],
    ["Monitoring", "Failures are recorded and reported, so that we can act on them."],
    ["Data protection law", "We align our work with the Digital Personal Data Protection Act, 2023 and the Digital Personal Data Protection Rules, 2025. We ask only for data that is needed, explain why, and give access to or delete personal data on request."],
    ["Certificates", "The company has no ISO 27001 certificate and no SOC 2 report at this time."],
  ]);

  p.group("How we use artificial intelligence responsibly", [
    ["Sources", "An agent answers from content that you have approved. When the content has no answer, it says so and offers a person."],
    ["Fixed rules", "Prices, bookings and records are handled by ordinary software with fixed rules, so that a wrong answer of an AI cannot change them."],
    ["Approval", "Actions with consequences wait for a person."],
    ["Limits", "Limits for requests, length and cost protect against misuse and surprises on the bill."],
    ["Your content", "Content from client projects is not used to train our models."],
  ]);
  p.list("Speed, search engines and accessibility", [
    "Pages are prepared in advance and delivered from servers near the visitor",
    "Titles, descriptions, structured data and a sitemap help search engines and AI assistants to understand each page",
    "Text has enough contrast, forms can be used with the keyboard, and pictures have a description",
    "Layouts are checked from small phones to large screens",
  ]);

  // ---- 11
  p.chapter("Questions and answers", "The questions that clients ask most often before they start: about prices, time, changes, ownership, data, support, languages and what happens if the project should be stopped. With short and clear answers, and the page where you can read more.", "Short answers to the questions that we hear most often.");
  p.group("Before the project", [
    ["How do we begin?", `With a consultation by video call. It costs ${price(CONSULTATION_FEE_PAISE)}. After it you receive a written quotation.`],
    ["Do you offer trials without payment?", "No. Every service is a paid service. You see a working prototype early in the project and approve it before we continue."],
    ["Can you name a fixed price?", "Yes, in the written quotation. The price list shows where each service starts, and your scope decides the final price."],
    ["Is GST added?", "No. The company is not registered under GST at this time, so no GST is charged."],
    ["Do we have to come to Coimbatore?", "No. All meetings take place by video call, and you follow the project in your Client Workspace."],
  ]);
  p.group("During the project", [
    ["Who works on our project?", "The people you talk to. We do not pass projects on to other companies."],
    ["Can we change something later?", "Yes. You write the change in your workspace. You receive its effect on price and time and decide."],
    ["How do we see the progress?", "Your Client Workspace shows each of the nine steps, what is done and what we need from you."],
    ["What do you need from us?", "One contact person who can decide, your texts and pictures, and access to the systems that we connect."],
  ]);
  p.heading("After the project", 80);
  p.entries([
    ["Who owns the software?", "You, after the final payment: the source code, the design and the rights in your project."],
    ["What if we want to leave?", "You take the code and the accounts with you. We use widely known tools, so that other engineers can continue."],
    ["Do we need a maintenance plan?", "It is optional. Without a plan you can still open a support ticket."],
    ["In which languages can the software work?", "In English and Tamil, and in other languages when they are part of the scope."],
    ["What happens to our data?", "It stays in your accounts. We ask only for data that is needed and delete it on request, as far as the law allows."],
  ]);

  // ---- 12
  p.chapter("Contact", "How to start a project, what happens in the four steps between your first message and the start of the work, and which details help us to answer quickly. With all ways to reach us, our working hours, and where to find open roles or to ask about a partnership.", "Tell us what you want to build. You receive an answer from a person, not only from a machine.");
  p.entries([
    ["Start a project", "Book a consultation by video call at www.logicintelligencetechnologies.in/book-consultation, or send your enquiry at www.logicintelligencetechnologies.in/contact."],
    ["Email", `${COMPANY.email}  |  ${COMPANY.emails.vikash}`],
    ["Phone and WhatsApp", COMPANY.phone],
    ["Hours", "Monday to Saturday, 10:00 to 19:00 (Indian time)"],
    ["LinkedIn", COMPANY.linkedinUrl],
    ["Address", COMPANY.address, "Our services are delivered online."],
    ["Careers", "Open roles are at www.logicintelligencetechnologies.in/jobs. For partnerships please write to us by email."],
  ]);
  p.group("What happens after you write to us", [
    ["1. Answer", `You receive an answer ${REPLY_TIME.enquiry}.`],
    ["2. Conversation", "We talk by video call about your goals, your processes and your deadline."],
    ["3. Written quotation", "You receive the scope, the price and the milestones in writing and can ask for changes."],
    ["4. Start", "You sign the digital agreement and pay the first milestone. Then the work begins."],
  ]);
  p.list("What helps us to answer quickly", ["What should the system do, and for whom?", "Which systems do you use today?", "When do you need it, and what budget do you have in mind?"]);
  return p.finish("Company Profile");
}

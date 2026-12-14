export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string; // 1-2 sentences shown on the blog list page
  category: string;
  publishedAt: string; // "2026-08-28"
  readingTime: string; // "5 min read"
  image: string;
  author: {
    name: string;
    role: string;
  };
  // Body is an array of simple content blocks so we don't need a markdown
  // parser dependency — add paragraphs, headings, and lists as plain objects.
  body: (
    | { type: "paragraph"; text: string }
    | { type: "heading"; text: string }
    | { type: "list"; items: string[] }
  )[];
};

export const blogPosts: BlogPost[] = [
  {
    slug: "supabase-row-level-security-for-client-portals",
    title: "Supabase Row Level Security for Client Portals: Keeping Each Client's Data Private",
    excerpt:
      "How we make sure one client can never see another client's projects, invoices or messages, even if the app code has a bug.",
    category: "Engineering",
    publishedAt: "2026-12-15",
    readingTime: "7 min read",
    image: "/images/blog/saas-vs-custom-software.jpg",
    author: { name: "Vikash Saravanan", role: "Founder & CEO" },
    body: [
      {
        type: "paragraph",
        text: "A client portal holds the most sensitive things a business shares with a software partner: contracts, invoices, project files and private messages. The worst bug a portal can have is not a crash. It is one client seeing another client's data. This article explains how we prevent that with Postgres Row Level Security (RLS) in Supabase, and why we do not rely on application code alone.",
      },
      { type: "heading", text: "Why filtering in the app is not enough" },
      {
        type: "paragraph",
        text: "Most apps protect data with a line like \"where client_id = the signed-in user\". That works until someone forgets the line in one new query, or a new API route is added in a hurry. One missed filter exposes every row in the table. RLS moves the rule into the database itself, so the database refuses to return rows the user is not allowed to see, whatever query the app sends.",
      },
      { type: "heading", text: "The basic pattern" },
      {
        type: "list",
        items: [
          "Turn RLS on for every table that holds client data. A table with RLS on and no policy returns nothing, which is the safe default.",
          "Give each row an owner column, such as client_id, that links to the signed-in user.",
          "Write a select policy that only allows rows where the owner matches auth.uid(), the user id Supabase reads from the login token.",
          "Write separate insert and update policies. Being allowed to read a row does not mean being allowed to change it.",
          "Keep the service-role key on the server only. It bypasses RLS, so it must never reach the browser.",
        ],
      },
      { type: "heading", text: "Staff and admins need different rules" },
      {
        type: "paragraph",
        text: "A portal has more than one kind of user. Clients see only their own engagements. Staff see only the engagements they are assigned to. Admins see everything. We keep these roles in a separate table and check them inside the policy with a small helper function, marked security definer so it can read the roles table without opening that table to everyone. The policy then reads like plain English: a row is visible if you own it, if you are assigned to it, or if you are an admin.",
      },
      { type: "heading", text: "Mistakes we check for" },
      {
        type: "list",
        items: [
          "Tables created by a migration without RLS turned on. We check for these with a query against the Postgres catalog before every release.",
          "Policies that use a value the user can change, such as a field in their own profile, to decide what they can see.",
          "Views and functions that quietly run with the owner's rights and skip RLS.",
          "Storage buckets. Files need their own policies; a private table does not make the uploaded files private.",
        ],
      },
      { type: "heading", text: "Fail closed" },
      {
        type: "paragraph",
        text: "If the login check errors or times out, the answer must be \"no access\", never \"show everything\". RLS helps here too: with no valid user id, auth.uid() is empty and no policy matches, so nothing comes back. We still write the app so that an auth error shows a sign-in screen instead of a half-loaded page.",
      },
      {
        type: "paragraph",
        text: "If you are building a portal for your own clients and want a second pair of eyes on its data rules, book a ₹49 consultation and bring your schema. We will walk through it with you.",
      },
    ],
  },
  {
    slug: "cashfree-webhook-idempotency",
    title: "Cashfree Webhooks Done Right: Signatures, Duplicates and Never Charging Twice",
    excerpt:
      "Payment webhooks arrive late, twice or out of order. Here is how we handle Cashfree webhooks so every payment is recorded exactly once.",
    category: "Engineering",
    publishedAt: "2026-12-15",
    readingTime: "7 min read",
    image: "/images/blog/website-pricing-breakdown.jpg",
    author: { name: "Vikash Saravanan", role: "Founder & CEO" },
    body: [
      {
        type: "paragraph",
        text: "When a customer pays online, the payment gateway tells your server through a webhook: a message sent to a URL on your site. It sounds simple. In practice webhooks can arrive twice, arrive late, arrive before the customer is back on your site, or be faked by someone who knows your URL. This is how we handle Cashfree webhooks on our own site and on the projects we build.",
      },
      { type: "heading", text: "1. Check the signature first" },
      {
        type: "paragraph",
        text: "Cashfree signs every webhook with your secret key and sends the signature and a timestamp in the request headers. Before reading anything else, recompute the signature from the raw request body and compare it in constant time. If it does not match, reply with an error and store nothing. Read the raw body, not parsed JSON, because re-serialising JSON can change spacing and break the check.",
      },
      { type: "heading", text: "2. Treat the webhook as a hint, not the truth" },
      {
        type: "paragraph",
        text: "Even with a valid signature, we do not mark an order as paid straight from the webhook. The webhook only tells us which order to look at. We then ask Cashfree's API for the current status of that order and act on that answer. This protects against stale or out-of-order events, such as a \"failed\" event for an earlier attempt arriving after a successful one.",
      },
      { type: "heading", text: "3. Make duplicates harmless" },
      {
        type: "list",
        items: [
          "Store every verified event with a unique key built from the event type, order and payment. A second copy of the same event hits the unique constraint and is skipped.",
          "Make the \"mark as paid\" step conditional: only update an order that is not already paid. Running it twice changes nothing.",
          "Issue invoices and receipts with their own unique keys, so a retry never creates a second invoice number.",
          "Reply with a success code once the event is safely handled, and a server error only when you want Cashfree to retry.",
        ],
      },
      { type: "heading", text: "4. Do not depend on the webhook alone" },
      {
        type: "paragraph",
        text: "Webhooks can be delayed, and sometimes a customer closes the tab before returning. We use three paths that all run the same idempotent settlement: the webhook, the customer's return to the payment status page, and a scheduled job that re-checks recent unpaid orders. Whichever arrives first records the payment; the others find it already done.",
      },
      { type: "heading", text: "5. Tell the customer the truth" },
      {
        type: "paragraph",
        text: "While a bank is still confirming, the status page says so and asks the customer not to pay again. When a payment fails, it says that no money was taken for that attempt. Clear words at this step prevent most duplicate payments before they happen.",
      },
      {
        type: "paragraph",
        text: "Need Cashfree payments added to your website or app? Our E-Commerce Website and Full Stack Web Development services include Cashfree checkout set up this way.",
      },
    ],
  },
  {
    slug: "reliable-transactional-email-with-an-outbox",
    title: "Why Our Emails Do Not Get Lost: The Email Outbox Pattern",
    excerpt:
      "Receipts, login codes and agreement links must arrive even when the email provider has a bad minute. Here is the simple pattern that makes that happen.",
    category: "Engineering",
    publishedAt: "2026-12-15",
    readingTime: "6 min read",
    image: "/images/blog/saas-vs-custom-software.jpg",
    author: { name: "Vikash Saravanan", role: "Founder & CEO" },
    body: [
      {
        type: "paragraph",
        text: "A client pays, and the receipt never arrives. A new user signs up, and the login code never comes. Usually the email provider had a short outage at exactly the wrong moment, and the app sent the email once and gave up. The fix is an outbox: a small table where every email is written down before anyone tries to send it.",
      },
      { type: "heading", text: "How the outbox works" },
      {
        type: "list",
        items: [
          "When the app needs to send an email, it first saves a row: who it is for, which template, and the data to fill in.",
          "It then tries to send straight away, so most emails still go out within seconds.",
          "If sending fails, the row stays in the table with the error and a time for the next attempt.",
          "A scheduled job picks up waiting rows and tries again, waiting a little longer after each failure.",
          "After five failed attempts the row is marked as failed and shows up for an admin to look at, instead of retrying forever.",
        ],
      },
      { type: "heading", text: "Preventing double emails" },
      {
        type: "paragraph",
        text: "Retries bring a new risk: sending the same receipt twice. Every outbox row has an idempotency key, for example the payment reference plus the email type. If the same email is requested again with the same key, the app finds the existing row instead of creating a new one. A job also resets rows that were stuck halfway through sending, so a crash in the middle never leaves an email in limbo.",
      },
      { type: "heading", text: "Keep the queue private and small" },
      {
        type: "list",
        items: [
          "Only the server and admins can read the outbox table; it is locked down with Row Level Security.",
          "Store the minimum needed to send the email, not whole documents.",
          "Clean up the data of delivered emails after a while, keeping only what you need for records.",
        ],
      },
      { type: "heading", text: "What the user sees" },
      {
        type: "paragraph",
        text: "If an email is delayed, the screen should not pretend it was sent. Our forms say \"we will email you shortly\" and offer another way to reach us, such as WhatsApp, so nobody is left waiting without a next step.",
      },
      {
        type: "paragraph",
        text: "Every project we build with email, from booking systems to client portals, uses this pattern by default.",
      },
    ],
  },
  {
    slug: "how-voice-deepfake-detection-works",
    title: "How Voice Deepfake Detection Works, in Plain English",
    excerpt:
      "Cloned voices are now cheap to make. Here is how software like VoiceShield checks whether a caller's voice is real, without the jargon.",
    category: "AI & Security",
    publishedAt: "2026-12-15",
    readingTime: "6 min read",
    image: "/images/blog/website-pricing-breakdown.jpg",
    author: { name: "Vikash Saravanan", role: "Founder & CEO" },
    body: [
      {
        type: "paragraph",
        text: "A few seconds of someone's voice from a video or voicemail is now enough to make a convincing clone. Scammers use cloned voices to pose as a boss asking for an urgent transfer, or a relative in trouble. Voice deepfake detection is the software that listens to a call and estimates whether the voice is a real person speaking live. Here is how it works, and what it can and cannot do.",
      },
      { type: "heading", text: "Layer 1: fast signal checks" },
      {
        type: "paragraph",
        text: "Real voices come from a throat and a mouth in a room. Synthetic voices are produced by a model and often carry small tell-tale patterns in the sound itself, for example unnatural smoothness in certain frequencies, missing breath sounds, or odd transitions between words. Simple acoustic and spectral checks can spot many of these in milliseconds, before any heavier AI model is called. In VoiceShield these fast checks run first.",
      },
      { type: "heading", text: "Layer 2: AI classification" },
      {
        type: "paragraph",
        text: "When the quick checks are unsure, a trained model looks at the audio in more detail and gives a score for how likely it is to be synthetic. A score, not a yes or no, matters: it lets a business choose its own threshold, such as flagging a call for review at one level and blocking a payment request at a higher one.",
      },
      { type: "heading", text: "Layer 3: liveness challenges" },
      {
        type: "paragraph",
        text: "A recording or a pre-generated clip cannot answer a question it has not heard. Liveness checks ask the caller to say something unpredictable, such as a short random phrase, and confirm the reply was spoken live and in time. This is the same idea as a bank asking for a one-time code.",
      },
      { type: "heading", text: "What detection cannot promise" },
      {
        type: "list",
        items: [
          "No detector catches every clone. New voice models appear often, so detectors must be updated too.",
          "Poor phone lines and background noise make every check harder.",
          "Detection works best as one layer, together with call-back checks and clear rules for approving payments.",
        ],
      },
      {
        type: "paragraph",
        text: "VoiceShield is built by Logic Intelligence Technologies for businesses that take payment or identity decisions over voice calls. See the VoiceShield product page for its specifications, or book a ₹49 consultation to discuss your setup.",
      },
    ],
  },
  {
    slug: "what-a-business-website-includes-8999-to-25000",
    title: "What You Get in a ₹8,999 to ₹25,000 Website",
    excerpt:
      "A clear look at what each of our website starting plans includes, what costs extra, and how to choose the right one.",
    category: "Guides",
    publishedAt: "2026-12-15",
    readingTime: "6 min read",
    image: "/images/blog/website-pricing-breakdown.jpg",
    author: { name: "Vikash Saravanan", role: "Founder & CEO" },
    body: [
      {
        type: "paragraph",
        text: "Our website services start at ₹8,999 and go up to ₹25,000 for the starting plan, depending on what the site needs to do. The starting price is what the listed scope costs; larger scopes are quoted in writing before any work begins. Here is what each starting plan includes, so you can see which one fits before you talk to anyone.",
      },
      { type: "heading", text: "The website starting plans" },
      {
        type: "list",
        items: [
          "Business Website, from ₹8,999: 5 pages, contact form and WhatsApp button, SEO basics, mobile responsive. Right for most service businesses that need to be found and contacted.",
          "Hotel & Hospitality Website, from ₹12,999: 5 pages, room gallery, booking enquiry form, WhatsApp and Google Maps.",
          "Travel Agency Website, from ₹15,999: 6 pages, trip cost calculator for live quotations, WhatsApp lead capture and package listings.",
          "E-Commerce Website, from ₹20,000: up to 50 products, cart and Cashfree checkout, order management and GST invoices.",
          "Full Stack Web Development, from ₹25,000: up to 8 pages plus an admin panel, user login and roles, database and APIs, deployment with SSL and a 30-day bug-fix warranty.",
        ],
      },
      { type: "heading", text: "What usually costs extra" },
      {
        type: "list",
        items: [
          "More pages or unique page designs than the plan lists.",
          "Writing your content, or professional photos, if you do not have them yet.",
          "Integrations beyond the plan, such as a CRM, SMS or a second payment method.",
          "The domain name and hosting plan, which are paid to the provider in your name.",
        ],
      },
      { type: "heading", text: "After launch" },
      {
        type: "paragraph",
        text: "Websites need small updates, security patches and someone to call when something breaks. Every service has optional maintenance plans, listed on our Maintenance Plans page, so you know the monthly cost from the start instead of being surprised later.",
      },
      { type: "heading", text: "How to choose" },
      {
        type: "list",
        items: [
          "If customers only need to find you and get in touch, start with the Business Website.",
          "If they need to book, request a quote or pay online, choose the plan built for that, or Full Stack for anything custom.",
          "If you are unsure, a ₹49 consultation gets you a straight answer and a written quotation.",
        ],
      },
      {
        type: "paragraph",
        text: "All prices are listed on our Pricing page, and every service has a View Specifications page with the full scope.",
      },
    ],
  },
  {
    slug: "how-much-should-a-business-website-cost-in-india-2026",
    title: "How Much Should a Business Website Cost in India in 2026?",
    excerpt:
      "A plain breakdown of what actually drives website pricing — so you know what you're paying for before you get a quote.",
    category: "Guides",
    publishedAt: "2026-08-28",
    readingTime: "6 min read",
    image: "/images/blog/website-pricing-breakdown.jpg",
    author: {
      name: "Vikash Saravanan",
      role: "Founder & CEO",
    },
    body: [
      {
        type: "paragraph",
        text: "If you've asked three different agencies for a quote, you've probably gotten three very different numbers — anywhere from ₹15,000 to ₹5,00,000+. That range isn't agencies padding their prices; it reflects genuinely different products. Here's what actually separates a ₹20,000 website from a ₹2,00,000 one, so you can tell what you're really paying for before you sign anything.",
      },
      { type: "heading", text: "The three broad price bands" },
      {
        type: "list",
        items: [
          "₹15,000 – ₹50,000: A brochure-style site — home, about, services, contact. Good for establishing credibility when someone Googles you. No custom functionality beyond a contact form.",
          "₹50,000 – ₹2,00,000: Business sites with real functionality — booking systems, payment integration, a blog, an admin panel so you can update content yourself without calling the developer every time.",
          "₹2,00,000+: Custom web applications — think a full ordering platform, a client portal, or a SaaS product. This is software development, not just a website.",
        ],
      },
      { type: "heading", text: "What actually drives the cost" },
      {
        type: "list",
        items: [
          "Number of unique page designs — not total pages. A blog with one template and 50 posts costs the same to build as one with 3 posts. What's expensive is unique layouts.",
          "Custom functionality — booking systems, payment gateways, multi-user dashboards, and third-party integrations (CRM, WhatsApp, SMS) each add real development time.",
          "Content readiness — if you don't have copy, photos, or a logo ready, expect extra time and cost for content creation, not just building.",
          "Ongoing maintenance — a one-time build is cheaper upfront than a retainer, but if your site needs regular updates, factor in monthly maintenance from the start rather than as a surprise later.",
        ],
      },
      { type: "heading", text: "The question that matters more than the price" },
      {
        type: "paragraph",
        text: "Before comparing quotes, ask what happens after launch. A cheap site with no support plan often costs more in the long run — every small change becomes a new invoice, and if the developer disappears, you're stuck. Ask specifically: who owns the code, where is it hosted, and what does a content update cost six months from now?",
      },
      {
        type: "paragraph",
        text: "If you want a straight answer on what your specific project would actually cost, our Pricing page lists a clear starting price for every service, and a ₹49 consultation gets you a written quotation for your exact scope.",
      },
    ],
  },
  {
    slug: "saas-vs-custom-software-which-does-your-business-need",
    title: "SaaS vs Custom Software: Which Does Your Business Actually Need?",
    excerpt:
      "The honest trade-offs between buying an off-the-shelf tool and building something custom for your business.",
    category: "Guides",
    publishedAt: "2026-08-28",
    readingTime: "5 min read",
    image: "/images/blog/saas-vs-custom-software.jpg",
    author: {
      name: "Vikash Saravanan",
      role: "Founder & CEO",
    },
    body: [
      {
        type: "paragraph",
        text: "Every SaaS tool's landing page will tell you it's the answer to everything, and every custom-software agency will tell you off-the-shelf tools can't handle your business. Neither is fully honest. Here's the actual test: it comes down to whether your workflow is genuinely different from everyone else's, or whether you just think it is.",
      },
      { type: "heading", text: "When SaaS wins" },
      {
        type: "list",
        items: [
          "Your process is standard — invoicing, basic CRM, email marketing, project tracking. Thousands of businesses need exactly this; someone has already built and refined it.",
          "You need it running this week, not in three months.",
          "Your budget is monthly and small, not a large one-time spend.",
          "You don't have in-house technical people to maintain something custom.",
        ],
      },
      { type: "heading", text: "When custom software is worth it" },
      {
        type: "list",
        items: [
          "Your workflow actually is different — a booking system that needs to handle multi-location scheduling with rules no generic tool supports.",
          "You're stitching together 4-5 different SaaS tools with manual work in between, and that manual work is costing real hours every week.",
          "The tool is core to your competitive advantage, not just internal admin — customers interact with it directly.",
          "You've outgrown the per-seat or per-transaction pricing of SaaS tools and it's now cheaper to own the software outright.",
        ],
      },
      { type: "heading", text: "The honest middle ground" },
      {
        type: "paragraph",
        text: "Most businesses don't need to choose one path forever. It's common to start on SaaS tools to validate a process cheaply, then move to custom software once you know exactly what you need and the SaaS costs or limitations start to hurt. Building custom on day one, before you've proven the workflow, is often the more expensive mistake.",
      },
      {
        type: "paragraph",
        text: "If you're not sure which side of this line your business is on, that's a conversation worth having before you commit budget either way — tell us what you're trying to solve and we'll give you a straight answer, even if that answer is \"you don't need us yet.\"",
      },
    ],
  },
];

export function getPostBySlug(slug: string): BlogPost | undefined {
  return blogPosts.find((post) => post.slug === slug);
}

/** Short factual answers shared by the pages ("In short" blocks), FAQ data and /llms files. */
import { COMPANY } from "@/config/company";
import { FOUNDER } from "@/config/founder";
import { CONSULTATION_FEE_PAISE, PROJECT_ENQUIRY_FEE_PAISE, SERVICE_COUNT, SERVICE_STARTER_PLANS, formatPaise } from "@/config/catalog";

const SITE = COMPANY.websiteUrl.replace(/\/$/, "");
const u = (path: string) => `${SITE}${path}`;
const LOCATION = `${COMPANY.location.city}, ${COMPANY.location.state}, ${COMPANY.location.country}`;

export const QUICK_ANSWERS: Array<{ q: string; a: string }> = [
  {
    q: "What is Logic Intelligence Technologies?",
    a: `Logic Intelligence Technologies (LIT) is an MSME-registered AI and software engineering company in ${LOCATION} (Udyam ${COMPANY.registration.msmeUdyamNumber}). It offers ${SERVICE_COUNT} services with published starting prices, from websites and custom software to AI agents, and builds its own products: Logic Voice, Health Care, Groundline and Campus Drivers.`,
  },
  {
    q: "Who is Vikash Saravanan?",
    a: `Vikash Saravanan is the Founder and CEO of Logic Intelligence Technologies, an AI and software engineering company in Coimbatore, India, and Chief Technology Officer of the Coimbatore Startup Community (CSC). He is an AI systems engineer and full-stack developer, studying ${FOUNDER.education.degree} at ${FOUNDER.education.institution} (${FOUNDER.education.timeline}).`,
  },
  {
    q: "How much does a project with LIT cost?",
    a: `Every service has a published starting price, from ${formatPaise(Math.min(...SERVICE_STARTER_PLANS.map((p) => p.startingPricePaise)))}. There is no fixed upper price: the final quote depends on your requirements. A consultation costs ${formatPaise(CONSULTATION_FEE_PAISE)}, and there are no free demos or trials. Payments are made online through Logic Intelligence Technologies.`,
  },
  {
    q: "How do I start a project with LIT?",
    a: `Book a ${formatPaise(CONSULTATION_FEE_PAISE)} consultation at ${u("/book-consultation")}, submit a paid project enquiry (${formatPaise(PROJECT_ENQUIRY_FEE_PAISE)}) at ${u("/contact")}, or pay a service's starting plan directly on its page. You then receive a written quotation, sign a digital agreement and track the work in a client portal.`,
  },
  {
    q: "What products has Logic Intelligence Technologies built?",
    a: "LIT builds its own products: Logic Super Intelligence (Swift, Core, Prism, Forge and Apex), Logic Voice (voice-first AI assistant), Health Care (hospital and clinic management), Groundline and Campus Drivers. Clients can also commission custom versions tailored to their operations.",
  },
  {
    q: "What is Logic Super Intelligence?",
    a: "Logic Super Intelligence (Logic SI) is the multimodal AI workspace built by Logic Intelligence Technologies. Powered by Logic Swift 1.0, Logic Core 1.0 and Logic Apex 1.0, it reads PDFs and scanned exam or business documents, handles English and Tamil voice queries, runs live research, writes code and operates under token-based plan limits.",
  },
  {
    q: "Is LIT a partner of the Coimbatore Startup Community?",
    a: `Yes. Logic Intelligence Technologies is the official technology partner of the Coimbatore Startup Community (CSC Circle) and built its member, event, ticketing and payments platform. Details: ${u("/partners/csc-circle")}.`,
  },
  {
    q: "How can I contact Logic Intelligence Technologies?",
    a: `Email ${COMPANY.email}, call or WhatsApp ${COMPANY.phone}, or use the contact page at ${u("/contact")}. LIT only contacts clients from the ${new URL(SITE).hostname.replace(/^www\./, "")} domain and this phone number.`,
  },
];

/**
 * Auto-learning, pure part: turns consented Logic chats into clean, redacted
 * training pairs. No I/O here — collect.ts does the database work.
 */
import { SERVICE_STARTER_PLANS } from "@/config/catalog";

export type ChatRow = Readonly<{
  id: string;
  conversation_id: string;
  role: string;
  content: string;
  feedback: number | null;
  created_at: string;
  /** Who served the reply: a Logic model label, or a user's own provider model. */
  model?: string | null;
}>;

/**
 * Only replies served by Logic's own models (open engines behind a "Logic …"
 * label) may become training data. Replies from a user's own key (Claude,
 * ChatGPT, Gemini…) are excluded: those providers' terms forbid training
 * competing models on their outputs.
 */
export function isTrainableReply(model: string | null | undefined): boolean {
  return typeof model === "string" && /^Logic [A-Z][A-Za-z]+ \d/.test(model.trim());
}

export type Example = Readonly<{ messageId: string; question: string; answer: string; quality: 0 | 1 | 2 }>;

const RULES: ReadonlyArray<[RegExp, string]> = [
  // Secrets first so their pieces are not half-matched by later rules.
  [/\b(?:lsi_live|lit_sk|sk|gsk|pk|rk)_[A-Za-z0-9_-]{12,}\b/g, "[secret]"],
  [/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g, "[email]"],
  [/\b[\w.-]{2,}@(?:ok\w+|ybl|upi|paytm|ibl|axl|apl|sbi|icici|hdfc\w*)\b/gi, "[upi]"],
  [/\b(?:\d[ -]?){13,19}\b/g, "[card]"],
  [/\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, "[aadhaar]"],
  [/\b[A-Z]{5}\d{4}[A-Z]\b/g, "[pan]"],
  [/(?:\+?91[ -]?)?\b[6-9]\d{4}[ -]?\d{5}\b/g, "[phone]"],
  [/\+\d{1,3}[ -]?\d[\d -]{7,14}\d/g, "[phone]"],
];

/** Removes emails, phone numbers, UPI IDs, card, Aadhaar and PAN numbers and API keys. */
const GREETING_NAME = /\b(Hello|Hi|Hey|Dear|Vanakkam|Hai)[ \t]+[A-Z][\p{L}'.-]*(?:[ \t]+[A-Z][\p{L}'.-]*){0,3}(?=[!,.:])/gu;
const escapeRe = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function redactPersonalData(text: string, names: ReadonlyArray<string> = []): string {
  let t = RULES.reduce((acc, [re, label]) => acc.replace(re, label), text);
  // Known names of the person (from their account), longest first.
  for (const n of [...names].map((v) => v.trim()).filter((v) => v.length >= 3).sort((x, y) => y.length - x.length)) {
    t = t.replace(new RegExp(`\\b${escapeRe(n)}\\b`, "gi"), "[name]");
  }
  // "Hello Vikash Saravanan!" → "Hello!"
  return t.replace(GREETING_NAME, "$1");
}

const FAILURE = /could not (?:answer|finish)|try again in a moment|something went wrong|i(?:'m| am) unable to/i;

export function isUsable(question: string, answer: string): boolean {
  const q = question.trim();
  const a = answer.trim();
  return q.split(/\s+/).length >= 3 && a.length >= 40 && !FAILURE.test(a);
}

/**
 * Pairs each user message with the assistant reply that follows it. Replies the
 * user rated down are dropped; rated-up replies get quality 2.
 */
export function pairExamples(rows: ReadonlyArray<ChatRow>): Example[] {
  const sorted = [...rows].sort((a, b) => a.conversation_id.localeCompare(b.conversation_id) || a.created_at.localeCompare(b.created_at));
  const out: Example[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const q = sorted[i];
    const a = sorted[i + 1];
    if (q.role !== "user" || a.role !== "assistant" || q.conversation_id !== a.conversation_id) continue;
    if (a.feedback === -1) continue;
    if (!isTrainableReply(a.model)) continue;
    const question = redactPersonalData(q.content).slice(0, 4000);
    const answer = redactPersonalData(a.content).slice(0, 8000);
    if (!isUsable(question, answer)) continue;
    out.push({ messageId: a.id, question, answer, quality: a.feedback === 1 ? 2 : 1 });
  }
  return out;
}

const CONCEPTS = [
  "What is an artificial neuron and how does it compute its output?",
  "Explain backpropagation step by step with the chain rule.",
  "What is gradient descent and what does the learning rate do?",
  "What is a transformer and how does self-attention work?",
  "What is tokenization and why do LLMs use byte-pair encoding?",
  "What is the difference between pre-training, fine-tuning and LoRA?",
  "What is retrieval-augmented generation (RAG) and when should it be used?",
  "What is an AI agent and how is it different from a chatbot?",
  "What are guardrails in production AI systems?",
  "What is overfitting and how do you detect it?",
  "Explain cross-entropy loss in simple words.",
  "What is an embedding and what is a vector database used for?",
  "What is MCP (Model Context Protocol)?",
  "How should an API handle rate limits and idempotency?",
  "What is the difference between HTTP and HTTPS?",
  "What is a CI/CD pipeline?",
  "Explain race conditions with a ticket-booking example.",
  "What is the bias-variance trade-off?",
  "How does a convolutional neural network detect edges?",
  "What is prompt injection and how do you defend against it?",
];

/**
 * Skill curriculum, taught one unit at a time: the teacher answers questions in
 * list order, so a unit is finished before the next one starts. General
 * knowledge only — no personal data — in English, Tamil and Tanglish.
 */
export const SKILL_CURRICULUM: ReadonlyArray<Readonly<{ unit: string; questions: ReadonlyArray<string> }>> = [
  {
    unit: "Neurons and deep learning",
    questions: [
      "A neuron has inputs x = [0.5, 0.8], weights w = [1.2, -0.4] and bias 0.1. Compute its sigmoid output step by step.",
      "Why does a network with many layers learn shapes that a single layer cannot? Explain with lines, curves and a ring.",
      "What is cross-entropy loss, and why is -log(0.5) = 0.693 called the coin-flip loss?",
      "Input 2, weight 3, target 10, loss (z - 10)^2. Compute the gradient with the chain rule, then one step with learning rate 0.1.",
      "What does the Adam optimiser add on top of plain gradient descent?",
      "Why can validation accuracy get worse in the first few training steps before it improves?",
      "How is the training loop of a 1,000-weight network the same as the loop behind GPT-3, and what is different?",
      "Neural network la backpropagation epdi work aagudhu? Simple ah sollunga.",
    ],
  },
  {
    unit: "History of machine learning",
    questions: [
      "What did Thomas Bayes contribute to machine learning, and where is Bayes' theorem used today?",
      "What is least squares, and why is there a priority dispute between Legendre and Gauss?",
      "What did Cauchy's 1847 note have to do with training neural networks today?",
      "How did Markov's study of letters in Eugene Onegin lead to next-token prediction?",
      "What is maximum likelihood, and how does it give us the loss most classifiers use?",
      "What is Shannon entropy, and how does it appear in cross-entropy loss?",
      "What was Rosenblatt's perceptron learning rule, and why did interest in it fade after 1969?",
      "What did the 1986 backpropagation paper by Rumelhart, Hinton and Williams show?",
      "What did the 2017 paper 'Attention Is All You Need' introduce?",
    ],
  },
  {
    unit: "Places",
    questions: [
      "What are the best-known places to visit in Coimbatore and around it?",
      "Name the districts of Tamil Nadu and what a few of them are known for.",
      "What is the difference between a state capital and a district headquarters in India? Give Tamil Nadu examples.",
      "Ooty, Kodaikanal and Valparai: how do these hill stations differ for a weekend trip?",
      "What are the major temples of Tamil Nadu and the cities they are in?",
      "If someone asks for a shop's exact address or phone number, how should an assistant answer when it has no live search result?",
      "சென்னையில் பார்க்க வேண்டிய முக்கியமான இடங்கள் எவை?",
      "Madurai la enna enna famous places irukku?",
    ],
  },
  {
    unit: "Food",
    questions: [
      "What is a traditional South Indian breakfast, and what goes into idli, dosa and pongal?",
      "Explain the difference between sambar, rasam and kuzhambu.",
      "What is Chettinad cuisine known for?",
      "Give a simple vegetarian meal plan for one day using Tamil Nadu home food.",
      "What are the main food groups, and how do you build a balanced plate?",
      "What should an assistant say when someone asks for medical diet advice for a health condition?",
      "தமிழ்நாட்டின் பாரம்பரிய இனிப்பு வகைகள் என்ன?",
      "Coimbatore la famous food enna? Konjam list pannunga.",
    ],
  },
  {
    unit: "Colours",
    questions: [
      "What are primary, secondary and tertiary colours?",
      "How do RGB, HEX and HSL describe the same colour? Convert #0EA5E9 to RGB.",
      "What are complementary, analogous and triadic colour schemes? Give one example of each.",
      "How do you check that text colour has enough contrast on a background for accessibility?",
      "What feelings do warm and cool colours usually suggest in a design?",
      "Pick a calm, professional colour palette for a technology company website and explain why.",
      "Website ku dark mode colours epdi choose pannanum?",
    ],
  },
  {
    unit: "Image creation",
    questions: [
      "How do you write a good prompt for an image-generation model? Show the parts: subject, style, lighting, composition.",
      "Write an image prompt for a poster announcing a tech workshop in Coimbatore.",
      "What is the difference between a photo, an illustration and a 3D render, and how do you ask for each in a prompt?",
      "What aspect ratios suit an Instagram post, a story and a YouTube thumbnail?",
      "When a user asks Logic to draw an image, what should it say and offer if it can only write the prompt?",
      "How do you describe an image clearly for someone who cannot see it?",
      "Instagram post ku oru image prompt eluthi kudunga, topic: AI for small business.",
    ],
  },
  {
    unit: "Reading documents and PDFs",
    questions: [
      "Summarise this text in three bullet points: 'The council approved a new bus route connecting Gandhipuram and Saravanampatti. Buses will run every 15 minutes from 6 am to 10 pm. Fares stay the same. The route starts on 1 March.'",
      "From this invoice text, list the line items and the total: 'Website design ₹12,000; Hosting (1 year) ₹3,000; Domain ₹800. Total ₹15,800.'",
      "How should an assistant answer when a question asks about something the uploaded document does not contain?",
      "How do you summarise a long PDF: what to keep, what to drop, and how to cite page numbers?",
      "What should an assistant do when a PDF is a scanned image with no selectable text?",
      "Turn these notes into a short email: 'meeting moved to Friday 4 pm, bring the signed agreement, venue same as before'.",
    ],
  },
  {
    unit: "Web search answers",
    questions: [
      "Here are three search results with different dates for the same news. How should an answer pick and cite the most recent one?",
      "How do you answer a 'latest news' question when the search results are older than a week?",
      "What makes a source trustworthy, and how should an assistant show where an answer came from?",
      "Two search results disagree on a price. How should the answer handle that?",
      "When is a question better answered from knowledge, and when does it need a live web search?",
      "How should an assistant answer 'what is the time and date now' for a user in India?",
    ],
  },
  {
    unit: "Coding",
    questions: [
      "Write a Python function that checks if a string is a palindrome, with tests.",
      "Explain the difference between let, const and var in JavaScript with examples.",
      "Write a SQL query that returns the top 5 customers by total order value.",
      "What is a REST API? Show a simple fetch call in TypeScript with error handling.",
      "How do you find and fix a bug when a function returns undefined?",
      "Python la list comprehension na enna? Example kudunga.",
    ],
  },
  {
    unit: "Maths and reasoning",
    questions: [
      "A shop gives 20% off and then 10% off the new price. What is the total discount?",
      "Explain percentages, ratios and proportions with one Indian rupee example each.",
      "What is the probability of getting at least one six in two dice rolls? Show the working.",
      "How do you calculate simple and compound interest on ₹10,000 at 8% for 2 years?",
      "Solve 3x + 7 = 22 and explain each step.",
    ],
  },
];

/** Questions the teacher model answers to create LIT-focused practice data. */
export const TEACHER_TOPICS: ReadonlyArray<string> = [
  ...SERVICE_STARTER_PLANS.flatMap((p) => [
    `What does Logic Intelligence Technologies' ${p.name} service include, and what does it cost to start?`,
    `Who should choose LIT's ${p.name} service, and how does the project run from enquiry to delivery?`,
  ]),
  "What are Logic Intelligence Technologies' products?",
  "How do I book a consultation with Logic Intelligence Technologies?",
  "What can Logic Super Intelligence do?",
  ...CONCEPTS,
  // Tamil and Tanglish, the way many LIT users write.
  "லாஜிக் இன்டெலிஜென்ஸ் டெக்னாலஜிஸ் என்ன சேவைகளை வழங்குகிறது?",
  "ஒரு பிசினஸ் வெப்சைட் செய்ய LIT-இல் எவ்வளவு செலவாகும்?",
  "LIT-இல் ஒரு கன்சல்டேஷன் எப்படி புக் செய்வது?",
  "Logic Super Intelligence-ஆல் என்ன செய்ய முடியும்?",
  "செயற்கை நியூரான் என்றால் என்ன? எளிமையாக விளக்கவும்.",
  "LIT la business website panna evlo aagum?",
  "LIT oda products enna enna?",
  "Mobile app develop panna LIT la evlo days aagum, evlo cost?",
  "AI agent na enna? Simple ah sollunga.",
  "LIT la job ku eppadi apply panradhu?",
  // Then the skill curriculum, unit by unit.
  ...SKILL_CURRICULUM.flatMap((u) => u.questions),
];

const TAMIL = /[\u0B80-\u0BFF]/;
/** Tamil written with English letters, the way many people type on a phone. */
const TANGLISH = /\b(?:enna|epdi|eppadi|evlo|ku|oda|panna|pannanum|pannunga|kudunga|sollunga|konjam|irukku|aagum|aagudhu|panradhu|illa|venum)\b/i;
/** Letters of languages that no lesson is written in. They appear when the teacher model slips. */
const OTHER_SCRIPT = /[\u0400-\u04FF\u0600-\u06FF\u0900-\u0B7F\u0C00-\u0DFF\u0E00-\u0E7F\u1100-\u11FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;
const REFUSAL = /\b(?:do not|don['’]t|does not|doesn['’]t) (?:have|contain|include|provide)\b[^.]{0,60}\b(?:information|guidance|details|data)\b|^\s*(?:i['’]m |i am )?sorry\b|^\s*மன்னிக்கவும்/i;

type LessonLanguage = "Tamil" | "Tanglish" | "English";
export function lessonLanguage(question: string): LessonLanguage {
  return TAMIL.test(question) ? "Tamil" : TANGLISH.test(question) ? "Tanglish" : "English";
}

const LANGUAGE_RULE: Record<LessonLanguage, string> = {
  English: "Write in clear, professional English.",
  Tamil: "Write in simple, correct Tamil script. Technical words may stay in English.",
  Tanglish: "Write in Tanglish: Tamil sentences written only with English letters, the way friends chat, for example \"Idha ippadi pannunga\". Never use Tamil script.",
};

const SKILL_QUESTIONS: ReadonlySet<string> = new Set(SKILL_CURRICULUM.flatMap((u) => u.questions));

/**
 * What the teacher model is told before it writes a lesson. The skill curriculum is general knowledge: with the company
 * facts in front of it, the teacher refused to answer or turned a food question into an advertisement.
 */
export function teacherInstruction(question: string, companyFacts: () => string): string {
  const general = SKILL_QUESTIONS.has(question);
  return [
    "You are writing a model answer that will teach Logic Intelligence Technologies' own language model.",
    general
      ? "Answer from general knowledge: accurate, clear, complete and concise. Name only things you are certain of; a short correct list is better than a long one. Do not mention Logic Intelligence Technologies, its services or its prices. Never answer that information is missing."
      : "Answer accurately, clearly and concisely, using only the facts below for anything about LIT. Use exact prices and page paths when they appear.",
    LANGUAGE_RULE[lessonLanguage(question)],
    "No greetings, no questions back.",
    general ? "" : companyFacts(),
  ].filter(Boolean).join("\n\n");
}

/** A lesson must answer the question, in the language of the question. Anything else would teach a mistake. */
export function isGoodLesson(question: string, answer: string): boolean {
  if (!isUsable(question, answer) || REFUSAL.test(answer) || OTHER_SCRIPT.test(answer)) return false;
  return lessonLanguage(question) === "Tamil" ? TAMIL.test(answer) : !TAMIL.test(answer);
}

/**
 * Teacher instruction for learning from a mistake: shows the reply a user rated
 * down so the teacher writes the answer that should have been given.
 */
export function correctionInstruction(badAnswer: string): string {
  const shown = badAnswer.trim().slice(0, 1500);
  return [
    "A user rated the earlier reply below as wrong or unhelpful.",
    "Write the answer that should have been given: correct, complete and clear. Do not repeat its mistakes, do not mention the earlier reply, and say plainly when something is not known.",
    "Earlier reply:",
    `"""${shown}"""`,
  ].join("\n");
}

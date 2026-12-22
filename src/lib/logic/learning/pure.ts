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
}>;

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
];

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

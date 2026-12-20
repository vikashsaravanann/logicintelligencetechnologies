/**
 * Telegram bot profile (name, about, description, command menu) and the
 * mapping from menu commands to the question Logic Super Intelligence answers.
 * Pure data: applied with scripts/telegram-profile.mjs, read by parseTelegram.
 */

export const TELEGRAM_PROFILE = {
  name: "Logic Super Intelligence · LIT",
  /** "About" text on the profile (max 120 characters). */
  shortDescription: "Official AI assistant of Logic Intelligence Technologies, Coimbatore. Services, prices, bookings and support.",
  /** Shown in an empty chat before /start (max 512 characters). */
  description:
    "Hi! I'm Logic Super Intelligence, the official assistant of Logic Intelligence Technologies (LIT), Coimbatore.\n\n" +
    "Ask me about websites, mobile apps, AI and automation, our products (Logic Voice, Groundline, Campus Drivers, Health Care), prices, booking a ₹49 consultation, or support.\n\n" +
    "I reply in English, Tamil or Tanglish. A team member can take over any chat.\n\n" +
    "Tap Start or pick a command from the menu.",
} as const;

export const TELEGRAM_COMMANDS: ReadonlyArray<{ command: string; description: string; prompt: string }> = [
  { command: "start", description: "Welcome and what I can help with", prompt: "Greet me briefly as Logic Super Intelligence and list in short bullets what you can help me with at Logic Intelligence Technologies." },
  { command: "services", description: "All services with starting prices", prompt: "List the services Logic Intelligence Technologies offers with their starting prices in INR, grouped by category." },
  { command: "packages", description: "Website and business packages", prompt: "Explain the Logic Intelligence Technologies packages, their prices and what each includes." },
  { command: "products", description: "Logic Voice, Groundline, Campus Drivers, Health Care", prompt: "Briefly explain the four Logic Intelligence Technologies products: Logic Voice, Groundline, Campus Drivers and Health Care." },
  { command: "ai", description: "Logic Super Intelligence plans and API", prompt: "Explain Logic Super Intelligence: the models, the plans, and how developers can use the API." },
  { command: "book", description: "Book a ₹49 consultation", prompt: "How do I book the ₹49 consultation with Logic Intelligence Technologies? Give the steps and the booking link." },
  { command: "quote", description: "Get a project quotation", prompt: "I want a quotation for a project. Ask me the few details you need, one question at a time." },
  { command: "support", description: "Raise a support request", prompt: "I need support. Tell me how to raise a support ticket with Logic Intelligence Technologies and what details to include." },
  { command: "contact", description: "Phone, email and office", prompt: "Give the official contact details of Logic Intelligence Technologies: email, phone, WhatsApp and office location." },
  { command: "careers", description: "Open roles and internships", prompt: "What careers and internships are open at Logic Intelligence Technologies, and how do I apply?" },
  { command: "help", description: "How to use this bot", prompt: "Explain briefly how to use this Telegram bot, including the menu commands and that a human can take over." },
];

/** "/services" or "/services@SomeBot extra" → the question to answer; other text unchanged. */
export function telegramCommandToPrompt(text: string): string {
  const m = /^\/([a-z_]+)(?:@\w+)?(?:\s+([\s\S]*))?$/i.exec(text.trim());
  if (!m) return text;
  const cmd = TELEGRAM_COMMANDS.find((c) => c.command === m[1].toLowerCase());
  if (!cmd) return text;
  const extra = (m[2] ?? "").trim();
  return extra ? `${cmd.prompt}\n\nDetails from me: ${extra}` : cmd.prompt;
}

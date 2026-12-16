/** Logic Super Intelligence limits and provider catalogue. Shared by server and client code (no secrets here). */

export const LOGIC_AI = {
  /** Daily messages included with a signed-in LIT account (LIT-hosted model). */
  dailyLimit: 30,
  /** Daily messages for accounts with a paid order or an active engagement. */
  clientDailyLimit: 150,
  /** Requests per minute per user, on any model. */
  perMinute: 12,
  maxMessageChars: 8000,
  historyTurns: 20,
  customInstructionsMax: 1500,
} as const;

export type ProviderId = "lit" | "openai" | "anthropic" | "gemini" | "nvidia" | "groq";
export type ByokProviderId = Exclude<ProviderId, "lit">;

export const BYOK_PROVIDERS: {
  id: ByokProviderId;
  label: string;
  keyHint: string;
  keyPattern: RegExp;
  consoleUrl: string;
  suggested: string[];
}[] = [
  { id: "openai", label: "OpenAI", keyHint: "sk-…", keyPattern: /^sk-[A-Za-z0-9_\-]{20,}$/, consoleUrl: "https://platform.openai.com/api-keys", suggested: [] },
  {
    id: "anthropic",
    label: "Anthropic (Claude)",
    keyHint: "sk-ant-…",
    keyPattern: /^sk-ant-[A-Za-z0-9_\-]{20,}$/,
    consoleUrl: "https://platform.claude.com/settings/keys",
    suggested: ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"],
  },
  { id: "gemini", label: "Google Gemini", keyHint: "AIza…", keyPattern: /^[A-Za-z0-9_\-]{30,}$/, consoleUrl: "https://aistudio.google.com/apikey", suggested: [] },
  { id: "nvidia", label: "NVIDIA NIM", keyHint: "nvapi-…", keyPattern: /^nvapi-[A-Za-z0-9_\-]{20,}$/, consoleUrl: "https://build.nvidia.com/", suggested: [] },
  { id: "groq", label: "Groq", keyHint: "gsk_…", keyPattern: /^gsk_[A-Za-z0-9]{20,}$/, consoleUrl: "https://console.groq.com/keys", suggested: [] },
];

export const LANGUAGES = [
  { id: "en", label: "English", native: "English" },
  { id: "ta", label: "Tamil", native: "தமிழ்" },
  { id: "hi", label: "Hindi", native: "हिन्दी" },
] as const;
export type LanguageId = (typeof LANGUAGES)[number]["id"];

/** Shapes of the jsonb settings columns, with defaults. */
export type UserSettings = {
  language: LanguageId;
  save_history: boolean;
  appearance: { textSize: "sm" | "md" | "lg"; density: "comfortable" | "compact"; reduceMotion: boolean };
  ai_profile: { callMe: string; role: string; instructions: string };
  capabilities: {
    companyKnowledge: boolean;
    morningBrief: boolean;
    tables: boolean;
    codeBlocks: boolean;
    deepResearch: boolean;
    canvas: boolean;
    guidedLearning: boolean;
    documentExport: boolean;
    visionAnalysis: boolean;
  };
  notifications: { productUpdates: boolean; supportUpdates: boolean; weeklySummary: boolean };
  wellbeing: {
    dailyLimit: number | null;
    breakReminderMinutes: number | null;
    windDownEnabled: boolean;
    windDownHour: number;
  };
  code_prefs: {
    languages: string;
    depth: "brief" | "standard" | "detailed";
    comments: boolean;
    wordWrap: boolean;
    lineNumbers: boolean;
    autoReviewChecks: boolean;
  };
};

export const DEFAULT_SETTINGS: UserSettings = {
  language: "en",
  save_history: true,
  appearance: { textSize: "md", density: "comfortable", reduceMotion: false },
  ai_profile: { callMe: "", role: "", instructions: "" },
  capabilities: {
    companyKnowledge: true,
    morningBrief: true,
    tables: true,
    codeBlocks: true,
    deepResearch: true,
    canvas: true,
    guidedLearning: true,
    documentExport: true,
    visionAnalysis: true,
  },
  notifications: { productUpdates: false, supportUpdates: true, weeklySummary: false },
  wellbeing: {
    dailyLimit: null,
    breakReminderMinutes: null,
    windDownEnabled: false,
    windDownHour: 22,
  },
  code_prefs: {
    languages: "",
    depth: "standard",
    comments: true,
    wordWrap: true,
    lineNumbers: true,
    autoReviewChecks: false,
  },
};

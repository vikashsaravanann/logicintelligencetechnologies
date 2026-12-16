import {
  Activity,
  Bell,
  Bot,
  Code2,
  CreditCard,
  Globe,
  HeartPulse,
  HelpCircle,
  History,
  Info,
  KeyRound,
  LifeBuoy,
  Link2,
  MessageSquareWarning,
  Palette,
  Plug,
  ReceiptText,
  Rocket,
  ShieldCheck,
  Smile,
  ToggleRight,
  Upload,
  User,
  UserRoundCog,
  AudioLines,
  type LucideIcon,
} from "lucide-react";

export type SettingsTab = { id: string; label: string; icon: LucideIcon; locked?: boolean };
export type SettingsSection = { title: string; tabs: SettingsTab[] };

/** Settings, grouped like the Gemini / Claude apps: Account · Preferences · Data and privacy · Get support. */
export const SETTINGS_SECTIONS: SettingsSection[] = [
  {
    title: "Account",
    tabs: [
      { id: "account", label: "Manage account", icon: User },
      { id: "billing", label: "Billing", icon: CreditCard },
      { id: "usage", label: "Usage limits", icon: Activity },
    ],
  },
  {
    title: "Preferences",
    tabs: [
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "personal-intelligence", label: "Personal Intelligence", icon: UserRoundCog, locked: true },
      { id: "avatar", label: "Avatar", icon: Smile },
      { id: "task", label: "Task", icon: Rocket, locked: true },
      { id: "assistants", label: "Custom Assistants", icon: Bot },
      { id: "appearance", label: "Theme", icon: Palette },
      { id: "voice", label: "Voice", icon: AudioLines, locked: true },
      { id: "browser", label: "Browser", icon: Globe, locked: true },
      { id: "capabilities", label: "Capabilities", icon: ToggleRight },
      { id: "wellbeing", label: "Well-being", icon: HeartPulse },
      { id: "connectors", label: "Connectors & Plugins", icon: Plug },
      { id: "code", label: "Code", icon: Code2 },
      { id: "api-keys", label: "API keys", icon: KeyRound },
    ],
  },
  {
    title: "Data and privacy",
    tabs: [
      { id: "privacy", label: "Logic history", icon: History },
      { id: "login-history", label: "Login history", icon: ShieldCheck },
      { id: "import-memory", label: "Import memory", icon: Upload },
      { id: "public-links", label: "Public links & keys", icon: Link2 },
      { id: "privacy-hub", label: "Privacy Help Hub", icon: ShieldCheck },
      { id: "usage-id", label: "User ID & Usage ID", icon: ReceiptText },
    ],
  },
  {
    title: "Get support",
    tabs: [
      { id: "support", label: "Support ticket", icon: LifeBuoy },
      { id: "report", label: "Report a problem", icon: MessageSquareWarning },
      { id: "help-hub", label: "Help Hub", icon: HelpCircle },
      { id: "help", label: "Help Centre", icon: HelpCircle },
      { id: "about", label: "About", icon: Info },
    ],
  },
];

/** Older links keep working (for example /settings/your-logic-ai in sent emails). */
export const TAB_ALIASES: Record<string, string> = {
  "your-logic-ai": "personal-intelligence",
  plugins: "connectors",
  "public-keys": "public-links",
  "user-id": "usage-id",
  login: "login-history",
};

export const SETTINGS_TABS: SettingsTab[] = SETTINGS_SECTIONS.flatMap((s) => s.tabs);

/** Kept for code that still imports the old names. */
export const SETTINGS_GROUPS: SettingsTab[][] = SETTINGS_SECTIONS.map((s) => s.tabs);
export const API_KEYS_TAB: SettingsTab = SETTINGS_TABS.find((t) => t.id === "api-keys")!;

export function resolveTab(id: string): string {
  return TAB_ALIASES[id] ?? id;
}

export function isSettingsTab(id: string): boolean {
  return SETTINGS_TABS.some((t) => t.id === resolveTab(id));
}

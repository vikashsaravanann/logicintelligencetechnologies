import {
  Activity,
  Bell,
  Code2,
  CreditCard,
  HeartPulse,
  KeyRound,
  LifeBuoy,
  Palette,
  Plug,
  Shield,
  Sparkles,
  ToggleRight,
  User,
  type LucideIcon,
} from "lucide-react";

export type SettingsTab = { id: string; label: string; icon: LucideIcon };

/** Settings sections, grouped like claude.ai (dividers between groups, no headings). */
export const SETTINGS_GROUPS: SettingsTab[][] = [
  [
    { id: "account", label: "Account", icon: User },
    { id: "billing", label: "Billing", icon: CreditCard },
    { id: "usage", label: "Usage", icon: Activity },
  ],
  [
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "your-logic-ai", label: "Your Logic Super Intelligence", icon: Sparkles },
    { id: "capabilities", label: "Capabilities", icon: ToggleRight },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "privacy", label: "Privacy", icon: Shield },
    { id: "wellbeing", label: "Well-being", icon: HeartPulse },
  ],
  [
    { id: "plugins", label: "Plugins", icon: Plug },
    { id: "code", label: "Code", icon: Code2 },
    { id: "support", label: "Support", icon: LifeBuoy },
  ],
];

/** Shown at the bottom of the nav, like "API keys ↗" on claude.ai. */
export const API_KEYS_TAB: SettingsTab = { id: "api-keys", label: "API keys", icon: KeyRound };

export const SETTINGS_TABS: SettingsTab[] = [...SETTINGS_GROUPS.flat(), API_KEYS_TAB];

export function isSettingsTab(id: string): boolean {
  return SETTINGS_TABS.some((t) => t.id === id);
}

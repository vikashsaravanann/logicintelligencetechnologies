/** Connectors and plugins planned for Logic Super Intelligence. Shown as "Coming soon" until switched on. */
export const PLUGINS = [
  {
    id: "whatsapp",
    name: "WhatsApp Business",
    category: "Messaging Connector",
    iconSrc: "/images/social/whatsapp-circle.png",
    description: "Answer customer messages on WhatsApp with an AI assistant trained on your business.",
  },
  {
    id: "instagram",
    name: "Instagram DMs",
    category: "Messaging Connector",
    iconSrc: "/images/social/instagram-circle.png",
    description: "Reply to Instagram direct messages and story replies automatically.",
  },
  {
    id: "telegram",
    name: "Telegram",
    category: "Messaging Connector",
    iconSrc: "/images/connectors/telegram.svg",
    description: "A Telegram bot for support, bookings or internal team questions.",
  },
  {
    id: "discord",
    name: "Discord",
    category: "Community Plugin",
    iconSrc: "/images/connectors/discord-glyph.svg",
    description: "A community or support bot for your Discord server.",
  },
  {
    id: "website-chat",
    name: "Website chat",
    category: "Web Plugin",
    iconSrc: "/images/logos/circular/lit-company-256.png",
    description: "An AI chat widget for your own website, like the one on this site.",
  },
  {
    id: "google-calendar",
    name: "Google Calendar",
    category: "Productivity Connector",
    iconSrc: "/images/connectors/google-calendar.svg",
    description: "Let your assistant check availability and book appointments.",
  },
  {
    id: "google-sheets",
    name: "Google Sheets",
    category: "Data Connector",
    iconSrc: "/images/connectors/google-sheets.svg",
    description: "Save leads, orders or form answers straight into a sheet.",
  },
  {
    id: "cashfree",
    name: "Cashfree payments",
    category: "Payments Plugin",
    iconSrc: "/images/connectors/cashfree.png",
    description: "Take payments from chat or your website with Cashfree.",
  },
] as const;

export const CONNECTORS = PLUGINS;

/**
 * Connectors and plugins for Logic Super Intelligence.
 * "beta": request access now. "coming-soon": planned, request early access.
 * Logos are each platform's own mark (Simple Icons / Wikimedia Commons originals).
 */
export type PluginStatus = "beta" | "coming-soon";

export const PLUGINS = [
  { id: "whatsapp", name: "WhatsApp Business", category: "Messaging", iconSrc: "/images/social/whatsapp-circle.png", status: "beta" as PluginStatus, description: "Answer customer messages on WhatsApp with an AI assistant trained on your business." },
  { id: "telegram", name: "Telegram", category: "Messaging", iconSrc: "/images/connectors/telegram.svg", status: "beta" as PluginStatus, description: "A Telegram bot for support, bookings or internal team questions." },
  { id: "website-chat", name: "Website chat", category: "Web", iconSrc: "/images/logos/circular/lit-company-256.png", status: "beta" as PluginStatus, description: "An AI chat widget for your own website, like the one on this site." },
  { id: "google-calendar", name: "Google Calendar", category: "Productivity", iconSrc: "/images/connectors/google-calendar.svg", status: "beta" as PluginStatus, description: "Let your assistant check availability and book appointments." },
  { id: "google-sheets", name: "Google Sheets", category: "Data", iconSrc: "/images/connectors/google-sheets.svg", status: "beta" as PluginStatus, description: "Save leads, orders or form answers straight into a sheet." },
  { id: "cashfree", name: "Cashfree Payments", category: "Payments", iconSrc: "/images/connectors/cashfree.png", status: "beta" as PluginStatus, description: "Take payments from chat or your website with Cashfree." },
  { id: "discord", name: "Discord", category: "Community", iconSrc: "/images/connectors/discord-glyph.svg", status: "coming-soon" as PluginStatus, description: "A community or support bot for your Discord server." },
  { id: "gmail", name: "Gmail", category: "Email", iconSrc: "/images/connectors/gmail.svg", status: "coming-soon" as PluginStatus, description: "Search, summarise and draft replies to your email." },
  { id: "google-drive", name: "Google Drive", category: "Files", iconSrc: "/images/connectors/googledrive.svg", status: "coming-soon" as PluginStatus, description: "Find and read documents, sheets and PDFs in your Drive." },
  { id: "google-docs", name: "Google Docs", category: "Documents", iconSrc: "/images/connectors/googledocs.svg", status: "coming-soon" as PluginStatus, description: "Read and draft documents in Google Docs." },
  { id: "outlook", name: "Microsoft Outlook", category: "Email", iconSrc: "/images/connectors/outlook.svg", status: "coming-soon" as PluginStatus, description: "Read, search and draft emails and calendar events in Outlook." },
  { id: "microsoft-365", name: "Microsoft 365", category: "Productivity", iconSrc: "/images/connectors/microsoft365.svg", status: "coming-soon" as PluginStatus, description: "Word, Excel and PowerPoint files from your Microsoft 365 account." },
  { id: "teams", name: "Microsoft Teams", category: "Messaging", iconSrc: "/images/connectors/teams.svg", status: "coming-soon" as PluginStatus, description: "Summarise channels and draft messages in Teams." },
  { id: "onedrive", name: "OneDrive", category: "Files", iconSrc: "/images/connectors/onedrive.svg", status: "coming-soon" as PluginStatus, description: "Find and read files stored in OneDrive and SharePoint." },
  { id: "slack", name: "Slack", category: "Messaging", iconSrc: "/images/connectors/slack.svg", status: "coming-soon" as PluginStatus, description: "Search conversations and post updates in Slack." },
  { id: "notion", name: "Notion", category: "Knowledge", iconSrc: "/images/connectors/notion.svg", status: "coming-soon" as PluginStatus, description: "Search and update pages and databases in Notion." },
  { id: "github", name: "GitHub", category: "Developer", iconSrc: "/images/connectors/github.svg", status: "coming-soon" as PluginStatus, description: "Read repositories, issues and pull requests." },
  { id: "vercel", name: "Vercel", category: "Developer", iconSrc: "/images/connectors/vercel.svg", status: "coming-soon" as PluginStatus, description: "Check deployments, logs and project settings." },
  { id: "supabase", name: "Supabase", category: "Developer", iconSrc: "/images/connectors/supabase.svg", status: "coming-soon" as PluginStatus, description: "Inspect tables, run read-only queries and check logs." },
  { id: "hugging-face", name: "Hugging Face", category: "AI", iconSrc: "/images/connectors/huggingface.svg", status: "coming-soon" as PluginStatus, description: "Search models, datasets and Spaces on the Hugging Face Hub." },
  { id: "figma", name: "Figma", category: "Design", iconSrc: "/images/connectors/figma.svg", status: "coming-soon" as PluginStatus, description: "Read frames and design details from Figma files." },
  { id: "linear", name: "Linear", category: "Project management", iconSrc: "/images/connectors/linear.svg", status: "coming-soon" as PluginStatus, description: "Create and track issues in Linear." },
  { id: "jira", name: "Jira", category: "Project management", iconSrc: "/images/connectors/jira.svg", status: "coming-soon" as PluginStatus, description: "Search and update Jira issues." },
  { id: "confluence", name: "Confluence", category: "Knowledge", iconSrc: "/images/connectors/confluence.svg", status: "coming-soon" as PluginStatus, description: "Search and read Confluence spaces and pages." },
  { id: "asana", name: "Asana", category: "Project management", iconSrc: "/images/connectors/asana.svg", status: "coming-soon" as PluginStatus, description: "See and update tasks and projects in Asana." },
  { id: "hubspot", name: "HubSpot", category: "CRM", iconSrc: "/images/connectors/hubspot.svg", status: "coming-soon" as PluginStatus, description: "Look up contacts, companies and deals in HubSpot." },
  { id: "airtable", name: "Airtable", category: "Data", iconSrc: "/images/connectors/airtable.svg", status: "coming-soon" as PluginStatus, description: "Read and update records in Airtable bases." },
  { id: "dropbox", name: "Dropbox", category: "Files", iconSrc: "/images/connectors/dropbox.svg", status: "coming-soon" as PluginStatus, description: "Find and read files stored in Dropbox." },
  { id: "stripe", name: "Stripe", category: "Payments", iconSrc: "/images/connectors/stripe.svg", status: "coming-soon" as PluginStatus, description: "Look up customers, payments and invoices in Stripe." },
  { id: "canva", name: "Canva", category: "Design", iconSrc: "/images/connectors/canva.png", status: "coming-soon" as PluginStatus, description: "Create and edit designs, then export them from your Canva account." },
  { id: "zapier", name: "Zapier", category: "Automation", iconSrc: "/images/connectors/zapier.svg", status: "coming-soon" as PluginStatus, description: "Trigger thousands of app actions through Zapier." },
] as const;

export const CONNECTORS = PLUGINS;

export const PLUGIN_STATUS_LABEL: Record<PluginStatus, string> = { beta: "Beta", "coming-soon": "Coming soon" };

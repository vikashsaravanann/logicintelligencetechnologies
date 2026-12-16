import { Plug, Sparkles } from "lucide-react";
import { PluginLogo } from "./plugin-logo";
import { CONNECTORS } from "@/config/plugins";

/**
 * Connectors & Plugins (both unified): plasmatic glassmorphic design featuring
 * authentic circular app brand icons and clear "Coming soon" badges on each.
 */
export function PluginsTab() {
  return (
    <div className="space-y-5">
      <div className="lit-plasma-banner relative overflow-hidden rounded-[26px] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-100/90 px-3 py-1 text-[11.5px] font-semibold text-sky-900 ring-1 ring-sky-300/60">
              <Sparkles className="h-3.5 w-3.5 text-sky-600" />
              Connectors &amp; Plugins · Coming soon
            </div>
            <h2 className="mt-2.5 text-[20px] sm:text-[22px] font-semibold tracking-tight text-[var(--lit-navy,#0B2545)]">
              Connect Logic Super Intelligence to your tools
            </h2>
            <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">
              Connectors and plugins bring WhatsApp Business, Instagram, Telegram, Discord, Website Chat, Google Workspace, and Logic Intelligence Technologies billing directly into your workflow. Both Connectors and Plugins are coming soon.
            </p>
          </div>
          <span className="hidden sm:grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70">
            <Plug className="h-5 w-5" />
          </span>
        </div>
      </div>

      <ul className="grid gap-3.5 sm:grid-cols-2">
        {CONNECTORS.map((c) => (
          <li
            key={c.id}
            className="lit-plasma-card group flex items-start gap-4 rounded-[22px] p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
          >
            <PluginLogo id={c.id} name={c.name} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[15px] font-semibold text-[var(--lit-navy,#0B2545)]">{c.name}</p>
                <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-300/60">
                  Coming soon
                </span>
              </div>
              <p className="mt-0.5 text-[11.5px] font-medium uppercase tracking-wider text-sky-700/80">{c.category}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--lit-text-muted,#52677C)]">{c.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

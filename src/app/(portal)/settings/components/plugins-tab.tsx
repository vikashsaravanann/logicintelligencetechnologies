import { PluginLogo } from "./plugin-logo";
import { PLUGINS } from "@/config/plugins";
import { Panel } from "./settings-ui";

/** Plugins are on the way: each one is listed with a "Coming soon" label until it is switched on. */
export function PluginsTab() {
  return (
    <Panel title="Plugins" description="Connect Logic Super Intelligence to the apps your business already uses. Plugins are coming soon; we'll announce each one as it goes live.">
      <ul className="grid gap-px bg-[var(--lit-border-light,#DFE7EF)] sm:grid-cols-2">
        {PLUGINS.map((p) => (
          <li key={p.id} className="flex items-start gap-3.5 bg-white px-5 py-4 sm:px-6">
            <PluginLogo id={p.id} name={p.name} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[14px] font-semibold text-[var(--lit-navy)]">{p.name}</p>
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">Coming soon</span>
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--lit-text-muted)]">{p.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

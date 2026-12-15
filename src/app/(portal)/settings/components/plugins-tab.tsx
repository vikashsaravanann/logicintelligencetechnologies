"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { PluginLogo } from "./plugin-logo";
import { PLUGINS } from "@/config/plugins";
import { Panel, ghostButtonClass } from "./settings-ui";

export function PluginsTab({ requested }: { requested: string[] }) {
  const [done, setDone] = useState<Record<string, string>>(() => Object.fromEntries(requested.map((r) => [r, "Requested"])));
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const request = async (id: string) => {
    setBusy(id);
    setError(null);
    const res = await fetch("/api/settings/plugins", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plugin: id }) });
    const json = (await res.json().catch(() => ({}))) as { ticketRef?: string; error?: string };
    setBusy(null);
    if (!res.ok) return setError(json.error ?? "Could not send the request.");
    setDone((d) => ({ ...d, [id]: json.ticketRef ? `Requested · ${json.ticketRef}` : "Requested" }));
  };

  return (
    <Panel title="Plugins" description="Integrations our team can set up for your business. Ask for one and we'll open a support ticket and get back to you with the steps and price.">
      {error ? <p role="alert" className="px-5 py-3 text-[13px] text-red-600 sm:px-6">{error}</p> : null}
      <ul className="grid gap-px bg-[var(--lit-border-light,#DFE7EF)] sm:grid-cols-2">
        {PLUGINS.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 bg-white px-5 py-4 sm:px-6">
            <div className="flex min-w-0 flex-1 items-start gap-3.5">
              <PluginLogo id={p.id} name={p.name} />
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-[var(--lit-navy)]">{p.name}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--lit-text-muted)]">{p.description}</p>
              </div>
            </div>
            {done[p.id] ? (
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700"><Check className="h-4 w-4" /> {done[p.id]}</span>
            ) : (
              <button type="button" onClick={() => void request(p.id)} disabled={busy === p.id} className={`${ghostButtonClass} self-start !py-2 sm:ml-[58px]`}>
                {busy === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Request setup
              </button>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

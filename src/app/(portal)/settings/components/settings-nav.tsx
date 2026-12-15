"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { API_KEYS_TAB, SETTINGS_GROUPS, SETTINGS_TABS } from "../settings-tabs";

const item = (active: boolean) =>
  `flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[13.5px] transition-colors ${
    active ? "bg-[var(--lit-cloud,#EEF3F8)] font-semibold text-[var(--lit-navy,#0B2545)]" : "text-[var(--lit-ink,#121826)] hover:bg-[var(--lit-cloud,#F4F7FB)]"
  }`;

/** Left navigation of the Settings window: search, three groups and API keys at the bottom. */
export function SettingsNav({ active }: { active: string }) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const matches = query ? SETTINGS_TABS.filter((t) => t.label.toLowerCase().includes(query)) : null;

  return (
    <nav aria-label="Settings sections" className="flex h-full min-h-0 flex-col">
      <label className="mb-2 flex items-center gap-2 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] px-2.5 py-1.5 focus-within:border-[var(--lit-blue,#1565C0)]">
        <Search className="h-4 w-4 shrink-0 text-[var(--lit-text-muted,#52677C)]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search settings" className="w-full min-w-0 bg-transparent text-[13px] outline-none placeholder:text-[var(--lit-text-muted)]" />
      </label>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {matches ? (
          matches.length ? (
            <ul className="space-y-0.5">
              {matches.map((t) => (
                <li key={t.id}>
                  <Link href={`/settings/${t.id}`} replace scroll={false} aria-current={t.id === active ? "page" : undefined} className={item(t.id === active)}>
                    <t.icon className="h-4 w-4 shrink-0 opacity-80" /> {t.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2.5 py-2 text-[12.5px] text-[var(--lit-text-muted)]">No settings match.</p>
          )
        ) : (
          SETTINGS_GROUPS.map((group, i) => (
            <ul key={i} className={`space-y-0.5 ${i ? "mt-2 border-t border-[var(--lit-border-light,#DFE7EF)] pt-2" : ""}`}>
              {group.map((t) => (
                <li key={t.id}>
                  <Link href={`/settings/${t.id}`} replace scroll={false} aria-current={t.id === active ? "page" : undefined} className={item(t.id === active)}>
                    <t.icon className="h-4 w-4 shrink-0 opacity-80" /> {t.label}
                  </Link>
                </li>
              ))}
            </ul>
          ))
        )}
      </div>
      {!matches ? (
        <Link href={`/settings/${API_KEYS_TAB.id}`} replace scroll={false} aria-current={active === API_KEYS_TAB.id ? "page" : undefined} className={`mt-2 ${item(active === API_KEYS_TAB.id)}`}>
          {API_KEYS_TAB.label} <ArrowUpRight className="ml-auto h-3.5 w-3.5 opacity-70" />
        </Link>
      ) : null}
    </nav>
  );
}

/** Phones: one scrollable row of sections. */
export function SettingsPills({ active }: { active: string }) {
  return (
    <ul className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1">
      {SETTINGS_TABS.map((t) => (
        <li key={t.id} className="shrink-0">
          <Link
            href={`/settings/${t.id}`}
            replace
            scroll={false}
            aria-current={t.id === active ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-medium ${t.id === active ? "border-[var(--lit-navy)] bg-[var(--lit-navy,#0B2545)] text-white" : "border-[var(--lit-border-light)] bg-white text-[var(--lit-ink)]"}`}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

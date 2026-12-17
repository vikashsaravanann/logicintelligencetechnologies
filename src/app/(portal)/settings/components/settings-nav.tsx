"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Lock, Search } from "lucide-react";
import { SETTINGS_SECTIONS, SETTINGS_TABS } from "../settings-tabs";
import { triggerSensory } from "@/lib/sensory/useSensory";

const item = (active: boolean) =>
  `flex w-full items-center gap-2.5 rounded-xl px-2.5 py-[7px] text-left text-[13.5px] transition-all ${
    active ? "lit-liquid-inner font-semibold text-[var(--lit-navy,#0B2545)] shadow-2xs" : "text-[var(--lit-ink,#121826)] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
  }`;

/** Desktop: left navigation with search and labelled groups (0ms instant client switching). */
export function SettingsNav({
  active,
  pro,
  onSelect,
}: {
  active: string;
  pro: boolean;
  onSelect?: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const matches = query ? SETTINGS_TABS.filter((t) => t.label.toLowerCase().includes(query)) : null;

  const link = (t: (typeof SETTINGS_TABS)[number]) => {
    const content = (
      <>
        <t.icon className="h-4 w-4 shrink-0 opacity-80" />
        <span className="min-w-0 flex-1 truncate">{t.label}</span>
        {t.locked && !pro ? <Lock className="h-3.5 w-3.5 shrink-0 text-violet-500" aria-label="Pro and Max" /> : null}
      </>
    );

    return (
      <li key={t.id}>
        {onSelect ? (
          <button
            type="button"
            onClick={() => {
              triggerSensory("tab_switch");
              onSelect(t.id);
            }}
            aria-current={t.id === active ? "page" : undefined}
            className={item(t.id === active)}
          >
            {content}
          </button>
        ) : (
          <Link href={`/settings/${t.id}`} replace scroll={false} aria-current={t.id === active ? "page" : undefined} className={item(t.id === active)}>
            {content}
          </Link>
        )}
      </li>
    );
  };

  return (
    <nav aria-label="Settings sections" className="flex h-full min-h-0 flex-col">
      <label className="mb-2 flex items-center gap-2 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] px-2.5 py-1.5 focus-within:border-[var(--lit-blue,#1565C0)]">
        <Search className="h-4 w-4 shrink-0 text-[var(--lit-text-muted,#52677C)]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search settings" className="lit-search-bare w-full min-w-0 bg-transparent text-[13px] outline-none placeholder:text-[var(--lit-text-muted)]" />
      </label>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {matches ? (
          matches.length ? <ul className="space-y-0.5">{matches.map(link)}</ul> : <p className="px-2.5 py-2 text-[12.5px] text-[var(--lit-text-muted)]">No settings match.</p>
        ) : (
          SETTINGS_SECTIONS.map((s, i) => (
            <div key={s.title} className={i ? "mt-3" : ""}>
              <p className="px-2.5 pb-1 text-[11.5px] font-semibold text-[var(--lit-text-muted,#52677C)]">{s.title}</p>
              <ul className="space-y-0.5">{s.tabs.map(link)}</ul>
            </div>
          ))
        )}
      </div>
    </nav>
  );
}

/** Phones: the Gemini-style grouped list; each row opens its own screen cleanly in memory. */
export function SettingsList({
  pro,
  onSelect,
}: {
  pro: boolean;
  onSelect?: (id: string) => void;
}) {
  return (
    <div className="space-y-6 pb-6">
      {SETTINGS_SECTIONS.map((s) => (
        <section key={s.title}>
          <h2 className="px-4 pb-2 text-[13.5px] font-medium text-[var(--lit-text-muted,#52677C)]">{s.title}</h2>
          <ul className="lit-liquid-inner overflow-hidden rounded-[26px]">
            {s.tabs.map((t, i) => {
              const inner = (
                <>
                  <t.icon className="h-[22px] w-[22px] shrink-0 text-[var(--lit-ink,#121826)]" />
                  <span className="flex min-w-0 flex-1 items-center gap-2 text-[16px] text-[var(--lit-ink,#121826)]">
                    <span className="truncate">{t.label}</span>
                    {t.locked && !pro ? <Lock className="h-3.5 w-3.5 shrink-0 text-violet-500" aria-label="Pro and Max" /> : null}
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[var(--lit-text-muted,#52677C)]" />
                </>
              );

              return (
                <li key={t.id}>
                  {onSelect ? (
                    <button
                      type="button"
                      onClick={() => onSelect(t.id)}
                      className="flex w-full items-center gap-4 px-5 py-4 text-left active:bg-black/[0.03]"
                    >
                      {inner}
                    </button>
                  ) : (
                    <Link href={`/settings/${t.id}`} replace scroll={false} className="flex items-center gap-4 px-5 py-4 active:bg-black/[0.03]">
                      {inner}
                    </Link>
                  )}
                  {i < s.tabs.length - 1 ? <div className="ml-[60px] mr-5 h-px bg-[var(--lit-border-light,#E5EAF0)]" /> : null}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

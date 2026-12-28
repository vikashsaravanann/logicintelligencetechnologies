import React from "react";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { LEGAL_LAST_UPDATED } from "@/config/company";

/** The one frame of the legal pages: same width, margins, cards, headings and text sizes on all of them. */
export function LegalFrame({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <PageShell>
      <LegalPageHero eyebrow={eyebrow} title={title} description={description} />
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 text-[#334155] [overflow-wrap:anywhere] sm:px-6 lg:px-8">
          <p className="border-b border-[#DFE7EF] pb-4 text-sm font-medium text-[#52677C]">Last updated: {LEGAL_LAST_UPDATED}</p>
          {children}
          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}

/** One section: one card. */
export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-[#DFE7EF] bg-white p-5 sm:p-8">
      <h2 className="text-lg font-bold text-[#121826]">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

export function LegalList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** Equal boxes side by side. A single box in the last row takes the whole row, so that no hole is left. */
export function LegalBoxes({ items }: { items: { title: string; text: React.ReactNode }[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.title} className="rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-4 sm:last:odd:col-span-2 sm:p-5">
          <h3 className="mb-1.5 text-sm font-bold text-[#121826]">{item.title}</h3>
          <div className="text-sm leading-relaxed">{item.text}</div>
        </div>
      ))}
    </div>
  );
}

/** A table that becomes one box per row on a phone (class stack-table). The first column names the row. */
export function LegalTable({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto rounded-3xl border border-[#DFE7EF] bg-white">
      <table className="stack-table w-full text-left text-sm">
        <thead className="border-b border-[#DFE7EF] bg-[#F8FAFC] font-semibold text-[#121826]">
          <tr>
            {head.map((h) => (
              <th key={h} className="p-4">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#DFE7EF]">
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={head[j]} data-label={head[j]} className={`p-4 align-top ${j === 0 ? "font-semibold text-[#121826]" : ""}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function LegalLink({ href, children }: { href: string; children: React.ReactNode }) {
  const className = "font-semibold text-[#1565C0] underline";
  return href.startsWith("/") ? (
    <Link href={href} className={className}>{children}</Link>
  ) : (
    <a href={href} className={className}>{children}</a>
  );
}

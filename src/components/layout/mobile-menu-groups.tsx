"use client";

/**
 * The page groups of the phone and tablet menu: one row per group, closed at first, one open at a time.
 * A closed group keeps its links in the page and is "inert", so that Tab and screen readers skip them.
 */
import React from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { NavGroup, NavItem } from "@/config/navigation";

export function toReadableLabel(label: string): string {
  return label
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\b(Ai|Mcp|Cli|Api|Dpa|Dpdp|Sha-256|Saas|Lit)\b/g, (m) => m.toUpperCase())
    .replace("Csc Circle", "CSC Circle");
}

/** The group that holds the present page. A page below a menu page (/services/x) counts for the longest match. */
export function groupIdOfPath(groups: NavGroup[], pathname: string): string | null {
  let best: { id: string; length: number } | null = null;
  for (const group of groups) {
    for (const { href } of group.items) {
      if ((pathname === href || pathname.startsWith(`${href}/`)) && href.length > (best?.length ?? 0)) {
        best = { id: group.id, length: href.length };
      }
    }
  }
  return best?.id ?? null;
}

/** One page inside a group or inside the search hits. Every such row has the same height. */
export function MenuPageRow({ item, active, onNavigate }: { item: NavItem; active: boolean; onNavigate?: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex h-[56px] items-center justify-between gap-3 px-4 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1565C0] ${
        active ? "bg-[#EEF3F8] font-semibold text-[#0B2545]" : "text-[#121826] hover:bg-[#F7F9FC]"
      }`}
    >
      <span className="min-w-0">
        <span className="block truncate text-[14.5px] font-medium leading-snug">{toReadableLabel(item.label)}</span>
        {item.description && (
          <span className="mt-0.5 block truncate text-[11.5px] font-normal text-[#64748B]">{item.description.toLowerCase()}</span>
        )}
      </span>
      <ChevronRight className="h-[18px] w-[18px] shrink-0 text-[#64748B] opacity-70" aria-hidden />
    </Link>
  );
}

export function MobileMenuGroups({
  groups,
  openId,
  onToggle,
  pathname,
  onNavigate,
}: {
  groups: NavGroup[];
  openId: string | null;
  onToggle: (id: string) => void;
  pathname: string;
  onNavigate?: () => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="space-y-2.5">
      {groups.map((group) => {
        const open = group.id === openId;
        const buttonId = `mobile-menu-group-${group.id}`;
        const panelId = `${buttonId}-pages`;
        const name = toReadableLabel(group.label);
        return (
          <div key={group.id} className="overflow-hidden rounded-[26px] border border-[#DFE7EF] bg-white">
            <button
              type="button"
              id={buttonId}
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => onToggle(group.id)}
              className="flex h-[56px] w-full cursor-pointer items-center justify-between gap-3 px-4 text-left text-[#0B2545] transition hover:bg-[#F7F9FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1565C0]"
            >
              <span className="min-w-0 truncate text-[15px] font-semibold">{name}</span>
              <span className="flex shrink-0 items-center gap-2.5">
                <span className="min-w-6 rounded-full bg-[#EEF3F8] px-2 py-0.5 text-center text-[11.5px] font-semibold text-[#52677C]">
                  {group.items.length}
                </span>
                <ChevronDown
                  className={`h-[18px] w-[18px] text-[#64748B] transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </span>
            </button>
            <motion.div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              inert={!open}
              initial={false}
              animate={open ? "open" : "closed"}
              variants={{
                open: { height: "auto", opacity: 1, visibility: "visible" },
                closed: { height: 0, opacity: 0, transitionEnd: { visibility: "hidden" } },
              }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1], height: { duration: reduce ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] } }}
              className="overflow-hidden"
            >
              {group.items.map((item) => (
                <div key={item.href} className="border-t border-[#E6ECF2]">
                  <MenuPageRow item={item} active={pathname === item.href} onNavigate={onNavigate} />
                </div>
              ))}
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

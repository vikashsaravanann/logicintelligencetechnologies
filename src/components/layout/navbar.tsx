"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Menu, X, ChevronDown, ChevronRight, Search } from "lucide-react";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { COMPANY } from "@/config/company";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { PRIMARY_NAV, MORE_NAV_GROUPS, PRIMARY_CTA } from "@/config/navigation";
import AuthNavControl from "@/components/layout/auth-nav-control";

function toReadableLabel(label: string): string {
  return label
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\b(Ai|Mcp|Cli|Api|Dpa|Dpdp|Sha-256|Saas|Lit)\b/g, (m) => m.toUpperCase())
    .replace("Csc Circle", "CSC Circle");
}

const NavLink = ({
  href,
  children,
  onClick,
  highlight,
}: {
  href: string;
  children: React.ReactNode;
  onClick?: () => void;
  highlight?: boolean;
}) => {
  const pathname = usePathname();
  const isActive = pathname === href || (href !== "/" && pathname.startsWith(href));
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`relative inline-flex items-center h-9 px-3 text-[12px] font-bold tracking-[0.06em] whitespace-nowrap transition-colors rounded-lg ${
        highlight
          ? isActive
            ? 'text-[var(--lit-blue)] font-bold bg-[var(--lit-light-blue)]'
            : 'text-[var(--lit-teal)] hover:text-[var(--lit-blue)] hover:bg-[var(--lit-cloud)]'
          : isActive
            ? 'text-[var(--lit-blue)] font-bold'
            : 'text-[var(--lit-text-secondary)] hover:text-[var(--lit-navy)] hover:bg-[var(--lit-cloud)]'
      }`}
    >
      {highlight && (
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[var(--lit-blue)] mr-1 animate-pulse" />
      )}
      {children}
      {isActive && (
        <motion.span
          layoutId="activeNav"
          className="absolute left-2 right-2 bottom-0.5 h-[2px] rounded-full bg-[var(--lit-blue)]"
        />
      )}
    </Link>
  );
};

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [drawerQuery, setDrawerQuery] = useState("");
  const [moreQuery, setMoreQuery] = useState("");
  const moreRef = useRef<HTMLDivElement>(null);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);
  const mobileCloseBtnRef = useRef<HTMLButtonElement>(null);
  const openTriggerRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const { scrollYProgress } = useScroll();
  const scaleX = useTransform(scrollYProgress, [0, 1], [0, 1]);

  const filteredPrimary = useMemo(() => {
    const q = drawerQuery.trim().toLowerCase();
    if (!q) return PRIMARY_NAV;
    return PRIMARY_NAV.filter((i) => i.label.toLowerCase().includes(q));
  }, [drawerQuery]);

  const filteredDrawerGroups = useMemo(() => {
    const q = drawerQuery.trim().toLowerCase();
    if (!q) return MORE_NAV_GROUPS;
    return MORE_NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          (i.description ?? "").toLowerCase().includes(q) ||
          g.label.toLowerCase().includes(q),
      ),
    })).filter((g) => g.items.length > 0);
  }, [drawerQuery]);

  const filteredMoreGroups = useMemo(() => {
    const q = moreQuery.trim().toLowerCase();
    if (!q) return MORE_NAV_GROUPS;
    return MORE_NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          (i.description ?? "").toLowerCase().includes(q) ||
          g.label.toLowerCase().includes(q),
      ),
    })).filter((g) => g.items.length > 0);
  }, [moreQuery]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const handle = requestAnimationFrame(() => {
      setIsOpen(false);
      setMoreOpen(false);
      setDrawerQuery("");
      setMoreQuery("");
    });
    return () => cancelAnimationFrame(handle);
  }, [pathname]);

  useEffect(() => {
    if (isOpen) {
      const id = requestAnimationFrame(() => mobileCloseBtnRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isOpen) {
          setIsOpen(false);
          openTriggerRef.current?.focus();
        }
        setMoreOpen(false);
        return;
      }
      if (e.key === "Tab" && isOpen && mobileDrawerRef.current) {
        const focusables = mobileDrawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = isOpen ? "hidden" : "";
    // Lets the floating WhatsApp/chat buttons step aside while the drawer is open.
    if (isOpen) document.body.dataset.menuOpen = "true";
    else delete document.body.dataset.menuOpen;
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      delete document.body.dataset.menuOpen;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!moreOpen) return;
    const onPointer = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [moreOpen]);

  return (
    <header id="header" className="fixed top-0 left-0 right-0 w-full z-50">
      <motion.div
        className="fixed top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[var(--lit-blue)] via-[var(--lit-teal)] to-[var(--lit-cyan)] z-[60] origin-left"
        style={{ scaleX }}
      />
      <nav
        aria-label="Main navigation"
        className={`w-full transition-all duration-200 border-b ${
          scrolled
            ? "bg-white/95 backdrop-blur-md border-[var(--lit-border-light)] shadow-[0_4px_20px_rgba(15,23,42,0.06)] py-2"
            : "bg-white/90 backdrop-blur-sm border-[var(--lit-border-light)]/80 py-2.5"
        }`}
      >
        <div className="mx-auto w-full max-w-[1680px] px-3 sm:px-4 lg:px-6">
          <div className="flex items-center justify-between gap-2 lg:gap-3 w-full h-11 flex-nowrap">
            <Link href="/" className="flex items-center gap-2 shrink-0 group">
              <div className="w-8 h-8 rounded-full overflow-hidden bg-white ring-1 ring-[var(--lit-border-light)] group-hover:ring-[var(--lit-blue)]/50 transition-all p-0.5 shadow-xs shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={COMPANY.logoIconPath}
                  alt={`${COMPANY.displayName} logo`}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <span className="text-[12px] font-bold text-[#121826] tracking-[0.08em] uppercase hidden 2xl:inline group-hover:text-[var(--lit-blue)] transition-colors whitespace-nowrap">
                {COMPANY.displayName.toUpperCase()}
              </span>
            </Link>

            <div className="hidden xl:flex items-center justify-center gap-1.5 lg:gap-2 min-w-0 shrink">
              {PRIMARY_NAV.map((item) => (
                <NavLink key={item.href} href={item.href} highlight={item.highlight}>
                  {item.label.toUpperCase()}
                </NavLink>
              ))}

              <div ref={moreRef} className="relative shrink-0">
                <button
                  type="button"
                  className={`inline-flex items-center h-9 px-3 text-[12px] font-bold tracking-[0.06em] rounded-lg transition-colors cursor-pointer ${
                    moreOpen
                      ? "text-[var(--lit-blue)] bg-[var(--lit-cloud)]"
                      : "text-[var(--lit-text-secondary)] hover:text-[var(--lit-navy)] hover:bg-[var(--lit-cloud)]"
                  }`}
                  onClick={() => setMoreOpen((v) => !v)}
                  aria-expanded={moreOpen}
                  aria-haspopup="true"
                  aria-controls="more-menu"
                >
                  MORE
                  <ChevronDown
                    className={`w-3 h-3 ml-0.5 transition-transform duration-200 ${moreOpen ? "rotate-180 text-[var(--lit-blue)]" : ""}`}
                  />
                </button>
                <AnimatePresence>
                  {moreOpen && (
                    <div className="fixed inset-x-0 top-[56px] z-50 flex justify-center px-4 pt-2 lg:px-6">
                      <motion.div
                        id="more-menu"
                        aria-label="All pages"
                        initial={{ opacity: 0, y: -12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="flex max-h-[calc(100dvh-76px)] w-full max-w-[1360px] flex-col overflow-hidden rounded-[28px] border border-[#DFE7EF] bg-[#F1F4F8]/98 text-[#121826] shadow-[0_26px_64px_rgba(11,37,69,0.16)] backdrop-blur-2xl"
                      >
                        {/* Top Bar inside Desktop More Sheet */}
                        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#DFE7EF] bg-white/95 px-6 py-3.5">
                          <label className="relative flex-1 max-w-md">
                            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                            <input
                              type="search"
                              value={moreQuery}
                              onChange={(e) => setMoreQuery(e.target.value)}
                              placeholder="Search pages, products, docs, and security..."
                              className="w-full rounded-xl border border-[#DFE7EF] bg-[#F7F9FC] py-2 pl-10 pr-4 text-[13.5px] text-[#121826] placeholder:text-[#64748B] focus:border-[#1565C0] focus:bg-white focus:outline-none"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setMoreOpen(false)}
                            aria-label="Close all pages menu"
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DFE7EF] bg-white px-3.5 text-xs font-semibold text-[#0B2545] transition hover:bg-[#F7F9FC]"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Close</span>
                          </button>
                        </div>

                        {/* Settings-style Grouped Card Grid */}
                        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-6">
                          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                            {filteredMoreGroups.map((group) => (
                              <div key={group.id} className="min-w-0">
                                <p className="mb-2 px-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
                                  {group.label}
                                </p>
                                <div className="overflow-hidden rounded-[24px] border border-[#DFE7EF] bg-white shadow-2xs">
                                  {group.items.map((item, idx) => {
                                    const active = pathname === item.href;
                                    return (
                                      <div key={item.href}>
                                        {idx > 0 && <div className="mx-4 h-px bg-[#E6ECF2]" />}
                                        <Link
                                          href={item.href}
                                          onClick={() => setMoreOpen(false)}
                                          title={item.description}
                                          aria-current={active ? "page" : undefined}
                                          className={`flex items-center justify-between gap-3 px-4 py-3 transition ${
                                            active
                                              ? "bg-[#EEF3F8] font-semibold text-[#0B2545]"
                                              : "text-[#121826] hover:bg-[#F7F9FC]"
                                          }`}
                                        >
                                          <div className="min-w-0">
                                            <span className="block truncate text-[14px] font-medium leading-snug">
                                              {toReadableLabel(item.label)}
                                            </span>
                                            {item.description && (
                                              <span className="mt-0.5 block truncate text-[11.5px] font-normal text-[#64748B]">
                                                {item.description.toLowerCase()}
                                              </span>
                                            )}
                                          </div>
                                          <ChevronRight className="h-4 w-4 shrink-0 text-[#64748B] opacity-70" aria-hidden />
                                        </Link>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="flex items-center gap-1.5 lg:gap-2 shrink-0 ml-auto xl:ml-0">
              <AuthNavControl />
              <Link
                href={PRIMARY_CTA.href}
                className="hidden xl:inline-flex h-9 px-5 items-center rounded-full text-[11.5px] font-bold text-white uppercase tracking-[0.06em] bg-[#121826] hover:bg-slate-800 shadow-xs transition-all shrink-0"
              >
                Book Consultation — ₹49
              </Link>
              <ThemeToggle className="hidden xl:grid shrink-0" />
              <button
                ref={openTriggerRef}
                type="button"
                className="xl:hidden text-[var(--lit-navy)] p-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-slate-100 transition-colors"
                onClick={() => setIsOpen(!isOpen)}
                aria-label={isOpen ? "Close menu" : "Open menu"}
                aria-expanded={isOpen}
                aria-controls="mobile-menu"
              >
                {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              ref={mobileDrawerRef}
              id="mobile-menu"
              aria-label="Site navigation"
              initial={{ opacity: 0, x: "100%" }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 320 }}
              className="fixed top-0 right-0 z-[70] flex h-[100dvh] w-[min(92vw,390px)] flex-col overflow-hidden border-l border-[#DFE7EF] bg-[#F1F4F8] text-[#121826] shadow-2xl shadow-slate-900/20 xl:hidden"
              role="dialog"
              aria-modal="true"
            >
              {/* Settings-style Sticky Drawer Header */}
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#DFE7EF] bg-white px-4">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 overflow-hidden rounded-full border border-[#DFE7EF] bg-white p-0.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={COMPANY.logoIconPath}
                      alt={COMPANY.displayName}
                      className="h-full w-full rounded-full object-cover"
                    />
                  </div>
                  <span className="text-[15px] font-semibold tracking-tight text-[#0B2545]">Menu</span>
                </div>
                <button
                  ref={mobileCloseBtnRef}
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    openTriggerRef.current?.focus();
                  }}
                  aria-label="Close menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DFE7EF] bg-white text-[#0B2545] transition hover:bg-[#F7F9FC]"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Scrollable SettingsList Cards matching Admin / Staff / Client Drawer */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-4 space-y-5">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="search"
                    value={drawerQuery}
                    onChange={(e) => setDrawerQuery(e.target.value)}
                    placeholder="Search pages..."
                    className="w-full rounded-2xl border border-[#DFE7EF] bg-white py-2.5 pl-10 pr-4 text-sm text-[#121826] placeholder:text-[#64748B] focus:border-[#1565C0] focus:outline-none"
                  />
                </label>

                {filteredPrimary.length > 0 && (
                  <div>
                    <p className="mb-2 px-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
                      Navigation
                    </p>
                    <div className="overflow-hidden rounded-[26px] border border-[#DFE7EF] bg-white">
                      {filteredPrimary.map((item, idx) => {
                        const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                        return (
                          <div key={item.href}>
                            {idx > 0 && <div className="mx-4 h-px bg-[#E6ECF2]" />}
                            <Link
                              href={item.href}
                              onClick={() => setIsOpen(false)}
                              aria-current={active ? "page" : undefined}
                              className={`flex min-h-[46px] items-center justify-between gap-3 px-4 py-3 transition ${
                                active
                                  ? "bg-[#EEF3F8] font-semibold text-[#0B2545]"
                                  : "text-[#121826] hover:bg-[#F7F9FC]"
                              }`}
                            >
                              <span className="truncate text-[15px] font-medium">
                                {toReadableLabel(item.label)}
                              </span>
                              <ChevronRight className="h-[18px] w-[18px] shrink-0 text-[#64748B] opacity-70" aria-hidden />
                            </Link>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filteredDrawerGroups.map((group) => (
                  <div key={group.id}>
                    <p className="mb-2 px-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#64748B]">
                      {group.label}
                    </p>
                    <div className="overflow-hidden rounded-[26px] border border-[#DFE7EF] bg-white">
                      {group.items.map((item, idx) => {
                        const active = pathname === item.href;
                        return (
                          <div key={item.href}>
                            {idx > 0 && <div className="mx-4 h-px bg-[#E6ECF2]" />}
                            <Link
                              href={item.href}
                              onClick={() => setIsOpen(false)}
                              aria-current={active ? "page" : undefined}
                              className={`flex min-h-[48px] items-center justify-between gap-3 px-4 py-3 transition ${
                                active
                                  ? "bg-[#EEF3F8] font-semibold text-[#0B2545]"
                                  : "text-[#121826] hover:bg-[#F7F9FC]"
                              }`}
                            >
                              <div className="min-w-0">
                                <span className="block truncate text-[14.5px] font-medium leading-snug">
                                  {toReadableLabel(item.label)}
                                </span>
                                {item.description && (
                                  <span className="mt-0.5 block truncate text-[11.5px] font-normal text-[#64748B]">
                                    {item.description.toLowerCase()}
                                  </span>
                                )}
                              </div>
                              <ChevronRight className="h-[18px] w-[18px] shrink-0 text-[#64748B] opacity-70" aria-hidden />
                            </Link>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <div className="space-y-3 pt-1 pb-6">
                  <div className="flex justify-center">
                    <AuthNavControl mobile />
                  </div>
                  <Link
                    href={PRIMARY_CTA.href}
                    onClick={() => setIsOpen(false)}
                    className="flex min-h-[50px] w-full flex-col items-center justify-center rounded-2xl bg-[#0B2545] px-4 py-3 text-center text-[13.5px] font-semibold text-white shadow-sm transition hover:bg-[#13365f]"
                  >
                    <span>Book Consultation — ₹49</span>
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[65] xl:hidden"
              aria-hidden
            />
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}

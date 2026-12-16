"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Home, Menu, X } from "lucide-react";
import { ButtonLink } from "@/features/groundline/components/design/Button";
import { cn } from "@/features/groundline/lib/utils";

export const DOCS_HEADER_NAV = [
  { href: "/docs", label: "Overview" },
  { href: "/docs/quickstart", label: "Quickstart" },
  { href: "/docs/mcp", label: "Universal MCP" },
  { href: "/docs/auth", label: "Auth & API Keys" },
  { href: "/docs/api", label: "API Reference" },
  { href: "/docs/cookbook", label: "Cookbook" },
  { href: "/docs/cli", label: "Logic CLI" },
  { href: "/downloads", label: "Desktop & CLI" },
] as const;

/**
 * Dedicated Developer Docs top header styled identically to /logicvoice and /groundline:
 * crisp LIT circle emblem + Developer Docs on left, single-row navigation in center,
 * and LIT Home + Open Developer Console CTA on right.
 */
export default function DocsHeader() {
  const pathname = usePathname() ?? "/docs";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) =>
    href === "/docs" ? pathname === "/docs" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 px-4 pt-4">
      <nav
        aria-label="Developer Documentation"
        className={cn(
          "glass-nav mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-full px-3 py-2 transition-shadow sm:px-5 sm:py-2.5",
          scrolled && "shadow-[0_12px_34px_rgba(22,34,59,0.12)]",
        )}
      >
        <Link href="/docs" className="shrink-0 rounded-full" aria-label="Developer Docs home">
          <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
            <Image
              src="/images/logos/circular/lit-company-uploaded.png"
              alt="Logic Intelligence Technologies"
              width={36}
              height={36}
              priority
              className="h-9 w-9 shrink-0 rounded-full object-cover"
            />
            <span className="font-sans text-[1rem] font-bold leading-none tracking-tight text-gl-ink sm:text-[1.0625rem]">
              Developer Docs
            </span>
          </span>
        </Link>

        <div className="hidden items-center gap-0.5 xl:flex">
          {DOCS_HEADER_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-full px-2 py-1.5 text-[12.5px] font-medium transition hover:bg-white/70 hover:text-gl-ink",
                isActive(item.href) ? "bg-white/85 font-semibold text-gl-ink shadow-xs" : "text-gl-ink-soft",
              )}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-gl-line bg-white/80 px-3 py-1.5 text-[12px] font-semibold text-gl-ink shadow-2xs transition hover:bg-white dark:bg-white/10 dark:hover:bg-white/15"
            aria-label="Go to Logic Intelligence Technologies Home"
          >
            <Home className="h-3.5 w-3.5 shrink-0 text-gl-blue-accent" aria-hidden />
            <span>LIT Home</span>
          </Link>

          <div className="hidden md:block">
            <ButtonLink href="/console" size="sm" className="whitespace-nowrap">
              <span>Open Developer Console</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </ButtonLink>
          </div>

          <button
            type="button"
            className="rounded-full p-2 text-gl-ink-soft hover:bg-white/70 xl:hidden"
            aria-expanded={open}
            aria-controls="docs-mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {open && (
        <div
          id="docs-mobile-menu"
          className="glass-nav mx-auto mt-2 flex max-w-7xl flex-col gap-1 rounded-3xl p-3 xl:hidden"
        >
          {DOCS_HEADER_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] items-center rounded-2xl px-4 py-2.5 text-sm font-medium transition hover:bg-white/70 hover:text-gl-ink",
                isActive(item.href) ? "bg-white/80 font-semibold text-gl-ink" : "text-gl-ink-soft",
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="flex min-h-[44px] items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-medium text-gl-ink-soft hover:bg-white/70 hover:text-gl-ink"
          >
            <Home className="h-4 w-4 text-gl-blue-accent" aria-hidden />
            <span>LIT Home — Main Website</span>
          </Link>
          <ButtonLink href="/console" size="md" className="mt-1 w-full" onClick={() => setOpen(false)}>
            <span>Open Developer Console</span>
            <ArrowRight className="h-4 w-4" aria-hidden />
          </ButtonLink>
        </div>
      )}
    </header>
  );
}

"use client";

import { FormPendingSpinner } from "@/components/ui/form-pending-spinner";
import { adminButton } from "@/components/portal/ui";
import { useState, useEffect } from "react";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import { COMPANY } from "@/config/company";
import { usePathname } from "next/navigation";
import type { AdminNavGroupView } from "@/config/admin-nav";
import { AdminNavLinks } from "./AdminNavLinks";

/** Mobile drawer trigger + panel for the admin nav (hidden on lg+). */
export function AdminMobileNav({
  groups,
  roleLabel,
  email,
}: {
  groups: AdminNavGroupView[];
  roleLabel: string;
  email: string | null;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white text-[var(--lit-navy,#0B2545)] hover:bg-[var(--lit-cloud,#F7F9FC)] lg:hidden shadow-2xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--lit-teal,#1FA9A2)]"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="admin-drawer"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40 bg-[var(--lit-navy,#0B2545)]/40 backdrop-blur-xs lg:hidden"
            aria-hidden
            onClick={() => setOpen(false)}
          />
          <div
            id="admin-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="fixed left-0 top-0 z-50 flex h-[100dvh] w-[max(50vw,288px)] max-w-[340px] flex-col overflow-y-auto overflow-x-hidden overscroll-contain border-r border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xl shadow-slate-900/20 lg:hidden"
          >
            {/* Brand + account */}
            <div className="sticky top-0 z-10 border-b border-[var(--lit-border-light,#DFE7EF)] bg-white/95 px-4 pb-4 pt-4 backdrop-blur-sm">
              <div className="flex items-start justify-between gap-2">
                <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-white shadow-2xs">
                  <Image src={COMPANY.logoIconPath} alt={`${COMPANY.displayName} logo`} width={44} height={44} className="h-full w-full object-cover" />
                </span>
                <button
                  type="button"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--lit-border-light,#DFE7EF)] text-[var(--lit-navy,#0B2545)] hover:bg-[var(--lit-cloud,#F7F9FC)]"
                  aria-label="Close menu"
                  onClick={() => setOpen(false)}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-3 text-[13px] font-bold leading-snug text-[var(--lit-navy,#0B2545)]">Logic Intelligence Technologies</p>
              <p className="mt-1 truncate text-[11px] font-mono text-[var(--lit-text-muted,#52677C)]" title={email ?? undefined}>
                {email ?? "Signed in"}
              </p>
              <span className="mt-2 inline-block rounded-md border border-[var(--lit-teal,#1FA9A2)]/30 bg-[var(--lit-teal,#1FA9A2)]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--lit-teal,#1FA9A2)]">
                {roleLabel}
              </span>
            </div>

            <div className="flex-1 px-3 py-4">
              <AdminNavLinks groups={groups} onNavigate={() => setOpen(false)} />
            </div>

            <form action="/auth/signout" method="post" className="border-t border-[var(--lit-border-light,#DFE7EF)] px-4 py-4">
              <button type="submit" className={adminButton("secondary", "sm", "w-full justify-center")}><FormPendingSpinner />
                Sign out
              </button>
            </form>
          </div>
        </>
      )}
    </>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LogIn, LogOut, Briefcase, Shield, Settings, Languages, LifeBuoy, LayoutGrid, Download, KeyRound, Sparkles, Check, ChevronLeft } from "lucide-react";
import { getClientSupabase } from "@/lib/supabase/client";

type AuthUser = {
  id: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
};

interface StaffEntitlement {
  hasActiveWorkspace: boolean;
  workspaceId: string | null;
  isSuperAdmin: boolean;
  safeRoleLabel?: string | null;
}

function resolveDisplayName(
  profileName: string | null | undefined,
  meta: Record<string, unknown> | undefined,
  email: string | null | undefined
): string {
  const candidates = [
    profileName,
    typeof meta?.full_name === "string" ? meta.full_name : null,
    typeof meta?.name === "string" ? meta.name : null,
    typeof meta?.given_name === "string" ? meta.given_name : null,
  ].filter((v): v is string => Boolean(v && String(v).trim()));

  if (candidates.length > 0) {
    return candidates[0].trim();
  }
  if (email && email.includes("@")) {
    const local = email.split("@")[0].replace(/[._]/g, " ").trim();
    if (local) return local;
  }
  return "Account";
}

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Global header auth control.
 * Logged out → LOGIN. Logged in → circular profile picture only; tapping it opens
 * a menu with Profile and Sign Out (plus workspace links when entitled).
 * Avoids LOGIN ↔ name flicker with a stable loading skeleton.
 */
export default function AuthNavControl({ mobile = false, sidebar = false }: { mobile?: boolean; sidebar?: boolean }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [entitlement, setEntitlement] = useState<StaffEntitlement | null>(null);
  const [open, setOpen] = useState(false);
  const [langView, setLangView] = useState(false);
  const [appsNote, setAppsNote] = useState(false);
  const [language, setLanguage] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const loadUser = useCallback(async () => {
    try {
      const supabase = getClientSupabase();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        setUser(null);
        return;
      }

      const su = session.user;
      let displayName = "";
      let avatarUrl: string | null =
        typeof su.user_metadata?.avatar_url === "string"
          ? su.user_metadata.avatar_url
          : null;

      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name, avatar_url")
          .eq("id", su.id)
          .maybeSingle();

        if (profile?.avatar_url) avatarUrl = profile.avatar_url;
        displayName = resolveDisplayName(
          profile?.full_name,
          su.user_metadata,
          su.email
        );
      } catch {
        displayName = resolveDisplayName(
          null,
          su.user_metadata,
          su.email
        );
      }

      setUser({
        id: su.id,
        email: su.email ?? null,
        displayName,
        avatarUrl,
      });

      // Fetch staff entitlement for verified workspace access
      try {
        const entRes = await fetch("/api/me/staff-workspace");
        if (entRes.ok) {
          const entData = await entRes.json();
          setEntitlement(entData);
        } else {
          setEntitlement(null);
        }
      } catch {
        setEntitlement(null);
      }
    } catch {
      setUser(null);
      setEntitlement(null);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void loadUser();

    const supabase = getClientSupabase();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void loadUser();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [loadUser]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false); setLangView(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); setLangView(false); }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const signOut = async () => {
    setOpen(false);
    const supabase = getClientSupabase();
    await supabase.auth.signOut();
    setUser(null);
    setEntitlement(null);
    router.refresh();
  };

  // Stable skeleton — prevents LOGIN → NAME flash
  if (!ready) {
    return (
      <div
        className={
          mobile
            ? "h-11 w-full rounded-xl bg-slate-100 border border-[var(--lit-border-light)] animate-pulse"
            : "hidden lg:block h-7.5 w-20 rounded-full bg-slate-100 border border-[var(--lit-border-light)] animate-pulse shrink-0"
        }
        aria-hidden
      />
    );
  }

  if (!user) {
    if (mobile) {
      return (
        <Link
          href="/login"
          className="flex items-center gap-2 w-full py-3 px-3 rounded-xl text-sm font-bold uppercase tracking-[0.14em] text-[var(--lit-navy)] border border-[var(--lit-border-light)] bg-white hover:bg-[var(--lit-cloud)] min-h-[44px] shadow-xs"
        >
          <LogIn className="w-4 h-4 text-[var(--lit-blue)]" />
          Login
        </Link>
      );
    }
    return (
      <Link
        href="/login"
        className="hidden lg:inline-flex items-center gap-1.5 h-7.5 px-2.5 rounded-full text-[9.5px] font-bold text-[var(--lit-navy)] hover:text-[var(--lit-blue)] uppercase tracking-[0.10em] border border-[var(--lit-border-light)] bg-white hover:bg-[var(--lit-cloud)] transition-all shadow-xs shrink-0"
      >
        <LogIn className="w-2.5 h-2.5 text-[var(--lit-blue)]" />
        Login
      </Link>
    );
  }

  const initials = initialsFrom(user.displayName);

  /** Circular profile picture: uploaded avatar → Google picture → initials. */
  const avatar = (size: number) =>
    user.avatarUrl ? (
      <Image
        src={user.avatarUrl}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="rounded-full object-cover"
        unoptimized
      />
    ) : (
      <span
        style={{ width: size, height: size }}
        className="rounded-full bg-[var(--lit-light-blue)] text-[var(--lit-blue)] text-xs font-bold flex items-center justify-center"
      >
        {initials}
      </span>
    );

  const itemClass =
    "flex items-center gap-2.5 w-full px-3 py-2 min-h-[40px] rounded-lg text-[13px] font-medium text-[var(--lit-ink)] hover:bg-[var(--lit-cloud)] hover:text-[var(--lit-blue)] text-left transition-colors";
  const iconClass = "w-4 h-4 shrink-0 text-[var(--lit-text-muted)]";
  const close = () => {
    setOpen(false);
    setLangView(false);
    setAppsNote(false);
  };

  const openLanguages = async () => {
    setLangView(true);
    if (language) return;
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const json = (await res.json()) as { settings?: { language?: string } };
      setLanguage(json.settings?.language ?? "en");
    } catch {
      setLanguage("en");
    }
  };
  const chooseLanguage = async (id: string) => {
    setLanguage(id);
    await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ language: id }) }).catch(() => null);
  };
  const LANGS = [
    { id: "en", label: "English", native: "English" },
    { id: "ta", label: "Tamil", native: "தமிழ்" },
    { id: "hi", label: "Hindi", native: "हिन्दी" },
  ];

  const menu = (
    <div
      role="menu"
      className={`absolute z-50 w-64 rounded-2xl border border-[var(--lit-border-light)] bg-white p-1.5 shadow-xl ${
        sidebar
          ? "left-0 bottom-[calc(100%+8px)] max-w-[calc(100vw-24px)]"
          : mobile
            ? "left-1/2 -translate-x-1/2 bottom-[calc(100%+8px)] max-w-[86vw]"
            : "right-0 top-[calc(100%+8px)]"
      }`}
    >
      {langView ? (
        <div>
          <button type="button" onClick={() => setLangView(false)} className={`${itemClass} font-semibold`}>
            <ChevronLeft className={iconClass} /> Language
          </button>
          <p className="px-3 pb-2 text-[11.5px] leading-snug text-[var(--lit-text-muted)]">Logic AI replies in this language. The website itself stays in English.</p>
          {LANGS.map((l) => (
            <button key={l.id} type="button" role="menuitemradio" aria-checked={language === l.id} onClick={() => void chooseLanguage(l.id)} className={itemClass}>
              <span className="flex-1">
                {l.native}
                {l.native !== l.label ? <span className="ml-1.5 text-[var(--lit-text-muted)]">{l.label}</span> : null}
              </span>
              {language === l.id ? <Check className="w-4 h-4 text-[var(--lit-blue)]" /> : null}
            </button>
          ))}
        </div>
      ) : (
        <>
          <p className="truncate px-3 pt-1.5 pb-2 text-[12.5px] text-[var(--lit-text-muted)]" title={user.email ?? undefined}>
            {user.email ?? user.displayName}
          </p>
          <div className="mb-1 h-px bg-[var(--lit-border-light)]" />
          <Link role="menuitem" href="/settings" onClick={close} className={itemClass}>
            <Settings className={iconClass} /> Settings
          </Link>
          <button type="button" role="menuitem" onClick={() => void openLanguages()} className={itemClass}>
            <Languages className={iconClass} /> Language
          </button>
          <Link role="menuitem" href="/support" onClick={close} className={itemClass}>
            <LifeBuoy className={iconClass} /> Get help
          </Link>
          <div className="my-1 h-px bg-[var(--lit-border-light)]" />
          <Link role="menuitem" href="/logic/new" onClick={close} className={itemClass}>
            <Sparkles className={iconClass} /> Logic AI
          </Link>
          <Link role="menuitem" href="/pricing" onClick={close} className={itemClass}>
            <LayoutGrid className={iconClass} /> View all plans
          </Link>
          <button type="button" role="menuitem" aria-expanded={appsNote} onClick={() => setAppsNote((v) => !v)} className={itemClass}>
            <Download className={iconClass} /> Get apps and extensions
          </button>
          {appsNote ? (
            <p className="mx-3 mb-1 rounded-lg bg-[var(--lit-cloud)] px-2.5 py-2 text-[11.5px] leading-snug text-[var(--lit-text-muted)]">
              Desktop and mobile apps are coming soon. Logic AI works in any browser today.
            </p>
          ) : null}
          <Link role="menuitem" href="/settings/api-keys" onClick={close} className={itemClass}>
            <KeyRound className={iconClass} /> Get API key
          </Link>
          {entitlement?.hasActiveWorkspace && entitlement?.workspaceId ? (
            <Link role="menuitem" href="/staff/dashboard" onClick={close} className={itemClass}>
              <Briefcase className={iconClass} /> My Staff Workspace
            </Link>
          ) : null}
          {entitlement?.isSuperAdmin ? (
            <Link role="menuitem" href="/admin/command-center" onClick={close} className={itemClass}>
              <Shield className={iconClass} /> Command Center
            </Link>
          ) : null}
          <div className="my-1 h-px bg-[var(--lit-border-light)]" />
          <button type="button" role="menuitem" onClick={() => void signOut()} className={`${itemClass} hover:!bg-red-50 hover:!text-red-600`}>
            <LogOut className={iconClass} /> Log out
          </button>
        </>
      )}
    </div>
  );

  if (sidebar) {
    return (
      <div className="relative w-full" ref={menuRef}>
        <button
          type="button"
          onClick={() => (open ? close() : setOpen(true))}
          aria-expanded={open}
          aria-haspopup="menu"
          aria-label="Account menu"
          className="flex w-full min-w-0 items-center gap-2.5 rounded-xl px-2 py-2 text-left transition-colors hover:bg-[var(--lit-cloud)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lit-blue)]"
        >
          {avatar(32)}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-semibold text-[var(--lit-navy)]">{user.displayName}</span>
            <span className="block truncate text-[11.5px] text-[var(--lit-text-muted)]">{user.email}</span>
          </span>
        </button>
        {open ? menu : null}
      </div>
    );
  }

  return (
    <div className={mobile ? "relative" : "relative hidden lg:block shrink-0"} ref={menuRef}>
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
        className={`inline-flex items-center justify-center rounded-full border border-[var(--lit-border-light)] bg-white shadow-xs hover:ring-2 hover:ring-[var(--lit-blue)]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lit-blue)] transition-all ${
          mobile ? "p-0.5" : "p-px"
        }`}
      >
        {avatar(mobile ? 40 : 30)}
      </button>
      {open ? menu : null}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { LogIn, LogOut, User, Briefcase, Shield } from "lucide-react";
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
export default function AuthNavControl({ mobile = false }: { mobile?: boolean }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [entitlement, setEntitlement] = useState<StaffEntitlement | null>(null);
  const [open, setOpen] = useState(false);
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
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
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

  const fullUpper = user.displayName.toUpperCase();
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
    "flex items-center gap-2 w-full px-3 py-2.5 min-h-[44px] text-[11px] font-bold uppercase tracking-[0.12em] hover:bg-[var(--lit-cloud)] text-left";

  const menu = (
    <div
      role="menu"
      className={`absolute z-50 w-52 rounded-xl border border-[var(--lit-border-light)] bg-white shadow-xl py-1.5 ${
        mobile ? "left-1/2 -translate-x-1/2 bottom-[calc(100%+8px)] max-w-[80vw]" : "right-0 top-[calc(100%+8px)]"
      }`}
    >
      <div className="px-3 py-2 border-b border-[var(--lit-border-light)] hidden lg:block">
        <p className="text-xs font-semibold text-[var(--lit-navy)] uppercase tracking-wide truncate">{fullUpper}</p>
      </div>
      <Link role="menuitem" href="/profile" onClick={() => setOpen(false)} className={`${itemClass} text-[var(--lit-ink)] hover:text-[var(--lit-blue)]`}>
        <User className="w-3.5 h-3.5 text-[var(--lit-blue)]" /> Profile
      </Link>
      {entitlement?.hasActiveWorkspace && entitlement?.workspaceId && (
        <Link role="menuitem" href="/staff/dashboard" onClick={() => setOpen(false)} className={`${itemClass} text-[var(--lit-blue)]`}>
          <Briefcase className="w-3.5 h-3.5 text-[var(--lit-blue)]" /> My Staff Workspace
        </Link>
      )}
      {entitlement?.isSuperAdmin && (
        <Link role="menuitem" href="/admin/command-center" onClick={() => setOpen(false)} className={`${itemClass} text-[var(--lit-navy)]`}>
          <Shield className="w-3.5 h-3.5 text-[var(--lit-blue)]" /> Command Center
        </Link>
      )}
      <button type="button" role="menuitem" onClick={() => void signOut()} className={`${itemClass} text-red-600 hover:bg-red-50`}>
        <LogOut className="w-3.5 h-3.5" /> Sign Out
      </button>
    </div>
  );

  return (
    <div className={mobile ? "relative" : "relative hidden lg:block shrink-0"} ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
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

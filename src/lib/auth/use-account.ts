"use client";

import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { getClientSupabase } from "@/lib/supabase/client";
import { workspacesFor, type WorkspaceAccess, type WorkspaceLink } from "./my-workspaces";

export interface Account {
  id: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
}

export interface AccountState {
  /** False until the browser knows whether somebody is signed in. */
  ready: boolean;
  user: Account | null;
  /** Empty until the server has said which workspaces belong to the account. */
  workspaces: WorkspaceLink[];
}

const UNKNOWN: AccountState = { ready: false, user: null, workspaces: [] };
const SIGNED_OUT: AccountState = { ready: true, user: null, workspaces: [] };

/** One state for the whole page, so that the header, its menu and the phone menu always agree and ask the server only once. */
let state = UNKNOWN;
let started = false;
let latest = 0;
const listeners = new Set<() => void>();

function publish(next: AccountState) {
  state = next;
  listeners.forEach((listener) => listener());
}

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

function nameOf(profileName: unknown, user: User): string {
  const meta = user.user_metadata ?? {};
  return text(profileName) ?? text(meta.full_name) ?? text(meta.name) ?? text(meta.given_name) ?? text(user.email?.split("@")[0]?.replace(/[._]/g, " ")) ?? "Account";
}

/** The answer is kept for five minutes: supabase-js reports a sign-in every time the browser tab becomes visible again. */
const KEEP_MS = 5 * 60_000;
let known: { userId: string; at: number; access: Promise<WorkspaceAccess> } | null = null;

function accessOf(userId: string): Promise<WorkspaceAccess> {
  if (known && known.userId === userId && Date.now() - known.at < KEEP_MS) return known.access;
  const access = fetch("/api/me/staff-workspace")
    .then(async (response) => {
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as Partial<WorkspaceAccess>;
      return { isSuperAdmin: data.isSuperAdmin === true, hasActiveWorkspace: data.hasActiveWorkspace === true };
    })
    .catch(() => {
      if (known?.userId === userId) known = null; // Ask again next time.
      return { isSuperAdmin: false, hasActiveWorkspace: false };
    });
  known = { userId, at: Date.now(), access };
  return access;
}

async function load() {
  const run = ++latest;
  const current = () => run === latest;
  try {
    const supabase = getClientSupabase();
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) {
      known = null;
      if (current()) publish(SIGNED_OUT);
      return;
    }
    const guest = user.is_anonymous === true;
    const access = guest ? null : accessOf(user.id);
    const profile = await supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle().then((r) => r.data, () => null);
    if (!current()) return;
    const account: Account = { id: user.id, email: user.email ?? null, displayName: nameOf(profile?.full_name, user), avatarUrl: text(profile?.avatar_url) ?? text(user.user_metadata?.avatar_url) };
    publish({ ready: true, user: account, workspaces: state.user?.id === account.id ? state.workspaces : [] });
    if (!access) return;
    const workspaces = workspacesFor(await access);
    if (current()) publish({ ready: true, user: account, workspaces });
  } catch {
    if (current()) publish(SIGNED_OUT);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void load();
    // Outside the callback: calls to Supabase inside of it can block each other.
    getClientSupabase().auth.onAuthStateChange((event) => {
      if (event !== "INITIAL_SESSION") setTimeout(() => void load(), 0);
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

/** Who is signed in, and which workspaces belong to that account. */
export function useAccount(): AccountState {
  return useSyncExternalStore(subscribe, () => state, () => UNKNOWN);
}

"use client";

import { useSyncExternalStore } from "react";
import type { User } from "@supabase/supabase-js";
import { getClientSupabase } from "@/lib/supabase/client";
import { workspaceFor, type WorkspaceAccess, type WorkspaceLink } from "./my-workspaces";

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
  /** Unknown until the server has said which workspace belongs to the account. */
  workspace: WorkspaceLink | null;
}

const UNKNOWN: AccountState = { ready: false, user: null, workspace: null };
const SIGNED_OUT: AccountState = { ready: true, user: null, workspace: null };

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

/**
 * The browser remembers the last answer, so that the picture and the button are there at once on the next page. It is
 * asked again after five minutes. This is only a signpost: what somebody may open is always decided on the server.
 */
const KEEP_MS = 5 * 60_000;
const STORE = "lit:account";
interface Remembered {
  at: number;
  account: Account;
  access: WorkspaceAccess;
}

function remembered(userId: string): Remembered | null {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORE) ?? "null") as Remembered | null;
    return value?.account?.id === userId && value.access ? value : null;
  } catch {
    return null;
  }
}

function remember(value: Remembered | null) {
  try {
    if (value) window.localStorage.setItem(STORE, JSON.stringify(value));
    else window.localStorage.removeItem(STORE);
  } catch {
    // Without storage the server is asked on every visit.
  }
}

async function askAccess(): Promise<WorkspaceAccess | null> {
  try {
    const response = await fetch("/api/me/staff-workspace");
    if (!response.ok) return null;
    const data = (await response.json()) as Partial<WorkspaceAccess>;
    return { isSuperAdmin: data.isSuperAdmin === true, hasActiveWorkspace: data.hasActiveWorkspace === true };
  } catch {
    return null;
  }
}

async function load(fresh = false) {
  const run = ++latest;
  const current = () => run === latest;
  try {
    const supabase = getClientSupabase();
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!current()) return;
    if (!user) {
      remember(null);
      publish(SIGNED_OUT);
      return;
    }
    const before = remembered(user.id);
    const account: Account = before?.account ?? { id: user.id, email: user.email ?? null, displayName: nameOf(null, user), avatarUrl: text(user.user_metadata?.avatar_url) };
    publish({ ready: true, user: account, workspace: before ? workspaceFor(before.access) : null });
    if (user.is_anonymous === true || (before && !fresh && Date.now() - before.at < KEEP_MS)) return;

    const [access, profile] = await Promise.all([
      askAccess(),
      supabase.from("profiles").select("full_name, avatar_url").eq("id", user.id).maybeSingle().then((r) => r.data, () => null),
    ]);
    if (!current()) return;
    const now: Account = profile ? { ...account, email: user.email ?? null, displayName: nameOf(profile.full_name, user), avatarUrl: text(profile.avatar_url) ?? text(user.user_metadata?.avatar_url) } : account;
    if (access) remember({ at: Date.now(), account: now, access });
    // Without an answer the last one stays. The Client Workspace is open to every account.
    publish({ ready: true, user: now, workspace: workspaceFor(access ?? before?.access ?? { isSuperAdmin: false, hasActiveWorkspace: false }) });
  } catch {
    if (current()) publish(SIGNED_OUT);
  }
}

/** After a change of the name or the picture. */
export function reloadAccount() {
  if (started) void load(true);
  else remember(null);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    void load();
    // Outside the callback: calls to Supabase inside of it can block each other.
    getClientSupabase().auth.onAuthStateChange((event, session) => {
      // supabase-js reports "signed in" also at the start and whenever the browser tab becomes visible again.
      const samePerson = event === "SIGNED_IN" && (!state.ready || session?.user.id === state.user?.id);
      if (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED" || samePerson) return;
      setTimeout(() => void load(event === "USER_UPDATED"), 0);
    });
  }
  return () => {
    listeners.delete(listener);
  };
}

/** Who is signed in, and which workspace belongs to that account. */
export function useAccount(): AccountState {
  return useSyncExternalStore(subscribe, () => state, () => UNKNOWN);
}

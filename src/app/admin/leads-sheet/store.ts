"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getClientSupabase } from "@/lib/supabase/client";
import { alongWith, type Value } from "@/lib/leads-sheet/columns";
import { indiaToday, type Lead } from "@/lib/leads-sheet/logic";

const TABLE = "outreach_leads";
export type Patch = Partial<Record<keyof Lead, Value | string[]>>;
interface Change { id: string; before: Patch; after: Patch }

/** Fields that the follow-up fills in. A new load of the list never touches them, so they need no mark. */
const OWN_FIELDS = new Set(["looked_on", "still_there", "first_on", "way", "second_on", "third_on", "answer", "answer_on", "quote_on", "quote_paise", "paid_on", "paid_paise", "again_on", "notes", "archived"]);

/** All leads, live: a change is visible at once, saved in the background, and can be undone. */
export function useLeads() {
  const db = useMemo(() => getClientSupabase(), []);
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(0);
  const [today, setToday] = useState(indiaToday);
  const all = useRef(new Map<string, Lead>());
  const past = useRef<Change[][]>([]);
  const future = useRef<Change[][]>([]);
  const [steps, setSteps] = useState({ back: 0, forward: 0 });
  const count = useCallback(() => setSteps({ back: past.current.length, forward: future.current.length }), []);

  const publish = useCallback(() => setLeads([...all.current.values()].sort((a, b) => a.no - b.no)), []);

  const load = useCallback(async () => {
    const rows: Lead[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error: e } = await db.from(TABLE).select("*").order("no").order("id").range(from, from + 999);
      if (e) { setError("The leads could not be loaded. Check your connection, then press “Load again”."); return; }
      rows.push(...((data ?? []) as Lead[]));
      if (!data || data.length < 1000) break;
    }
    all.current = new Map(rows.map((l) => [l.id, l]));
    setError(null);
    publish();
  }, [db, publish]);

  useEffect(() => {
    let stop = false;
    void Promise.resolve().then(load);
    // Changes from another window or from the automatic check appear by themselves.
    const channel = db.channel("leads-sheet").on("postgres_changes", { event: "*", schema: "public", table: TABLE }, (p: { eventType: string; new: unknown; old: unknown }) => {
      if (p.eventType === "DELETE") all.current.delete((p.old as { id: string }).id);
      else {
        const row = p.new as Lead;
        const mine = all.current.get(row.id);
        if (mine && mine.updated_at >= row.updated_at) return;
        all.current.set(row.id, row);
      }
      publish();
    });
    void db.auth.getSession().then(({ data }) => {
      if (stop) return;
      if (data.session) db.realtime.setAuth(data.session.access_token);
      channel.subscribe();
    });
    const clock = setInterval(() => setToday(indiaToday()), 60_000);
    return () => { stop = true; clearInterval(clock); void db.removeChannel(channel); };
  }, [db, load, publish]);

  /** Writes changes to the screen, then to the database. Takes back what could not be saved. */
  const write = useCallback(async (changes: Change[], side: "before" | "after"): Promise<boolean> => {
    const old = new Map<string, Lead>();
    for (const c of changes) {
      const l = all.current.get(c.id);
      if (!l) continue;
      old.set(c.id, l);
      all.current.set(c.id, { ...l, ...(c[side] as Partial<Lead>) });
    }
    publish();
    setSaving((n) => n + 1);
    let failed = 0;
    const queue = [...changes];
    await Promise.all(Array.from({ length: Math.min(6, queue.length) }, async () => {
      for (let c = queue.shift(); c; c = queue.shift()) {
        const { data, error: e } = await db.from(TABLE).update(c[side]).eq("id", c.id).select("*").maybeSingle();
        if (e || !data) {
          failed++;
          const before = old.get(c.id);
          if (before) all.current.set(c.id, before);
        } else all.current.set(c.id, data as Lead);
      }
    }));
    setSaving((n) => n - 1);
    publish();
    setError(failed ? `${failed === 1 ? "One change" : `${failed} changes`} could not be saved. Check your connection and try again.` : null);
    return !failed;
  }, [db, publish]);

  const save = useCallback((edits: Array<{ id: string; patch: Patch }>): Promise<boolean> => {
    const day = indiaToday();
    const changes: Change[] = [];
    for (const { id, patch } of edits) {
      const l = all.current.get(id);
      if (!l) continue;
      let after: Patch = { ...patch };
      for (const [k, v] of Object.entries(patch)) after = { ...alongWith(l, k, v as Value, day), ...after };
      const keys = (Object.keys(after) as Array<keyof Lead>).filter((k) => after[k] !== l[k]);
      if (!keys.length) continue;
      const marks = keys.filter((k) => !OWN_FIELDS.has(k) && k !== "edited" && !l.edited.includes(k));
      const diff: Patch = Object.fromEntries(keys.map((k) => [k, after[k]]));
      if (marks.length) diff.edited = [...l.edited, ...marks];
      changes.push({ id, after: diff, before: Object.fromEntries((Object.keys(diff) as Array<keyof Lead>).map((k) => [k, l[k] as Value])) });
    }
    if (!changes.length) return Promise.resolve(true);
    past.current = [...past.current.slice(-99), changes];
    future.current = [];
    count();
    return write(changes, "after");
  }, [count, write]);

  const undo = useCallback(() => {
    const c = past.current.pop();
    if (!c) return;
    future.current.push(c);
    count();
    void write(c, "before");
  }, [count, write]);
  const redo = useCallback(() => {
    const c = future.current.pop();
    if (!c) return;
    past.current.push(c);
    count();
    void write(c, "after");
  }, [count, write]);

  /** A new row at the end for a business that you found yourself. */
  const add = useCallback(async (name: string): Promise<string | null> => {
    const no = Math.max(0, ...[...all.current.values()].map((l) => l.no)) + 1;
    const { data, error: e } = await db.from(TABLE).insert({ id: `own-${crypto.randomUUID()}`, no, name, priority: "Own lead", region: "My own leads", country: "IN" }).select("*").single();
    if (e || !data) { setError("The new row could not be saved. Check your connection and try again."); return null; }
    all.current.set((data as Lead).id, data as Lead);
    publish();
    return (data as Lead).id;
  }, [db, publish]);

  /** Takes a row that the server has just changed (after sending an email). */
  const take = useCallback((row: Lead) => { all.current.set(row.id, row); publish(); }, [publish]);

  return { db, leads, today, error, setError, saving: saving > 0, load, save, undo, redo, canUndo: steps.back > 0, canRedo: steps.forward > 0, add, take };
}
export type LeadStore = ReturnType<typeof useLeads>;

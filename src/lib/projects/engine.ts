/**
 * How a step moves on. Every move happens in the database only if the step still stands where we read it, so the same
 * click, webhook or message can come twice and nothing happens twice. Whoever makes a move tells the client; the second
 * one finds the work done.
 */
import 'server-only';
import { getEngagementByRef, getEngagementStages } from '@/lib/engagements/db';
import type { ClientEngagement, EngagementStage, StageStatus } from '@/lib/engagements/types';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { must } from '@/lib/supabase/read';
import { STEP_KEYS, isFinished, stateOf, type StepKey, type StepState } from './steps';

export interface Project { row: ClientEngagement; steps: Readonly<Record<StepKey, EngagementStage>> }
/** What stands in the snapshot of a step. */
export type Snapshot = Record<string, unknown>;

export async function loadProject(ref: string): Promise<Project | null> {
  const row = await getEngagementByRef(ref);
  if (!row) return null;
  const stages = await getEngagementStages(row.id);
  const steps = Object.fromEntries(stages.map((s) => [s.stage_key, s])) as Record<StepKey, EngagementStage>;
  if (STEP_KEYS.some((key) => !steps[key])) throw new Error(`The project ${row.engagement_ref} does not have all its steps.`);
  return { row, steps };
}
export const stateIn = (p: Project, key: StepKey): StepState => stateOf(p.steps[key].status, key);
export const snap = (p: Project, key: StepKey): Snapshot => (p.steps[key].snapshot ?? {}) as Snapshot;
export const todayKey = (p: Project): StepKey => STEP_KEYS.find((key) => !isFinished(stateIn(p, key))) ?? 'handover';

export interface Move { key: StepKey; from: readonly StageStatus[]; to: StageStatus; snapshot?: Snapshot; by: string; action: string }

/** true: this call has made the move. false: the step has moved already, or somebody was faster. */
export async function move(p: Project, m: Move): Promise<boolean> {
  const step = p.steps[m.key], now = new Date().toISOString(), done = isFinished(stateOf(m.to));
  if (!m.from.includes(step.status)) return false;
  let query = supabaseAdmin
    .from('engagement_stages')
    .update({
      status: m.to,
      ...(m.snapshot ? { snapshot: { ...(step.snapshot ?? {}), ...m.snapshot } } : {}),
      ...(done ? { completed_at: now, approved_at: now } : { completed_at: null, approved_at: null }),
      ...(step.unlocked_at || m.to === 'locked' ? {} : { unlocked_at: now }),
      updated_at: now,
    })
    .eq('id', step.id)
    .eq('status', step.status);
  if (step.updated_at) query = query.eq('updated_at', step.updated_at);
  if (!(await must(query.select('id')))?.length) return false;
  const { error } = await supabaseAdmin.from('engagement_stage_events').insert({ engagement_id: p.row.id, stage_key: m.key, action: m.action, from_status: step.status, to_status: m.to, actor_role: m.by.includes('@') || m.by === 'client' ? 'person' : 'system', actor_id: m.by, payload: m.snapshot ?? {} });
  if (error) console.error('[projects] history not written:', error.message);
  return true;
}

/** Opens the step after a finished one. It may run again at any time: a step that is open or finished stays as it is. */
export async function openNext(projectId: string, after: StepKey): Promise<StepKey | null> {
  const p = await loadProject(projectId);
  if (!p) throw new Error('The project could not be read.');
  if (!isFinished(stateIn(p, after))) return null;
  const next = STEP_KEYS.slice(STEP_KEYS.indexOf(after) + 1).find((key) => !isFinished(stateIn(p, key))) ?? null;
  const now = new Date().toISOString();
  if (next && p.steps[next].status === 'locked') {
    await must(supabaseAdmin.from('engagement_stages').update({ status: next === 'development' ? 'in_progress' : 'available', unlocked_at: now, updated_at: now }).eq('id', p.steps[next].id).eq('status', 'locked'));
  }
  await must(supabaseAdmin.from('client_engagements').update({ current_stage: todayKey(p), ...(next ? {} : { status: 'completed' }), updated_at: now }).eq('id', p.row.id));
  return next;
}

/** Adds something to the notes of the project. Two writers at the same moment: the second one reads again. */
export async function writeMeta(projectId: string, change: (meta: Record<string, unknown>) => Record<string, unknown> | null): Promise<void> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const row = await getEngagementByRef(projectId);
    if (!row) throw new Error('The project could not be read.');
    const metadata = change({ ...row.metadata });
    if (!metadata) return;
    let query = supabaseAdmin.from('client_engagements').update({ metadata, updated_at: new Date().toISOString() }).eq('id', row.id);
    if (row.updated_at) query = query.eq('updated_at', row.updated_at);
    if ((await must(query.select('id')))?.length) return;
  }
  throw new Error('The project is being changed by somebody else. Please try again.');
}

export interface Chat { channel: 'whatsapp' | 'instagram' | 'telegram'; chatId: string }
export function chatOf(row: Pick<ClientEngagement, 'metadata'>): Chat | null {
  const chat = (row.metadata as { chat?: Chat } | null)?.chat;
  return chat && ['whatsapp', 'instagram', 'telegram'].includes(chat.channel) && chat.chatId ? { channel: chat.channel, chatId: String(chat.chatId) } : null;
}

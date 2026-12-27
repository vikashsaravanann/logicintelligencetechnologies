import { NextRequest, NextResponse } from 'next/server';
import { requireCapabilityApi } from '@/lib/auth/session';
import { recordAdminAction } from '@/lib/admin/audit';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { getEngagementByRef, getEngagementStages } from '@/lib/engagements/db';
import { notifyStageChanged } from '@/lib/engagements/stage-notifications';
import { isPublishedStage, PUBLISHED_STATUSES, publishedStageSchema } from '@/lib/engagements/project-record';

export const dynamic = 'force-dynamic';

/** Saves what the client sees at the technical plan, development, delivery and handover steps. */
export async function POST(req: NextRequest) {
  const auth = await requireCapabilityApi(req, 'engagement.stage.approve');
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });
  const body = (await req.json().catch(() => null)) as { engagementRef?: unknown; stageKey?: unknown; content?: unknown } | null;
  const stageKey = String(body?.stageKey ?? '');
  if (typeof body?.engagementRef !== 'string' || !isPublishedStage(stageKey)) return NextResponse.json({ error: 'Choose a project and a step.' }, { status: 400 });
  const parsed = publishedStageSchema.safeParse(body.content);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Please check the entries.' }, { status: 400 });
  if (parsed.data.rows.some((row) => !PUBLISHED_STATUSES[stageKey].includes(row.status))) return NextResponse.json({ error: 'Choose a status for every line.' }, { status: 400 });

  const engagement = await getEngagementByRef(body.engagementRef);
  const stage = engagement ? (await getEngagementStages(engagement.id)).find((s) => s.stage_key === stageKey) : null;
  if (!engagement || !stage) return NextResponse.json({ error: 'Project not found.' }, { status: 404 });

  const published = { ...parsed.data, publishedAt: new Date().toISOString() };
  const { data, error } = await supabaseAdmin
    .from('engagement_stages')
    .update({ snapshot: { ...(stage.snapshot ?? {}), published }, updated_at: published.publishedAt })
    .eq('id', stage.id)
    .select('id');
  if (error || !data?.length) {
    console.error('[stage-content] not saved', error?.message);
    return NextResponse.json({ error: 'The entries could not be saved. Please try again.' }, { status: 500 });
  }
  // The client hears when an open step first shows something, or shows an answer to what he asked. Not of small edits.
  const before = (stage.snapshot ?? {}) as { published?: { publishedAt?: string }; last_updated_at?: string; last_action?: string };
  const waiting = ['available', 'in_progress', 'changes_requested'].includes(stage.status) || before.last_action === 'request_revision';
  const news = !before.published?.publishedAt || Boolean(before.last_updated_at && before.last_updated_at > before.published.publishedAt);
  if (waiting && news) await notifyStageChanged(engagement, stageKey, 'published');

  await recordAdminAction({
    actor: { userId: auth.session.userId, email: auth.session.email, role: auth.session.role },
    action: 'engagement.stage.publish',
    capability: 'engagement.stage.approve',
    target: { type: 'engagement_stage', id: stage.id },
    outcome: 'succeeded',
    metadata: { engagementRef: engagement.engagement_ref, stageKey, rows: published.rows.length },
    request: req,
  });
  return NextResponse.json({ success: true, published });
}

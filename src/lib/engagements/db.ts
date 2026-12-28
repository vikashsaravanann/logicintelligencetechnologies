import crypto from 'node:crypto';
import { DOCUMENT_TYPES } from '@/config/documents';
import { recordFailure } from '@/lib/ops/failure';
import { STEPS } from '@/lib/projects/steps';
import { supabaseAdmin, isAdminClientConfigured } from '@/lib/supabase/admin';
import { exactIlike } from '@/lib/supabase/exact-ilike';
import { must } from '@/lib/supabase/read';
import { linkClientForEngagement } from './client-link';
import { AFTER_ACCEPTANCE, withoutSettledScoping, type ClientEngagement, type CreateEngagementInput, type EngagementDocumentLink, type EngagementStage, type StageKey } from './types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (val: string): boolean => UUID_REGEX.test(val);

/** A project by its reference or its id. null when there is none, or when the database gives no answer: nobody then sees anything. */
export async function getEngagementByRef(ref: string): Promise<ClientEngagement | null> {
  const clean = ref?.trim();
  if (!clean || !isAdminClientConfigured()) return null;
  try {
    const query = supabaseAdmin.from('client_engagements').select('*');
    return (await must((isUuid(clean) ? query.eq('id', clean) : query.ilike('engagement_ref', exactIlike(clean))).maybeSingle())) as ClientEngagement | null;
  } catch (error) {
    console.error('[projects] not read:', error instanceof Error ? error.message : error);
    return null;
  }
}

/** The nine steps of a project in their order. */
export async function getEngagementStages(engagementId: string): Promise<EngagementStage[]> {
  if (!isAdminClientConfigured()) return [];
  const rows = (await must(supabaseAdmin.from('engagement_stages').select('*').eq('engagement_id', engagementId).order('ordinal', { ascending: true }))) as EngagementStage[] | null;
  return withoutSettledScoping(rows ?? []);
}

/** The documents of a project that its client may see. */
export async function getEngagementDocumentLinks(engagementId: string, stageKey?: StageKey): Promise<EngagementDocumentLink[]> {
  if (!isAdminClientConfigured()) return [];
  const query = supabaseAdmin.from('engagement_document_links').select('*').eq('engagement_id', engagementId).eq('is_client_visible', true);
  return ((await must(stageKey ? query.eq('stage_key', stageKey) : query)) ?? []) as EngagementDocumentLink[];
}

/** Every project, newest first. */
export async function listAllEngagements(): Promise<ClientEngagement[]> {
  if (!isAdminClientConfigured()) return [];
  const { data, error } = await supabaseAdmin.from('client_engagements').select('*').order('created_at', { ascending: false }).limit(1000);
  if (error) console.error('[projects] list not read:', error.message);
  return (data ?? []) as ClientEngagement[];
}

async function newRef(): Promise<string> {
  const letters = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', year = new Date().getFullYear();
  for (let attempt = 0; ; attempt++) {
    const ref = `ENG-${year}-${Array.from({ length: 5 + Math.floor(attempt / 5) }, () => letters[crypto.randomInt(letters.length)]).join('')}`;
    if (!(await must(supabaseAdmin.from('client_engagements').select('id').eq('engagement_ref', ref).maybeSingle()))) return ref;
  }
}

const master = (key: StageKey, code: string, title: string, sign: boolean) => {
  const type = Object.values(DOCUMENT_TYPES).find((t) => t.masterFile.startsWith(code));
  return type && { stage_key: key, document_title: title, master_id: code, version_label: 'Master', file_url: `/assets/docs/masters/${type.masterFile}`, sha256_hash: type.masterSha256, is_client_visible: true, requires_signature: sign, signature_status: sign ? 'pending' : 'none' };
};

export type CreatedEngagement =
  | { success: true; engagement: ClientEngagement; duplicate?: undefined; error?: undefined }
  | { success: false; engagement?: undefined; error: string; /** A project with the given id is there already. */ duplicate?: boolean };

/** Saves a project with its nine steps and its client. It tells nobody: the caller sends the one welcome. */
export async function createEngagement(input: CreateEngagementInput): Promise<CreatedEngagement> {
  const company = input.companyName?.trim(), contact = input.contactName?.trim(), email = input.contactEmail?.trim().toLowerCase();
  if (!company || !contact || !email) return { success: false, error: 'A project needs a business, a contact person and an email address.' };
  if (!isAdminClientConfigured()) return { success: false, error: 'The database is not connected.' };
  try {
    const { startAt, price } = input;
    const { data, error } = await supabaseAdmin
      .from('client_engagements')
      .insert({
        ...(input.id ? { id: input.id } : {}),
        engagement_ref: await newRef(),
        company_name: company,
        contact_name: contact,
        contact_email: email,
        contact_phone: input.contactPhone?.trim() || null,
        project_title: input.projectTitle?.trim() || `Project for ${company}`,
        status: 'active',
        current_stage: startAt ?? 'checklist',
        notes: input.notes?.trim() || null,
        metadata: { ...(price ? { contract_subtotal: price.subtotal, discount_amount: price.discountAmount, gst_applicable: price.gstApplicable } : {}), ...input.metadata },
      })
      .select('*')
      .single();
    if (error?.code === '23505' && input.id) return { success: false, duplicate: true, error: 'This project is there already.' };
    if (error || !data) return { success: false, error: error?.message ?? 'The project could not be saved.' };
    const made = data as ClientEngagement, now = new Date().toISOString();

    // A trigger in the database has made the nine steps already. Here they get their names and where the project starts.
    const { error: stagesError } = await supabaseAdmin.from('engagement_stages').upsert(
      STEPS.map((s) => {
        const status = (startAt ? AFTER_ACCEPTANCE[s.key] : s.number === 1 ? 'available' : undefined) ?? 'locked';
        return { engagement_id: made.id, stage_key: s.key, ordinal: s.number, title: s.title, summary: s.sentence, status, snapshot: {}, prerequisite_stage_key: STEPS[s.number - 2]?.key ?? null, unlocked_at: status === 'locked' ? null : now, completed_at: status === 'completed' ? now : null, updated_at: now };
      }),
      { onConflict: 'engagement_id,stage_key' },
    );
    if (stagesError) {
      // Without its steps the client would see an empty project: take the new record back and say so.
      await supabaseAdmin.from('client_engagements').delete().eq('id', made.id);
      return { success: false, error: 'The project could not be created because its steps were not saved. Please try again.' };
    }
    const documents = [master('sow', 'LIT-01', 'Service agreement: general form', true), master('onboarding', 'LIT-03', 'Onboarding guide', false), master('handover', 'LIT-07', 'Maintenance and support agreement', true)].flatMap((d) => (d ? [{ engagement_id: made.id, ...d }] : []));
    const { error: docsError } = await supabaseAdmin.from('engagement_document_links').insert(documents);
    if (docsError) console.error('[projects] documents not linked:', docsError.message);

    const link = await linkClientForEngagement(made);
    if (!link.ok) await recordFailure('client record of a project', `${made.engagement_ref}: ${link.error}`);
    return { success: true, engagement: link.ok ? { ...made, client_id: link.clientId } : made };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'The project could not be saved.' };
  }
}

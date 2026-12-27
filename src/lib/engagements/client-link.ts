import crypto from 'node:crypto';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { exactIlike } from '@/lib/supabase/exact-ilike';

export type ClientLink = { ok: true; clientId: string } | { ok: false; error: string };

export interface LinkableEngagement {
  id: string;
  company_name: string;
  contact_name: string;
  contact_email: string;
}

const FAILED = 'The project is saved, but its client record could not be made. Open Clients and press "Link now".';

async function findClientId(email: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from('clients')
    .select('id')
    .ilike('contact_email', exactIlike(email))
    .not('is_fixture', 'is', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.id ?? null;
}

/**
 * Puts the engagement under the one client of its email address, and makes that client if there is none.
 * Capital letters do not count. The client's own access still comes from his confirmed sign-in address.
 */
export async function linkClientForEngagement(engagement: Readonly<LinkableEngagement>): Promise<ClientLink> {
  const email = engagement.contact_email.trim().toLowerCase();
  if (!email) return { ok: false, error: FAILED };
  try {
    let clientId = await findClientId(email);
    if (!clientId) {
      const { data, error } = await supabaseAdmin
        .from('clients')
        .insert({
          client_code: `CL-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
          legal_name: engagement.company_name,
          display_name: engagement.company_name,
          contact_name: engagement.contact_name,
          contact_email: email,
          status: 'active',
        })
        .select('id')
        .single();
      // 23505: somebody made the same client in the same moment. Theirs is used.
      if (error && error.code !== '23505') throw new Error(error.message);
      clientId = data?.id ?? (await findClientId(email));
    }
    if (!clientId) return { ok: false, error: FAILED };
    const { error } = await supabaseAdmin.from('client_engagements').update({ client_id: clientId }).eq('id', engagement.id);
    if (error) throw new Error(error.message);
    return { ok: true, clientId };
  } catch (error) {
    console.error('[client-link] not linked:', error instanceof Error ? error.message : error);
    return { ok: false, error: FAILED };
  }
}

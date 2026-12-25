import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";

export type CanonicalProject = {
  projectId: string | null;
  engagementId: string | null;
  engagementRef: string | null;
  clientId: string | null;
  title: string;
  status: string | null;
  contactEmail: string | null;
};

/** Resolve engagement + optional portal project into one identity. */
export async function resolveCanonicalByEngagementId(
  engagementId: string
): Promise<CanonicalProject | null> {
  const eng = await must(supabaseAdmin
    .from("client_engagements")
    .select("id, engagement_ref, client_id, project_title, company_name, status, contact_email")
    .eq("id", engagementId)
    .maybeSingle());
  if (!eng) return null;

  const proj = await must(supabaseAdmin
    .from("projects")
    .select("id, name, status")
    .eq("engagement_id", engagementId)
    .maybeSingle());

  return {
    projectId: proj?.id || null,
    engagementId: eng.id,
    engagementRef: eng.engagement_ref,
    clientId: eng.client_id,
    title: proj?.name || eng.project_title || eng.company_name || "Project",
    status: proj?.status || eng.status,
    contactEmail: eng.contact_email,
  };
}

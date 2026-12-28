import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaffPortal } from "@/lib/auth/staff-portal";
import { ProjectSteps } from "@/components/workspaces/ProjectSteps";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";

export const dynamic = "force-dynamic";

export default async function StaffProjectStepsPage({
  params,
}: {
  params: Promise<{ engagementId: string }> | { engagementId: string };
}) {
  const { engagementId } = await params;
  const ctx = await requireStaffPortal(`/staff/projects/${engagementId}/stages`);

  const assignment = await must(supabaseAdmin
    .from("staff_client_assignments")
    .select("id, assignment_role, can_view_technical_stages, status, expires_at")
    .eq("staff_user_id", ctx.userId)
    .eq("engagement_id", engagementId)
    .eq("status", "active")
    .maybeSingle());

  if (
    !assignment ||
    (assignment.expires_at && new Date(assignment.expires_at).getTime() <= Date.now())
  ) {
    notFound();
  }

  const eng = await must(supabaseAdmin
    .from("client_engagements")
    .select("id, engagement_ref, project_title, company_name, status, current_stage")
    .eq("id", engagementId)
    .maybeSingle());
  if (!eng) notFound();

  const stages = await must(supabaseAdmin
    .from("engagement_stages")
    .select("stage_key, status, ordinal")
    .eq("engagement_id", engagementId)
    .order("ordinal", { ascending: true }));

  return (
    <div className="space-y-5">
      <div>
        <Link
          href={`/staff/projects/${engagementId}`}
          className="text-xs font-medium text-teal-700 hover:underline"
        >
          ← Project
        </Link>
        <h1 className="mt-2 text-xl font-bold text-slate-900">The nine steps</h1>
        <p className="text-sm text-slate-600">
          {eng.project_title || eng.company_name} · {eng.engagement_ref}
        </p>
      </div>

      <ProjectSteps rows={(stages ?? []).map((s) => ({ key: s.stage_key, status: s.status }))} />
    </div>
  );
}

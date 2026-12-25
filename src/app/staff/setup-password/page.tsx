import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { PortalThemePill, PortalThemeRoot } from "@/components/portal-shell/PortalThemeSwitch";
import { ROLE_LABELS } from "@/config/roles";
import { activeGrants, describeGrants } from "@/lib/workspaces/activation";
import { StaffSetupPasswordForm } from "./SetupPasswordForm";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Activate your workspace | LIT Staff Portal",
};

export default async function StaffSetupPasswordPage() {
  const session = await getStaffSession();
  if (!session) {
    redirect("/login?next=/staff/setup-password");
  }

  const ws = await must(supabaseAdmin
    .from("staff_workspaces")
    .select("id, status, owner_user_id")
    .eq("owner_user_id", session.userId)
    .maybeSingle());

  if (!ws) {
    if (session.role === "super_admin") {
      redirect("/admin/command-center");
    }
    redirect("/login?reason=no-workspace");
  }

  // Already active → dashboard
  if (ws.status === "active") {
    redirect("/staff/dashboard");
  }

  if (!["pending_email_verification", "initial_password_change_required"].includes(ws.status)) {
    redirect("/login?reason=workspace-inactive");
  }

  const [person, grants] = await Promise.all([
    must(supabaseAdmin.from("staff_employees").select("full_name, job_title, department").eq("auth_user_id", session.userId).maybeSingle()),
    must(supabaseAdmin.from("staff_workspace_permissions").select("capability_id, revoked_at, expires_at").eq("workspace_id", ws.id)),
  ]);
  const facts = ([
    ["Name", person?.full_name],
    ["Position", person?.job_title],
    ["Department", person?.department],
    ["Role", ROLE_LABELS[session.role]],
    ["Email", session.email],
  ] as [string, string | null | undefined][]).filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <PortalThemeRoot className="min-h-screen bg-[var(--lit-cloud,#F7F9FC)] flex flex-col items-center justify-center px-4 py-12 text-[var(--lit-ink,#121826)]">
      <div className="mb-4 flex w-full max-w-md justify-end">
        <PortalThemePill />
      </div>
      <div className="w-full max-w-md rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-white,#FFFFFF)] p-6 shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--lit-text-muted,#52677C)]">
          LIT Staff Portal
        </p>
        <div className="mt-3">
          <StaffSetupPasswordForm workspaceId={ws.id} facts={facts} permissions={describeGrants(activeGrants(grants))} />
        </div>
      </div>
    </PortalThemeRoot>
  );
}

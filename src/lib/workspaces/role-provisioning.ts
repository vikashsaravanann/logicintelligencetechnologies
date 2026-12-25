import crypto from "crypto";
import { supabaseAdmin, isAdminClientConfigured } from "@/lib/supabase/admin";
import { COMPANY } from "@/config/company";
import { staffActivationLink } from "./activation";
import { MODULE_CAPABILITIES, type EmploymentType, type StaffSystemRole } from "./types";
import type { DigitalAgreementRecord } from "@/lib/agreements/db";
import { invalidateFilledRolesCache } from "@/lib/jobs/filled-roles";

export interface RoleProvisioningBlueprint {
  systemRole: StaffSystemRole;
  department: string;
  employmentType: EmploymentType;
  capabilities: string[];
}

const ALL_DEFAULT_CAPABILITIES_FOR = (role: StaffSystemRole): string[] =>
  MODULE_CAPABILITIES.filter((cap) => cap.defaultRoles.includes(role)).map((c) => c.id);

/**
 * Deterministic mapping from 24 hiring roles / agreement types to Staff Workspace RBAC.
 */
export function resolveProvisioningBlueprint(
  recipientRole: string,
  agreementType: string,
  agreementCategory: string
): RoleProvisioningBlueprint {
  const roleLower = recipientRole.toLowerCase();
  const typeLower = agreementType.toLowerCase();

  let employmentType: EmploymentType = "full_time";
  if (typeLower.includes("intern")) employmentType = "intern";
  else if (
    agreementCategory === "contractor_partner" ||
    typeLower.includes("contractor") ||
    typeLower.includes("consultant") ||
    typeLower.includes("commission") ||
    typeLower.includes("marketing")
  ) {
    employmentType = "contractor";
  }

  // Tier 1: Co-Founder & C-Suite
  if (
    typeLower === "co-founder-agreement" ||
    typeLower === "c-suite-employment-agreement" ||
    typeLower === "executive-loi-trial" ||
    /\b(co-founder|cto|coo|cfo|cmo|cro|cpo|ciso|chief)\b/i.test(roleLower)
  ) {
    return {
      systemRole: "admin",
      department: "Executive Management",
      employmentType,
      capabilities: ALL_DEFAULT_CAPABILITIES_FOR("admin"),
    };
  }

  // Tier 2: Directors & Heads
  if (/\b(director|head of|vp)\b/i.test(roleLower)) {
    let department = "Operations & Delivery";
    if (/engineering|ai|tech|architecture/i.test(roleLower)) department = "Engineering";
    else if (/design|ux|creative/i.test(roleLower)) department = "Design & Creative";
    else if (/growth|sales|revenue|marketing/i.test(roleLower)) department = "Sales & Growth";
    else if (/health/i.test(roleLower)) department = "Operations & Delivery";

    return {
      systemRole: "operations",
      department,
      employmentType,
      capabilities: ALL_DEFAULT_CAPABILITIES_FOR("operations"),
    };
  }

  // Tier 3: Managers & Leads
  if (/\b(manager|lead)\b/i.test(roleLower)) {
    let systemRole: StaffSystemRole = "operations";
    let department = "Operations & Delivery";
    if (/qa|security/i.test(roleLower)) {
      department = "QA & Security";
      systemRole = "developer";
    } else if (/client|success|support/i.test(roleLower)) {
      department = "Client Success";
      systemRole = "support";
    } else if (/engineering|tech/i.test(roleLower)) {
      department = "Engineering";
      systemRole = "operations";
    }

    return {
      systemRole,
      department,
      employmentType,
      capabilities: ALL_DEFAULT_CAPABILITIES_FOR(systemRole),
    };
  }

  // Tier 4: Engineering & Core Specialists
  if (/marketing|seo|social|growth|sales|business development/i.test(roleLower) || typeLower === "digital-marketing-handler") {
    return {
      systemRole: "operations",
      department: "Sales & Growth",
      employmentType,
      capabilities: ["tasks.manage", "leads.read", "documents.read", "messages.reply"],
    };
  }

  if (/support|helpdesk|onboarding specialist/i.test(roleLower)) {
    return {
      systemRole: "support",
      department: "Technical Support",
      employmentType,
      capabilities: ALL_DEFAULT_CAPABILITIES_FOR("support"),
    };
  }

  if (/design|ui|ux|creative/i.test(roleLower)) {
    return {
      systemRole: "developer",
      department: "Design & Creative",
      employmentType,
      capabilities: ALL_DEFAULT_CAPABILITIES_FOR("developer"),
    };
  }

  if (/qa|test|security/i.test(roleLower)) {
    return {
      systemRole: "developer",
      department: "QA & Security",
      employmentType,
      capabilities: ALL_DEFAULT_CAPABILITIES_FOR("developer"),
    };
  }

  return {
    systemRole: "developer",
    department: "Engineering",
    employmentType,
    capabilities: ALL_DEFAULT_CAPABILITIES_FOR("developer"),
  };
}

export interface AutoProvisionResult {
  provisioned: boolean;
  skippedReason?: string;
  userId?: string;
  workspaceId?: string;
  systemRole?: StaffSystemRole;
  department?: string;
  loginSetupLink?: string;
}

const NON_ONBOARDING_AGREEMENT_TYPES = new Set([
  "background-check-consent",
  "posh-acknowledgement",
  "code-of-conduct-coi",
  "subcontractor-dpa",
  "exit-settlement-release",
  "csc-technology-partner",
  "founder-ceo-agreement",
]);

/**
 * Creates a staff workspace when an internal/executive/staff/contractor Digital Agreement is signed.
 */
export async function autoProvisionStaffWorkspaceForAgreement(
  agreement: DigitalAgreementRecord
): Promise<AutoProvisionResult> {
  if (!isAdminClientConfigured()) {
    return { provisioned: false, skippedReason: "admin_client_unconfigured" };
  }

  if (agreement.agreement_category === "client_commercial") {
    return { provisioned: false, skippedReason: "client_commercial_agreement" };
  }

  // Supporting documents that never onboard anyone: a candidate's consent, policy
  // acknowledgements, a subcontractor's data terms, or a leaver's exit release.
  if (NON_ONBOARDING_AGREEMENT_TYPES.has(agreement.agreement_type)) {
    return { provisioned: false, skippedReason: "non_onboarding_agreement" };
  }

  const email = agreement.recipient_email.trim().toLowerCase();
  const fullName = agreement.signed_name || agreement.recipient_name;
  const jobTitle = agreement.signed_role || agreement.recipient_role;
  const blueprint = resolveProvisioningBlueprint(
    jobTitle,
    agreement.agreement_type,
    agreement.agreement_category
  );

  let authUserId = "";
  let createdUser = false;
  let previousRole: string | null = null;
  let staffRecordMade = false;
  const workspaceId = crypto.randomUUID();
  /** Stops at the first step that was not saved, so that a half-made account is never reported as ready. */
  const saved = (step: string, error: { message: string } | null) => {
    if (error) throw new Error(`${step}: ${error.message}`);
  };

  try {
    // Check if staff employee already exists
    const { data: existingEmp, error: empReadError } = await supabaseAdmin
      .from("staff_employees")
      .select("id, auth_user_id")
      .eq("email_normalized", email)
      .maybeSingle();
    saved("staff record lookup", empReadError);

    if (existingEmp?.auth_user_id) {
      await supabaseAdmin
        .from("digital_agreements")
        .update({ provisioned_staff_user_id: existingEmp.auth_user_id })
        .eq("id", agreement.id);

      return {
        provisioned: false,
        skippedReason: "already_provisioned",
        userId: existingEmp.auth_user_id,
        systemRole: blueprint.systemRole,
        department: blueprint.department,
      };
    }

    // Use the account that exists already, or create one. Its password is chosen on the activation page.
    const { data: existingProfile, error: profileReadError } = await supabaseAdmin
      .from("profiles")
      .select("id, role")
      .eq("email", email)
      .maybeSingle();
    saved("profile lookup", profileReadError);

    if (existingProfile?.id) {
      if (existingProfile.role === "super_admin") {
        return { provisioned: false, skippedReason: "super_admin_protected" };
      }
      authUserId = existingProfile.id;
      previousRole = existingProfile.role ?? "user";
    } else {
      const { data: createdAuth, error: authErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: `${crypto.randomBytes(20).toString("base64url")}!A1`,
        email_confirm: false,
        user_metadata: { full_name: fullName, department: blueprint.department, job_title: jobTitle },
      });
      if (authErr || !createdAuth.user) {
        console.error("[role-provisioning] auth.createUser failed:", authErr?.message);
        return { provisioned: false, skippedReason: "auth_create_failed" };
      }
      authUserId = createdAuth.user.id;
      createdUser = true;
    }

    saved("staff record", (await supabaseAdmin.from("staff_employees").insert({
      auth_user_id: authUserId,
      full_name: fullName,
      employee_code: null, // given by the founder in Staff Workspaces
      email_normalized: email,
      phone_e164: agreement.recipient_phone?.trim() ?? "",
      department: blueprint.department,
      job_title: jobTitle,
      employment_type: blueprint.employmentType,
      employment_status: "active",
    })).error);
    staffRecordMade = true;

    saved("workspace", (await supabaseAdmin.from("staff_workspaces").insert({
      id: workspaceId,
      owner_user_id: authUserId,
      name: `${fullName}'s Workspace`,
      status: "initial_password_change_required",
      role_snapshot: blueprint.systemRole,
    })).error);

    if (blueprint.capabilities.length > 0) {
      saved("permissions", (await supabaseAdmin.from("staff_workspace_permissions").insert(
        blueprint.capabilities.map((capId) => ({ workspace_id: workspaceId, capability_id: capId })),
      )).error);
    }

    // The role comes last: until everything else is saved the account has no staff access.
    saved("role", (await supabaseAdmin.from("profiles").upsert(
      { id: authUserId, email, full_name: fullName, role: blueprint.systemRole, updated_at: new Date().toISOString() },
      { onConflict: "id" },
    )).error);

    const { error: linkError } = await supabaseAdmin
      .from("digital_agreements")
      .update({ provisioned_staff_user_id: authUserId })
      .eq("id", agreement.id);
    if (linkError) console.error("[role-provisioning] agreement not linked to the staff account:", linkError.message);

    await invalidateFilledRolesCache();

    return {
      provisioned: true,
      userId: authUserId,
      workspaceId,
      systemRole: blueprint.systemRole,
      department: blueprint.department,
      loginSetupLink: (await staffActivationLink(email, COMPANY.websiteUrl)) ?? undefined,
    };
  } catch (err) {
    console.error("[role-provisioning] stopped and undone:", err);
    if (authUserId) {
      await supabaseAdmin.from("staff_workspace_permissions").delete().eq("workspace_id", workspaceId);
      await supabaseAdmin.from("staff_workspaces").delete().eq("id", workspaceId);
      if (staffRecordMade) await supabaseAdmin.from("staff_employees").delete().eq("auth_user_id", authUserId);
      if (createdUser) await supabaseAdmin.auth.admin.deleteUser(authUserId).catch(() => undefined);
      else if (previousRole) await supabaseAdmin.from("profiles").update({ role: previousRole }).eq("id", authUserId);
    }
    return { provisioned: false, skippedReason: "failed" };
  }
}

const SKIPPED: Record<string, string> = {
  client_commercial_agreement: "Not needed for a client agreement",
  non_onboarding_agreement: "Not needed for this agreement",
  already_provisioned: "This person already has a staff workspace",
  super_admin_protected: "This account already has full access",
};

/** What the founder reads in the email about a signed agreement. */
export function provisioningText(result: AutoProvisionResult): string {
  if (result.provisioned) return `Created (${result.department}, ${result.systemRole})`;
  return SKIPPED[result.skippedReason ?? ""] ?? "Could not be created. Please add this person in Admin, Staff Workspaces.";
}

import crypto from "crypto";
import { supabaseAdmin, isAdminClientConfigured } from "@/lib/supabase/admin";
import { redis } from "@/lib/ai/redis";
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
]);

/**
 * Idempotently provisions a Staff Workspace in Supabase + caches role metadata in Redis
 * when an internal/executive/staff/contractor Digital Agreement is signed.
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

  try {
    // Check if staff employee already exists
    const { data: existingEmp } = await supabaseAdmin
      .from("staff_employees")
      .select("id, auth_user_id")
      .eq("email_normalized", email)
      .maybeSingle();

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

    // Check existing profile or create Auth user
    const { data: existingProfile } = await supabaseAdmin
      .from("profiles")
      .select("id, role")
      .eq("email", email)
      .maybeSingle();

    let authUserId: string;
    if (existingProfile?.id) {
      if (existingProfile.role === "super_admin") {
        return { provisioned: false, skippedReason: "super_admin_protected" };
      }
      authUserId = existingProfile.id;
    } else {
      const randomPassword = `${crypto.randomBytes(20).toString("base64url")}!A1`;
      const { data: createdAuth, error: authErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: randomPassword,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          department: blueprint.department,
          job_title: jobTitle,
        },
      });
      if (authErr || !createdAuth.user) {
        console.error("[role-provisioning] auth.createUser failed:", authErr?.message);
        return { provisioned: false, skippedReason: "auth_create_failed" };
      }
      authUserId = createdAuth.user.id;
    }

    // Upsert profile
    await supabaseAdmin.from("profiles").upsert(
      {
        id: authUserId,
        email,
        full_name: fullName,
        role: blueprint.systemRole,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    // Insert staff_employees
    const empCode = `LIT-${Math.floor(1000 + Math.random() * 9000)}`;
    const phone = agreement.recipient_phone?.trim() || "+910000000000";
    await supabaseAdmin.from("staff_employees").insert({
      auth_user_id: authUserId,
      full_name: fullName,
      employee_code: empCode,
      email_normalized: email,
      phone_e164: phone,
      department: blueprint.department,
      job_title: jobTitle,
      employment_type: blueprint.employmentType,
      employment_status: "active",
    });

    // Insert staff_workspaces
    const workspaceId = crypto.randomUUID();
    await supabaseAdmin.from("staff_workspaces").insert({
      id: workspaceId,
      owner_user_id: authUserId,
      name: `${fullName}'s Workspace`,
      status: "active",
      role_snapshot: blueprint.systemRole,
    });

    // Insert permissions
    if (blueprint.capabilities.length > 0) {
      await supabaseAdmin.from("staff_workspace_permissions").insert(
        blueprint.capabilities.map((capId) => ({
          workspace_id: workspaceId,
          capability_id: capId,
        }))
      );
    }

    // Link agreement to provisioned staff user
    await supabaseAdmin
      .from("digital_agreements")
      .update({ provisioned_staff_user_id: authUserId })
      .eq("id", agreement.id);

    // Cache role & capability snapshot in Redis (24h TTL)
    if (redis) {
      try {
        await redis.set(
          `staff:ws:role:${authUserId}`,
          JSON.stringify({
            workspaceId,
            systemRole: blueprint.systemRole,
            department: blueprint.department,
            jobTitle,
            capabilities: blueprint.capabilities,
            provisionedAt: new Date().toISOString(),
          }),
          { ex: 86400 }
        );
      } catch (redisErr) {
        console.warn("[role-provisioning] Redis cache skipped:", redisErr);
      }
    }

    await invalidateFilledRolesCache();

    // Generate password recovery / first-time setup link
    let loginSetupLink: string | undefined;
    try {
      const { data: linkData } = await supabaseAdmin.auth.admin.generateLink({
        type: "recovery",
        email,
      });
      loginSetupLink = linkData?.properties?.action_link;
    } catch {
      loginSetupLink = undefined;
    }

    return {
      provisioned: true,
      userId: authUserId,
      workspaceId,
      systemRole: blueprint.systemRole,
      department: blueprint.department,
      loginSetupLink,
    };
  } catch (err) {
    console.error("[role-provisioning] Unexpected error:", err);
    return { provisioned: false, skippedReason: "unexpected_error" };
  }
}

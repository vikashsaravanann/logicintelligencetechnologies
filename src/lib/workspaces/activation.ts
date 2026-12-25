import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isConfirmLinkType } from "@/lib/auth/confirm-link";
import { MODULE_CAPABILITIES } from "./types";

export const STAFF_SETUP_PATH = "/staff/setup-password";

interface Grant {
  capability_id: string;
  revoked_at?: string | null;
  expires_at?: string | null;
}

/** The permissions that count today: not withdrawn and not expired. */
export function activeGrants(rows: Grant[] | null | undefined, now = Date.now()): string[] {
  return (rows ?? []).filter((r) => !r.revoked_at && (!r.expires_at || Date.parse(r.expires_at) > now)).map((r) => r.capability_id);
}

/** Permissions in words, for the activation page. */
export function describeGrants(ids: string[]): { label: string; description: string }[] {
  const seen = new Set<string>();
  return MODULE_CAPABILITIES.filter((c) => ids.includes(c.id) && !seen.has(c.description) && Boolean(seen.add(c.description))).map(({ label, description }) => ({ label, description }));
}

/**
 * The link in the invitation email. It opens our own page, which signs the person in when they press the button.
 * The link that Supabase returns itself puts the session behind a "#", which the server never sees, so it cannot be used here.
 */
export async function staffActivationLink(email: string, baseUrl: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
  const token = data?.properties?.hashed_token;
  const type = data?.properties?.verification_type;
  if (error || !token || !isConfirmLinkType(type)) {
    console.error("[staff-activation] link could not be made:", error?.message ?? "no token");
    return null;
  }
  return `${baseUrl.replace(/\/$/, "")}/auth/confirm?${new URLSearchParams({ token_hash: token, type, next: STAFF_SETUP_PATH })}`;
}

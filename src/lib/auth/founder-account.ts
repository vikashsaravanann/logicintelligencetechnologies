/**
 * Some things are reserved for one account, whatever role another account has: exporting data,
 * giving or withdrawing access, and changing roles. The same rule applies on the CSC website.
 */
export const FOUNDER_ACCOUNT_EMAIL = "createwithvikash@gmail.com";
export const FOUNDER_ONLY_MESSAGE = "Only Vikash Saravanan, Founder & CEO of Logic Intelligence Technologies, can do this.";

export function isFounderAccount(session: { role?: string | null; email?: string | null } | null | undefined): boolean {
  return session?.role === "super_admin" && session.email?.trim().toLowerCase() === FOUNDER_ACCOUNT_EMAIL;
}

/** The kinds of one-time email links that /auth/confirm accepts. */
export const CONFIRM_LINK_TYPES = ["magiclink", "signup", "invite", "recovery", "email"] as const;
export type ConfirmLinkType = (typeof CONFIRM_LINK_TYPES)[number];

export function isConfirmLinkType(value: unknown): value is ConfirmLinkType {
  return typeof value === "string" && (CONFIRM_LINK_TYPES as readonly string[]).includes(value);
}

export const isTokenHash = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_-]{20,200}$/.test(value);

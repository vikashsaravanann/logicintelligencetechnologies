/** Who may sign a digital agreement, and whether every clause was accepted. Pure helpers. */

export type SignerGate = "sign_in" | "wrong_account" | "ok";

const norm = (e: string | null | undefined) => (e ?? "").trim().toLowerCase();

/** Only the recipient, signed in with the exact email the agreement was sent to, may sign. */
export function signerGate(currentUserEmail: string | null | undefined, recipientEmail: string): SignerGate {
  const me = norm(currentUserEmail);
  if (!me) return "sign_in";
  return me === norm(recipientEmail) ? "ok" : "wrong_account";
}

/** Clause ids that the signer has not accepted yet (in agreement order). */
export function missingClauseAcceptances(clauseIds: ReadonlyArray<string>, accepted: ReadonlyArray<string>): string[] {
  const got = new Set(accepted);
  return clauseIds.filter((id) => !got.has(id));
}

/** Stable id for a clause, matching the id used when the agreement hash is computed. */
export function clauseKey(c: { id?: string }, idx: number): string {
  return c.id || `clause-${idx + 1}`;
}

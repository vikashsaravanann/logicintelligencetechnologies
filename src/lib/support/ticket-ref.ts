import { randomInt } from "node:crypto";

const LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** A support ticket number such as TKT-2026-7KQ4XB (about a thousand million possibilities a year). */
export function newTicketRef(now = new Date()): string {
  let code = "";
  for (let i = 0; i < 6; i++) code += LETTERS[randomInt(LETTERS.length)];
  return `TKT-${now.getFullYear()}-${code}`;
}

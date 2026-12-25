import type { AgreementClauseSection } from "./agreement-catalog";

/** The points of a section, each with its number. Points without a number of their own get one: 3.1, 3.2 and so on. */
export function clauseItems(clause: Pick<AgreementClauseSection, "number" | "bullets">): string[] {
  const section = clause.number.replace(/\D+$/, "");
  return (clause.bullets ?? []).map((item, i) => (/^\d+(\.\d+)+\s/.test(item) ? item : `${section}.${i + 1} ${item}`));
}

/** A table stands directly below an introduction that ends with a colon, and otherwise below the points. */
export function tableFirst(clause: Pick<AgreementClauseSection, "body">): boolean {
  return clause.body.trimEnd().endsWith(":");
}

/** "03" is shown as "3". */
export function sectionNumber(clause: Pick<AgreementClauseSection, "number">): string {
  return clause.number.replace(/^0+(?=\d)/, "");
}

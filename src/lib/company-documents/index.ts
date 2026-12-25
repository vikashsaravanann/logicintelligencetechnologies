import "server-only";
import { brandBookPdf } from "./brand-book";
import { consentPdf } from "./consent";
import { declarationPdf } from "./declaration";
import { profilePdf } from "./profile";
import type { CompanyDocumentKind, DocumentInput } from "./types";

export function makeCompanyDocument(kind: CompanyDocumentKind, input: DocumentInput = {}, today = new Date()): Promise<Buffer> {
  if (kind === "declaration") return declarationPdf(input, today);
  if (kind === "consent") return consentPdf(input, today);
  if (kind === "brand") return brandBookPdf(today);
  return profilePdf(today);
}

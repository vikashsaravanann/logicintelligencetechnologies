import "server-only";
import fs from "fs";
import path from "path";

/** The only gated PDF the site still serves: the 50-point website development checklist. */
export const CHECKLIST_PDF_FILENAME = "website-development-checklist.pdf";
export const CHECKLIST_PDF_SLUG = "website-development-checklist";

export function resolveChecklistPdfPath(): string | null {
  const candidate = path.join(/*turbopackIgnore: true*/ process.cwd(), "private/checklist", CHECKLIST_PDF_FILENAME);
  return fs.existsSync(candidate) ? candidate : null;
}

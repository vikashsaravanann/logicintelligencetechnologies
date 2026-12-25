/** Stored files named in one message, limited to the person's own chat folder (never project files). */
export function chatFilePaths(userId: string, attachments: unknown): string[] {
  if (!Array.isArray(attachments)) return [];
  return attachments
    .map((a) => (a && typeof a === "object" ? (a as { path?: unknown }).path : null))
    .filter((p): p is string => typeof p === "string" && p.startsWith(`${userId}/`) && !p.startsWith(`${userId}/projects/`) && !p.includes(".."));
}

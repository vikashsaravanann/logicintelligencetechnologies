/** Masks personal details (emails, phone/ID numbers, keys) before text leaves the account. */
export function scrub(text: string): string {
  return text
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/\b(?:lsi_live_|lit_sk_|sk-|gsk_|AIza)[A-Za-z0-9_-]{10,}\b/g, "[secret]")
    .replace(/(?:\+?\d[\s-]?){10,16}/g, "[number]")
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/g, "[pan]");
}

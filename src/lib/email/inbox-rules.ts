/** Pure rules for answering the hello@ inbox automatically. */

export type InboundEmailMeta = { from: string; subject: string; headers: Readonly<Record<string, string | undefined>> };

const BOT_SENDER = /^(no-?reply|do-?not-?reply|mailer-daemon|postmaster|bounce[s]?|notifications?|alerts?|news(letter)?|marketing|billing-noreply)\b/i;
const AUTO_SUBJECT = /^(auto(matic)?(\s+reply)?:|out of (the )?office|delivery status notification|undeliver(ed|able)|mail delivery failed|returned mail)/i;
const OWN_DOMAIN = /@logicintelligencetechnologies\.in$/i;

export function shouldAutoReply(m: InboundEmailMeta): boolean {
  const from = m.from.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(from)) return false;
  if (OWN_DOMAIN.test(from) || BOT_SENDER.test(from)) return false;
  const h = (k: string) => (m.headers[k] ?? "").toLowerCase();
  if (h("auto-submitted") && h("auto-submitted") !== "no") return false;
  if (h("list-unsubscribe") || h("list-id")) return false;
  if (/^(bulk|list|junk)$/.test(h("precedence"))) return false;
  if (h("x-autoreply") || h("x-autorespond")) return false;
  return !AUTO_SUBJECT.test(m.subject.trim());
}

export function replySubject(subject: string): string {
  const s = subject.trim();
  if (!s) return "Re: Your message to Logic Intelligence Technologies";
  return /^re:/i.test(s) ? s : `Re: ${s}`;
}

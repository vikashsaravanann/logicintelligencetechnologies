/**
 * Finds links to casinos, betting sites and pill shops in the source code of a
 * page. Hacked websites usually carry them where visitors do not look.
 *
 * Pure text work: it runs in the visitor's browser and sends nothing anywhere.
 */
export interface ForeignLink {
  /** Host name without www, or "this website" for a page on the site itself. */
  host: string;
  /** Visible text of the link, shortened. */
  text: string;
}

const MAX_INPUT = 6_000_000;
const MAX_RESULTS = 60;
const LINK = /<a\b[^<>]{0,2000}?\bhref\s*=\s*(?:"([^"]{1,2000})"|'([^']{1,2000})'|([^\s"'<>]{1,2000}))[^<>]{0,2000}>([^<]{0,300})/gi;

const BAD =
  /casino|kasino|cazino|kasyno|1x-?bet|1win|mostbet|pin-?up-?(?:bet|casino)|vavada|melbet|parimatch|sbobet|bc-?game|gacor|togel|\bjudi\b|poker|roulette|gambl|sportsbook|bookmaker|chicken-?road|bitstarz|betsson|jackpot|viagra|\bcialis\b|kamagra|levitra|\bslots?\b.{0,20}\b(?:online|casino|machine)|\bonline\b.{0,12}\bslots?\b|\bbet(?:s|ting|win|way|365)?\b|nh[aà] c[aá]i/i;
const FINE = /alphabet|elizabet|between|better|tibet|sherbet|specialist/i;

const decode = (s: string) => s.replace(/&amp;/gi, "&").replace(/&#0?39;|&rsquo;/gi, "'").replace(/&quot;/gi, '"').replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();

export function findForeignLinks(html: string): { checked: number; links: ForeignLink[] } {
  const links: ForeignLink[] = [];
  const seen = new Set<string>();
  let checked = 0;
  for (const m of html.slice(0, MAX_INPUT).matchAll(LINK)) {
    checked += 1;
    const href = decode(m[1] ?? m[2] ?? m[3] ?? "");
    const text = decode(m[4] ?? "");
    let host = "this website";
    let target = href;
    if (/^(?:https?:)?\/\//i.test(href)) {
      try {
        const u = new URL(href.startsWith("//") ? `https:${href}` : href);
        host = u.hostname.replace(/^www\./, "");
        target = `${host}${u.pathname}`;
      } catch {
        continue;
      }
    }
    const words = `${target.replace(/[-_./]+/g, " ")} ${target} ${text}`;
    if (!BAD.test(words) || (FINE.test(words) && !BAD.test(words.replace(new RegExp(FINE.source, "gi"), " ")))) continue;
    const key = `${host}|${text}|${host === "this website" ? href : ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    links.push({ host, text: text.slice(0, 80) });
    if (links.length >= MAX_RESULTS) break;
  }
  return { checked, links };
}

import { Resolver } from "node:dns/promises";

/**
 * Do protective name servers block our own domain? They answer a blocked name with the address of a warning page.
 * Then many offices cannot open the website, and letters from the domain land in spam. (Found on 27 December 2026.)
 */
export const OUR_DOMAIN = "www.logicintelligencetechnologies.in";
const FILTERS: ReadonlyArray<{ name: string; server: string; blocked: RegExp }> = [
  { name: "OpenDNS (Cisco)", server: "208.67.222.222", blocked: /^146\.112\.61\.(10[4-9]|110)$/ },
  { name: "Cloudflare for Families", server: "1.1.1.2", blocked: /^0\.0\.0\.0$/ },
  { name: "Control D", server: "76.76.2.1", blocked: /^0\.0\.0\.0$/ },
];

export type Lookup = (server: string, name: string) => Promise<string[]>;
const ask: Lookup = async (server, name) => {
  const resolver = new Resolver({ timeout: 1500, tries: 2 });
  resolver.setServers([server]);
  return resolver.resolve4(name);
};

/** Spamhaus decides for most mail servers whether letters land in spam. It answers 127.0.1.x for a listed name and nothing for a clean one. */
export async function listedAtSpamhaus(domain = OUR_DOMAIN.replace(/^www\./, ""), lookup: Lookup = ask): Promise<boolean> {
  // Asked at the name servers of Cloudflare: Spamhaus refuses questions that come through the large open ones with 127.255.255.x.
  const answers = await lookup("1.1.1.1", `${domain}.dbl.spamhaus.org`).catch((): string[] => []);
  return answers.some((a) => /^127\.0\.1\.\d+$/.test(a));
}

/** The filters that block us. A filter that does not answer is left out: no answer is not a block. */
export async function blockedBy(domain = OUR_DOMAIN, lookup: Lookup = ask): Promise<string[]> {
  const answers = await Promise.all(FILTERS.map(async (f) => {
    const addresses = await lookup(f.server, domain).catch((): string[] => []);
    return addresses.some((a) => f.blocked.test(a)) ? f.name : null;
  }));
  return answers.filter((name): name is string => name !== null);
}

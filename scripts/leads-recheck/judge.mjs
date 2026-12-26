// Decides from what a page showed whether its fault is still there. No network here, so that it can be tested.
// Careful on purpose: "Repaired" only when the page really opened and the fault is gone. Every doubt is "Not clear".

const BLOCKED = /just a moment|attention required|access denied|are you a robot|captcha|checking your browser|verify (that )?you are human|security check|ddos protection|request unsuccessful|found this site dangerous|site has been blocked/i;
const BETTING = /casino|slot|gacor|togel|judi|poker|betting|gamstop|toto|jitu|lottery|m88|1win|mahjong|kasino|porn|xxx|escort/i;
const NOTICE = /under construction|coming soon|launching soon|under maintenance|website is being|new website/i;
/** Faults that stand at a place in the page: a link, an address, a text, a picture. */
export const PLACES = /^(tel_|mail_|wa_|form_vendor$|lorem$|text$|moji$|broken$|spam$|flash$)/;
export const LINKS = /^(nav404|nav500|email_as_page)$/;

const say = (state, note = "") => ({ state, note });
const still = (note) => say("Still there", note);
const gone = (note) => say("Repaired", note);
const unclear = (note) => say("Not clear", note);
const closed = (note) => say("Does not open", note);
const has = (text, part, length = 40) => !!part && (text ?? "").toLowerCase().includes(String(part).slice(0, length).toLowerCase());

/** probe: the fault as it was found. p: what the browser saw now. */
export function judge(probe, p) {
  const k = probe.k;
  if (p.refused) return unclear("The website does not want programs, so only a person can look.");
  if (k.startsWith("cert_")) {
    if (p.cert === "warning") return still("The browser still shows the warning.");
    if (p.cert === "fine") return gone("The page opens without a warning now.");
    return p.error ? closed("The website did not open, twice.") : unclear("The secure address did not answer.");
  }
  if (p.error) return k === "noopen" || (k === "down" && p.error !== "name") ? still("The website still does not open.") : closed(p.error === "name" ? "The web address does not exist any more." : "The website did not open, twice.");
  const words = `${p.title ?? ""} ${p.desc ?? ""} ${p.text ?? ""}`;
  if (BLOCKED.test(`${p.title ?? ""} ${(p.text ?? "").slice(0, 300)}`) || [401, 403, 429].includes(p.status)) return unclear("The website asked for a robot check, so only a person can look.");

  if (k === "http404") return p.status === 404 || /\b404\b|not be found/i.test((p.text ?? "").slice(0, 200)) ? still("The home page still shows the error.") : p.status < 400 ? gone("The home page opens now.") : unclear("The home page shows another error.");
  if (k === "down") {
    if (p.status >= 500 || has(words, probe.text) || p.textLen < 300) return still("The page still shows only an error.");
    return p.status < 400 && p.textLen >= 1500 ? gone("The page opens now.") : unclear("The page shows something else now.");
  }
  if (k === "noopen") return p.status < 400 && p.textLen >= 300 ? gone("The address opens now.") : unclear("The address shows something else now.");
  if (k === "taken") return BETTING.test(words) ? still("The address still belongs to somebody else.") : unclear("The address shows something else now.");
  // A page "under construction" is often sent with the code 503.
  if (k === "building" && (has(words, probe.text) || NOTICE.test(words.slice(0, 1200)))) return still("Still only a notice.");
  if (p.status >= 400) return closed("The website shows an error page.");
  if (k === "building") return p.textLen >= 800 ? gone("There is a real page now.") : unclear("The page shows something else now.");
  if (k === "only_http" || k === "noredirect") return p.final.startsWith("http://") ? still("The page still opens without a secure connection.") : gone("Visitors come to the secure address now.");
  if (p.textLen < 60 && !["nomobile", "unstyled", "wide"].includes(k)) return unclear("The page was almost empty.");
  if (k === "noindex") return /noindex/i.test(`${p.robots ?? ""} ${p.header ?? ""}`) ? still("The line for Google is still in the page.") : gone("The line for Google is gone.");
  if (k === "nomobile") return p.viewport ? gone("The page fits a phone now.") : p.width > 700 ? still("The page is still made for a computer.") : unclear("The width of the page was not clear.");
  if (k === "wide") return p.width > 404 ? still("The page is still wider than a phone.") : gone("The page fits a phone now.");
  if (k === "old_wp") return has(p.gen, probe.text) ? still("The old system is still running.") : /wordpress \d/i.test(p.gen ?? "") ? gone("The system was updated.") : unclear("The page does not name its system any more.");
  if (k === "title") return (p.title ?? "").trim().toLowerCase() === (probe.text ?? "").trim().toLowerCase() ? still("The title is still the same.") : gone("The title was changed.");
  if (k === "tpl" || k === "desc_sample") return has(`${p.desc ?? ""} ${p.title ?? ""}`, probe.text, 30) ? still("The sample text is still there.") : gone("The sample text is gone.");
  if (k === "nodesc") return p.desc ? gone("There is a description now.") : still("There is still no description.");
  if (k === "unstyled") return p.sheets > 0 || /^skip to content/i.test(p.text ?? "") ? still("The page still appears without its design.") : gone("The page has its design again.");
  if (k === "slow") return p.lcp > 4000 ? still(`The main content needed ${Math.round(p.lcp / 1000)} seconds.`) : p.lcp > 0 && p.lcp <= 2500 ? gone("The page is fast now.") : unclear("The speed was between good and poor.");
  if (k === "demo_address") return p.sameHost ? still("The page still opens at the test address.") : gone("The page has its own address now.");
  if (LINKS.test(k)) {
    const bad = (p.codes ?? []).filter((c) => c === 403 || c === 404 || c === 410 || c >= 500).length; // the home page itself opened, so 403 is a real fault
    if (bad && p.places > 0) return still(`${bad} of the links still ${bad === 1 ? "opens" : "open"} an error.`);
    if (!p.places) return gone("The broken links are gone from the page.");
    return (p.codes ?? []).length && p.codes.every((c) => c >= 200 && c < 400) ? gone("The links open now.") : unclear("The links gave no clear answer.");
  }
  if (PLACES.test(k)) {
    if (p.places > 0) return still("Found again at the same place.");
    return p.complete ? gone("Not found any more.") : unclear("Not every page could be opened.");
  }
  return unclear("This kind of fault needs a person.");
}

/** Does robots.txt close the whole website for programs? */
export function closedForPrograms(robots, name = "lit-site-check") {
  let groups = [], current = null, open = false;
  for (const raw of (robots ?? "").split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim(), i = line.indexOf(":");
    if (i < 1) continue;
    const field = line.slice(0, i).trim().toLowerCase(), value = line.slice(i + 1).trim();
    if (field === "user-agent") {
      if (!open) { current = { agents: [], rules: [] }; groups.push(current); open = true; }
      current.agents.push(value.toLowerCase());
    } else if (current && (field === "disallow" || field === "allow")) { open = false; current.rules.push([field, value]); }
    else open = false;
  }
  const mine = groups.filter((g) => g.agents.some((a) => a !== "*" && a && name.includes(a)));
  const rules = (mine.length ? mine : groups.filter((g) => g.agents.includes("*"))).flatMap((g) => g.rules);
  return rules.some(([f, v]) => f === "disallow" && (v === "/" || v === "/*")) && !rules.some(([f, v]) => f === "allow" && (v === "/" || v === ""));
}

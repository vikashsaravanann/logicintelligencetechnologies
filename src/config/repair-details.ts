/**
 * What we do for each kind of fault, step by step, and how long it typically takes. The order page, the quotation
 * as a PDF, the chat and the emails read this file. Only steps that we really do: every line is a promise.
 */
const COPY = "First we save a full copy of your website, so that nothing can get lost.";
const PROOF = "You get a picture from before and after.";
const TEST = "We test everything on a phone and on a computer.";

const LINK = ["We look for the wrong link on every page: at the top, in the menu, in the buttons, at the bottom and on the contact page.", "We put in the correct number or address. You confirm it to us before.", "We tap every button on a phone and on a computer, until each one reaches you.", PROOF];
const MAIL = ["We find out why mail to the address on your website comes back.", "We put an address that works on every page. You confirm it to us before.", "We send a real test mail, and you see it in your mailbox.", PROOF];
const FORM = ["We connect the form with your mailbox, or the button with your WhatsApp.", "We add protection against spam.", "We send a real test enquiry, and you see that it arrives.", PROOF];
const CERTIFICATE = ["We find out why browsers warn your visitors.", "We set up a valid certificate that renews itself.", "Every visitor comes to the secure address, with and without www.", "We test it in several browsers, on a phone and on a computer."];
const GOOGLE = ["We remove the line that asks Google to leave out your website.", "We set up Google Search Console and a site map for you.", "We ask Google to visit your website again.", "You get access to Search Console and see the result yourself. Google decides when your pages appear."];
const TEXTS = ["We look for every sample text, missing title and missing description.", "We write the texts with the facts about your business. You check them before they go online.", "We set the title and the description that Google shows.", TEST];
const LINKS = ["We open every page and note each link and each picture that does not work.", "We repair them, or lead the old address to the right page.", "We check the whole menu again on a phone and on a computer.", "You get the list of everything that we repaired."];
const LAYOUT = [COPY, "We repair the design, so that every page fits the screen.", "We test the pages on five sizes, from a small phone to a large screen.", PROOF];
const SPEED = ["We measure how long your page takes on a phone.", "We make pictures and videos small, without a visible difference.", "We load first what your visitors see first.", "We measure again, and you get both numbers."];
const WORDPRESS = [COPY, "We update WordPress, the design and all plugins, one after the other.", "We test every page, the form and the links.", "If something does not work after the update, we go back to the copy and solve it first."];
const CLEAN = [COPY, "We remove the foreign links and the program that puts them there.", "We update everything and set new passwords.", "We check the result page by page and ask Google to look at your website again."];
const DOWN = ["We find out why your website does not open: the address, the hosting, the certificate or the program.", "We bring it back online, with hosting and a certificate that renews itself.", "We test every page on a phone and on a computer.", "We tell you the cause, and how to avoid it in the future."];

const STEPS: Record<string, readonly string[]> = {
  broken: LINKS, nav404: LINKS, http404: LINKS, cert_expired: CERTIFICATE, cert_name: CERTIFICATE, cert_self: CERTIFICATE, only_http: CERTIFICATE, lorem: TEXTS, desc_sample: TEXTS, nodesc: TEXTS, text: TEXTS, title: TEXTS, tpl: TEXTS,
  down: DOWN, email_as_page: LINK, mail_broken: LINK, mail_other: LINK, mail_sample: LINK, mail_text: LINK, tel_country: LINK, tel_length: LINK, tel_other: LINK, tel_sample: LINK, tel_second: LINK, wa_broken: LINK, mail_dead: MAIL,
  form_vendor: FORM, noindex: GOOGLE, old_wp: WORDPRESS, slow: SPEED, spam: CLEAN, unstyled: LAYOUT, wide: LAYOUT,
  // the faults of the price list, as customers choose them in our form
  "contact-link": LINK, "email-address": MAIL, "shared-links": LINKS, "sample-text": TEXTS, "broken-links": LINKS, "contact-form": FORM, "security-warning": CERTIFICATE, "not-on-google": GOOGLE,
  "phone-layout": LAYOUT, "slow-page": SPEED, "old-wordpress": WORDPRESS, "website-down": DOWN, "casino-links": CLEAN,
};
export const repairSteps = (faultKey: string | null | undefined): string[] => [...(STEPS[faultKey ?? ""] ?? [COPY, "We repair the fault and check the pages around it.", TEST, PROOF])];

/** "3 hours" → 3. Null: the time is agreed with the customer. */
export function plannedHours(duration: string | null | undefined): number | null {
  const hours = Number(/^(\d{1,2}) hours?$/i.exec((duration ?? "").trim())?.[1] ?? 0);
  return hours >= 1 && hours <= 40 ? hours : null;
}
/** "1 hour" → "Typically 1 to 2 hours". A little more than planned, so that nobody waits longer than we said. */
export function typicalTime(duration: string | null | undefined, more = 0): string {
  const planned = plannedHours(duration), hours = planned ? planned + more : 0;
  if (!hours) return "We agree on the day with you before we start";
  if (hours <= 3) return `Typically ${hours} to ${hours + 1} hours`;
  if (hours <= 6) return `Typically ${hours} to ${hours + 2} hours`;
  return hours <= 8 ? "Typically 1 to 2 working days" : "Typically 2 to 3 working days";
}
/** Faults that only a new website solves: these get a project quotation with an agreement, not a repair. */
export function newWebsiteOf(work: string | null | undefined): "business-website" | "digital-launch-pack" | null {
  return /^Business Website\b/i.test(work ?? "") ? "business-website" : /^Digital Launch Pack\b/i.test(work ?? "") ? "digital-launch-pack" : null;
}

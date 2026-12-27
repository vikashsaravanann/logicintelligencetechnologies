/**
 * WEBSITE REPAIR, FROM THE FIRST QUESTION TO THE LAST STEP (single source of truth).
 *
 * What we ask before the price, how a customer gives us access for his hosting company, how we work there, how long
 * it takes, and how he takes the access back. The form on the repair page, the order page, the chat, the emails, the
 * quotation as a PDF and the lead page in Admin read this file.
 *
 * One rule stands above all: we never ask for a password. The customer invites us, and he can take the access back.
 */
import { COMPANY } from "./company";

/** The customer invites this address and this GitHub account. */
export const INVITE_EMAIL = COMPANY.email;
export const INVITE_GITHUB = "vikashsaravanann";

export const BUILT = {
  wordpress: "WordPress",
  code: "Own code (HTML, PHP, React, Next.js)",
  shopify: "Shopify",
  wix: "Wix",
  builder: "Another website builder",
  unknown: "I do not know",
} as const;
export const HOST = {
  cloudflare: "Cloudflare",
  vercel: "Vercel",
  netlify: "Netlify",
  hostinger: "Hostinger",
  godaddy: "GoDaddy",
  cpanel: "Another company with cPanel",
  wordpress: "A WordPress hosting company",
  aws: "Amazon (AWS)",
  firebase: "Firebase (Google)",
  other: "Another company",
  unknown: "I do not know",
} as const;
export const CODE = {
  github: "GitHub",
  gitlab: "GitLab",
  bitbucket: "Bitbucket",
  folder: "Only a folder or a ZIP file",
  none: "There are no files, we use a website builder",
  unknown: "I do not know",
} as const;
export const DOMAIN = {
  me: "I can change it myself",
  helper: "Another person or company",
  unknown: "I do not know",
} as const;

export type Built = keyof typeof BUILT;
export type Host = keyof typeof HOST;
export type Code = keyof typeof CODE;
export type Domain = keyof typeof DOMAIN;

export interface Intake {
  url?: string;
  /** Slug from the price list, or "other". */
  problem?: string;
  what?: string;
  steps?: string;
  since?: string;
  error?: string;
  /** Pictures and short recordings in our private folder. */
  files?: string[];
  built?: Built;
  host?: Host;
  code?: Code;
  domain?: Domain;
  needBy?: string;
  approver?: string;
  /** Two letters. Outside India the price is in dollars. */
  country?: string;
}

/** The customer ticks this before we get any access. */
export const CONSENT = "I authorise Logic Intelligence Technologies to access my website code, hosting and related accounts only to diagnose and fix the reported issue.";
/** Days after the repair in which the same fault is repaired again without a new invoice. */
export const SUPPORT_DAYS = 7;
/** Shown before every payment and every start, on the page and in the quotation. */
export const REPAIR_TERMS: ReadonlyArray<{ title: string; text: string }> = [
  { title: "Not repaired, not paid", text: "If we cannot repair the fault, you pay nothing for it. A part that you have paid already comes back to you in full." },
  { title: "No surprise in the price", text: "If the work is bigger than planned, we stop and ask you first. You decide." },
  { title: `${SUPPORT_DAYS} days of support are included`, text: `If the same fault comes back within ${SUPPORT_DAYS} days after the repair, we repair it again without a new invoice.` },
  { title: "Your data stays with you", text: "We do not share or reuse your code, your data or your logins. After your OK we ask you to take our access back, step by step." },
];

interface Way {
  /** How the customer lets us in. Short steps for somebody who is not technical. */
  invite: readonly string[];
  /** The part of the dashboard that is enough for the work. */
  role?: string;
  /** How he takes the access back. */
  remove: readonly string[];
  /** For us: how we save the old state, work, put it online and go back. */
  work: readonly string[];
}

const MAIL = INVITE_EMAIL;
/** Read on the official help pages on 27 December 2026. GoDaddy could not be opened by a program: check it by eye once. */
const HOSTING: Record<Exclude<Host, "unknown" | "other">, Way> = {
  cloudflare: {
    invite: ["Open dash.cloudflare.com, choose your account and open “Members”.", `Press “Invite members” and write ${MAIL}.`, "Under “Add permission policies” choose the role below, then press “Create policy”.", "Press “Invite members”."],
    role: "Workers Platform Admin. Cloudflare has no smaller role for one project, so please take it back after the repair.",
    remove: ["Open “Members”.", `Press the three dots next to ${MAIL} and choose “Remove member”.`],
    work: ["Note the deployment that is live now: Workers & Pages › project › Deployments. The files cannot be downloaded there, so ask for the folder.", "Preview first: npx wrangler pages deploy <folder> --project-name <name> --branch=fix. After the OK the same command without --branch puts it live. With Git: a branch, then merge.", "Way back: Deployments › All deployments › three dots › Rollback to this deployment."],
  },
  vercel: {
    invite: ["Open vercel.com and choose your team.", "Open “Settings”, then “Members”.", `Write ${MAIL}, choose the role below and press “Invite”.`, "You are on the Hobby plan? It has no members. Then skip this: we send you the repair as a “pull request”, and you press “Merge”."],
    role: "Developer.",
    remove: ["Open “Settings”, then “Members”.", "Press the three dots next to our name and choose “Remove from Team”."],
    work: ["Note the deployment that is live now (project › Deployments).", "Work on a branch and send the preview address. On Hobby only commits of the owner are deployed from a private repository: the customer merges our pull request with “Create a merge commit”.", "Way back: project › Instant Rollback. On Hobby only to the version directly before."],
  },
  netlify: {
    invite: ["Open app.netlify.com and choose your team.", "Open “Team settings”, then “Members”, and press “Add members”.", `Write ${MAIL}, choose the role below and confirm.`, "Your plan has no place for a member? Then skip this: we send you the finished folder, and you drag it to “Deploys”."],
    role: "Developer, for this one project if your plan offers it.",
    remove: ["Open “Team settings”, then “Members”.", "Press “Options” next to our name and choose “Remove from team”."],
    work: ["Open the live deploy and press Download: this ZIP is the copy. Old deploys are deleted after 30 days.", "Test with a preview; every deploy to the live website uses up credits of the customer. By hand: drag the finished folder (dist, build, public) to Deploys.", "Way back: Deploys › an earlier deploy › Publish deploy."],
  },
  hostinger: {
    invite: ["Open hpanel.hostinger.com, click your profile picture and choose “Account Sharing”.", `Press “Give Access”, write ${MAIL} and choose “Collaborator”.`, "Choose “Specific services” and tick only this website.", "Press “Give Access” and enter the code that Hostinger sends you."],
    role: "Collaborator. This role cannot buy anything.",
    remove: ["Open “Account Sharing”.", "Press the three dots next to our name and choose “Remove access”."],
    work: ["Copy first: Files › Backups › Restore and download (files and database). Backups are kept for 7 days.", "Test on a subdomain. Upload the ZIP with the File Manager, then right click › Extract, and delete the ZIP.", "Way back: Files › Backups › Restore and download › the date › Restore."],
  },
  godaddy: {
    invite: ["Sign in at godaddy.com and open “Account settings”, then “Delegate access”.", "Below “People who can access my account” press “Invite to access”.", `Write our name and ${MAIL}, choose the level below and press “Invite”.`],
    role: "Products & Domains. It does not show your cards.",
    remove: ["Open “Delegate access” again.", "Choose our name and remove the access."],
    work: ["Copy first in the control panel of the hosting (cPanel › Backup, or the backups of Managed WordPress).", "Test on a copy, then upload with the File Manager.", "Way back: restore the copy."],
  },
  cpanel: {
    invite: ["Open cPanel, choose “User Manager” and press “Add User”.", `Write our name, a user name, and ${MAIL} as the contact email.`, "Choose “The user will set the account password”.", "Switch on “FTP”, choose only the folder of the website, and press “Create”.", "There is no “User Manager”? Ask your hosting company to invite us."],
    role: "FTP for the folder of the website, nothing else.",
    remove: ["Open “User Manager”.", "Press “Delete” next to the user that you made for us."],
    work: ["This login opens only the files. The customer downloads the database himself: cPanel › Backup › partial backups, home directory and database.", "Download the whole folder first. Upload the change by FTP, or the customer uploads our ZIP: File Manager › Upload › Extract. Look at the hidden files too (.htaccess).", "Way back: upload our copy again. A full backup can only be restored by the hosting company."],
  },
  wordpress: {
    invite: ["Open the dashboard of your hosting company and look for “Users”, “Team” or “Collaborators”.", `At WordPress.com: “Users”, then “Team”, then “Add a team member”. Write ${MAIL} and choose “Administrator”.`, "You do not find it? The user in WordPress alone is often enough. We tell you if we need more."],
    remove: ["Open the same place at your hosting company and remove our name."],
    work: ["Copy first at the hosting company or with a backup plugin: the files and the database, saved outside the server.", "Use the staging copy of the hosting company if there is one.", "Way back: restore files and database of the same moment."],
  },
  aws: {
    invite: ["Does somebody look after AWS for you? Then write his name below: we send him the exact list.", `Else open “IAM Identity Center”, then “Users”, press “Add user” and write ${MAIL}. AWS sends us a mail to set our own password.`, "Open “AWS accounts”, choose the account and “Assign users”. Never give anybody the main (root) login."],
    role: "Only the services of this website: S3 and CloudFront, or Amplify.",
    remove: ["Open “IAM Identity Center”, then “AWS accounts”.", "Choose our name, press “Remove access”, and delete the user."],
    work: ["Copy first: aws s3 sync s3://<bucket> ./copy. For Amplify keep the ZIP that is live.", "Upload to a test path, then everything, then clear the cache in CloudFront. Amplify by hand: a ZIP with the content of the finished folder.", "Way back: upload the copy again."],
  },
  firebase: {
    invite: ["Open console.firebase.google.com and choose your project.", "Click the gear, then “Users and permissions”, and press “Add member”.", `Write ${MAIL}, choose the role below and confirm.`],
    role: "Firebase Hosting Admin.",
    remove: ["Open “Users and permissions”.", "Tick our name and press “Remove member”."],
    work: ["Note the live release (Hosting › release history). The files cannot be downloaded there, so ask for the folder.", "Test with a preview channel, then firebase deploy --only hosting after the OK.", "Way back: Hosting › release history › the old release › Roll back. Functions and data do not go back with it."],
  },
};
const FILES: Record<Exclude<Code, "unknown" | "none">, Way> = {
  github: {
    invite: ["Open the repository on github.com and choose “Settings”.", "Open “Collaborators” and press “Add people”.", `Write ${INVITE_GITHUB}, choose the account and confirm.`],
    remove: ["Open “Settings”, then “Collaborators”.", `Press “Remove” next to ${INVITE_GITHUB}.`],
    work: ["Work on a branch of its own and open a pull request. Never push to the live branch. Way back: revert the pull request."],
  },
  gitlab: {
    invite: ["Open the project on gitlab.com and choose “Manage”, then “Members”.", `Press “Invite members”, write ${MAIL} and choose “Developer”.`, "Set an end date, for example in two weeks, and press “Invite”."],
    remove: ["Open “Manage”, then “Members”.", "Press “Remove member” next to our name."],
    work: ["Work on a branch of its own and open a merge request. The customer merges."],
  },
  bitbucket: {
    invite: ["Open the repository on bitbucket.org and choose “Repository settings”.", `Open the page for user access, add ${MAIL} and choose “Write”.`],
    remove: ["Open the same page and press “Remove” next to our name."],
    work: ["Work on a branch of its own and open a pull request."],
  },
  folder: {
    invite: ["Put the folder or the ZIP file into Google Drive or on wetransfer.com.", `Share it with ${MAIL} only.`, "Paste the link in the box below. Leave out a file with the name “.env”: it holds your keys."],
    remove: ["Stop sharing the folder with us."],
    work: [
      "Open the ZIP in an empty folder and do not run anything before you have looked at it.",
      "Compare it with the live website: the ZIP is often older. If you can, download the live files from the hosting company instead, and ask about every difference before you change something.",
      "Is it the source? A folder named dist, build, out or .next is only the finished website: small changes are possible, larger ones need the source.",
      "Save the untouched state in a private repository first, then work on a branch. That is the way back.",
      "Put it online in the same way as before, always the complete folder with the hidden files. Offer to connect Git, so that the next change is easy.",
    ],
  },
};
const PLATFORM: Record<"wordpress" | "shopify" | "wix" | "builder", Way> = {
  wordpress: {
    invite: ["Sign in to your WordPress and open “Users”, then “Add User”.", `Write a user name and ${MAIL}, and choose the role “Administrator”.`, "Leave the tick at “Send User Notification” and press “Add New User”. WordPress sends us a link, and we set our own password."],
    role: "Administrator, only until the repair is finished.",
    remove: ["Open “Users” in WordPress and press “Delete” below our name.", "Choose “Attribute all content to” and your own name, then confirm."],
    work: ["Copy first: the files and the database of the same moment, saved outside the server.", "Test on a staging copy. Change the design only in a child theme or in the editor, never in the files of WordPress itself.", "Test every kind of page, the form and the login. Way back: restore the copy."],
  },
  shopify: {
    invite: ["Open your Shopify admin, then “Settings”, then “Users”, then “Security”.", "Copy the collaborator code (four digits) into the box below. With this code we can only send you a request.", "Our request comes to “Users”, then “Requests”. Check it and press “Accept request”."],
    role: "Collaborator, only for “Themes”.",
    remove: ["Open “Settings”, then “Users”.", "Choose our name and press “Remove”."],
    work: ["Duplicate the live theme first: Online Store › Themes › three dots › Duplicate.", "Work in the copy, send the preview, publish after the OK.", "Way back: publish the old theme again."],
  },
  wix: {
    invite: ["Open the dashboard of your site and choose “Roles & Permissions”.", "Press the button to invite people.", `Write ${MAIL}, tick the role below and send the invitation.`],
    role: "The role that may edit and publish the site. Not “Admin (Co-Owner)”.",
    remove: ["Open “Roles & Permissions”.", "Choose “More Actions” next to our name, then “Remove”."],
    work: ["Note the present version in Site History.", "Save as a draft, show it, publish after the OK. Shop, blog and bookings do not go back with the history.", "Way back: Site History › the old version › Restore."],
  },
  builder: {
    invite: ["Open the settings of your website builder.", `Look for “Permissions”, “Users” or “Contributors” and invite ${MAIL}.`, "Choose the role that may change and publish pages. We do not need more."],
    remove: ["Open the same place and remove our name."],
    work: ["Copy the page or the site first. Some builders have no history: save your own copy of every text and code.", "Work in the draft, show it, publish after the OK.", "Way back: the copy, or the history of the builder."],
  },
};
const DOMAIN_WAY: Way = {
  invite: [
    "We tell you exactly which line has to be changed at the company of your domain.",
    "You change it yourself while we are on the phone with you, or your helper does it.",
    `Is your domain at Cloudflare? Then you can also invite ${MAIL} with the role “Domain DNS” for this one domain.`,
  ],
  remove: ["Only if you invited us there: remove our address again."],
  work: ["Save all present DNS lines first (Cloudflare: DNS Records › Import and Export › Export; else a picture). Never touch the name servers or the mail lines for a repair.", "Write to the customer: “Please change only this line: Type, Name, Value”, and ask for a picture before and after.", "Way back: enter the old lines again."],
};
const UNKNOWN: Way = {
  invite: ["That is no problem: we look it up from the outside.", "Please write below who built or looks after your website: the name and the phone number.", "Do you have the last bill for the hosting? The name of the company is on it."],
  remove: [],
  work: ["Look it up: the server line of the page, the DNS lines and who sends the hosting bill.", "Call the person who looks after the website. Say that the owner has ordered the repair, and ask for an invitation, not for a password."],
};

const builderOf = (i: Intake) => (i.built === "shopify" || i.built === "wix" || i.built === "builder" ? i.built : null);
export interface Group { title: string; steps: readonly string[]; role?: string }
type Part = { title: string; way: Way };
/** Which places need an invitation for this website. A builder has everything in one place. */
function places(i: Intake, domain: boolean): Part[] {
  const out: Part[] = [], builder = builderOf(i);
  if (builder) out.push({ title: builder === "builder" ? "Your website builder" : BUILT[builder], way: PLATFORM[builder] });
  else {
    if (i.built === "wordpress") out.push({ title: "WordPress", way: PLATFORM.wordpress });
    if (i.code && i.code !== "unknown" && i.code !== "none") out.push({ title: i.code === "folder" ? "Your files" : `Your code at ${CODE[i.code]}`, way: FILES[i.code] });
    const host = i.host ?? "unknown";
    if (host !== "unknown" && host !== "other") out.push({ title: host === "cpanel" ? "Your hosting (cPanel)" : host === "wordpress" ? "Your hosting" : `Your hosting at ${HOST[host]}`, way: HOSTING[host] });
    else if (!out.length || (i.built !== "wordpress" && i.code === "folder")) out.push({ title: "Your hosting", way: UNKNOWN });
  }
  if (domain) out.push({ title: "The address of your website", way: DOMAIN_WAY });
  return out;
}
export const accessSteps = (i: Intake, domain = false): Group[] => places(i, domain).map(({ title, way }) => ({ title, steps: way.invite, ...(way.role ? { role: way.role } : {}) }));
export const removeSteps = (i: Intake, domain = false): Group[] => places(i, domain).filter(({ way }) => way.remove.length).map(({ title, way }) => ({ title, steps: way.remove }));
/** For the founder: how to work on this website, from the copy to the way back. */
export const workSteps = (i: Intake, domain = false): Group[] => places(i, domain).map(({ title, way }) => ({ title, steps: way.work }));
/** Settings and keys stay with the customer: we only tell him the names. */
export const ENV_RULE = "Keys and passwords in the settings of your hosting stay with you. If one is missing, we tell you its name, and you enter it yourself.";

/** Faults at the certificate, the address or the mail: only here do we ask who can change the domain. */
const DOMAIN_PROBLEMS = new Set(["security-warning", "website-down", "email-address", "cert_expired", "cert_name", "cert_self", "only_http", "down", "mail_dead"]);
export const needsDomain = (problem: string | null | undefined): boolean => DOMAIN_PROBLEMS.has(problem ?? "");

/** What makes it longer, in the words for the customer. The price stays the same. */
export function extraTime(i: Intake, domain = false): Array<{ hours: number; text: string }> {
  const out: Array<{ hours: number; text: string }> = [];
  if (i.code === "folder" && !builderOf(i)) out.push({ hours: 1, text: "You have only a folder or a ZIP file, so we first compare it with your live website. This takes about one hour more." });
  if (!builderOf(i) && i.built !== "wordpress" && (!i.host || i.host === "unknown" || i.host === "other")) out.push({ hours: 0, text: "We first find out together where your website is hosted. The time starts after that." });
  if (domain) out.push({ hours: 0, text: "A change at the address of a website can take up to 48 hours until every visitor sees it." });
  return out;
}

/** A password or a key in a text field. We do not store it: the customer is asked to invite us instead. */
export function looksSecret(text: string | null | undefined): boolean {
  const t = text ?? "";
  return /\b(pass ?word|passwort|pass ?code|pwd|pass|pin|api[ _-]?key|secret|token)\b\s*(?:is|=|:|-)\s*\S{4,}/i.test(t) || /:\/\/[^\s/:@]+:[^\s/@]+@/.test(t) || /\b(sk|pk|ghp|gho|xox[abp]|AKIA)[-_A-Za-z0-9]{16,}\b/.test(t) || /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(t);
}
export const NO_SECRET = "Please do not send a password or a key. Invite us with the steps on this page instead: that is safer for you.";

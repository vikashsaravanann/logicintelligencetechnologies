import { COMPANY } from "@/config/company";
import type { AgreementClauseSection } from "./agreement-catalog";
import type { AgreementRenderContext, ExtendedAgreementDefinition } from "./extended-catalog";
import { readableDate } from "./readable-date";

/**
 * LIT/43: President, Founder and CEO Agreement.
 *
 * The business is a sole proprietorship, which in Indian law is the same person as its owner, so today this document is
 * the founder's signed declaration. It becomes a contract when the company that takes over the business adopts it
 * (section 3). Facts that are not decided yet are listed as open in Schedule B and are never invented.
 *
 * This code is public. Personal facts and internal products therefore stay in the private database, in the field for
 * custom terms, one per line. They appear in the agreement at the right place (see `privateLines`):
 *   Record | a sentence that is added to the record of the work
 *   Schedule A | label | value
 *   Schedule C | area | what has been created
 */

/** `{key}` in a text stands for the number of that section, so that a reference stays right when a section is added. */
type Section = Omit<AgreementClauseSection, "id" | "number"> & { key: string };

/** Splits the custom terms into the private additions and what remains as special terms. */
export function privateLines(customTerms: string): { record: string; scheduleA: string[][]; scheduleC: string[][]; terms: string } {
  const result = { record: "", scheduleA: [] as string[][], scheduleC: [] as string[][], terms: "" };
  for (const line of customTerms.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)) {
    const [kind, ...rest] = line.split(" | ");
    if (kind === "Record" && rest.length === 1) result.record += ` ${rest[0]}`;
    else if (kind === "Schedule A" && rest.length === 2) result.scheduleA.push(rest);
    else if (kind === "Schedule C" && rest.length === 2) result.scheduleC.push(rest);
    else result.terms += `${result.terms ? " " : ""}${line}`;
  }
  return result;
}

/** What the founder confirms with his signature: one person signs in two capacities, so there are no two parties. */
export function founderConfirmation(sectionCount: number, person: "I" | "he"): string {
  return person === "I"
    ? `I confirm that I have read all ${sectionCount} sections and schedules, that I sign both personally and as sole proprietor of Logic Intelligence Technologies as described in Section 3, and that I execute this declaration and pre-incorporation commitment electronically under Section 10A of the Information Technology Act, 2000.`
    : `By signing, the Founder confirms that he has read all ${sectionCount} sections and schedules, signs both personally and as sole proprietor of Logic Intelligence Technologies as described in Section 3, and executes this declaration and pre-incorporation commitment electronically under Section 10A of the Information Technology Act, 2000.`;
}

function sections(ctx: AgreementRenderContext): Section[] {
  const lit = COMPANY.legalName;
  const founder = ctx.recipientName;
  const date = readableDate(ctx.effectiveDate);
  const added = privateLines(ctx.customTerms);
  return [
    {
      key: "parties",
      title: "Parties and Purpose",
      body: `This President, Founder and CEO Agreement ("Agreement", Reference: ${ctx.referenceCode}) takes effect from ${date} ("Effective Date"). It is made between ${lit} ("Business"), a micro enterprise registered under Udyam number ${COMPANY.registration.msmeUdyamNumber}, of ${COMPANY.address}, and ${founder} (${ctx.recipientEmail}) ("Founder"), who founded the Business, owns it and leads it as President and Chief Executive Officer.`,
      bullets: [
        "Purpose. This Agreement records in one place who owns the Business, who leads it, how decisions are made, how its work and money are protected, and what happens when it becomes a private limited company.",
        "Dates. This Agreement applies from the Effective Date. It is signed later, on the date shown in its certificate of electronic signature (\"Date of Signature\"). The facts are stated as they are on the Date of Signature. The words \"today\" and \"so far\" mean this date.",
        "Two capacities. The Founder signs as a person. The Business is represented by the same person, because he is its only owner today. Section {nature} explains what this means in law.",
        "The Company. \"Company\" means the company that will take over the Business under Sections {incorporation} and {transfer}. After the adoption described in Section {nature}, every reference to the Business includes the Company.",
        "Schedules. Schedule A records the particulars. Schedule B lists the points that are still open. Schedule C is the record of the work created so far. All three are part of this Agreement.",
      ],
      mandatoryAck: true,
    },
    {
      key: "definitions",
      title: "Definitions",
      body: "In this Agreement, the following words have these meanings:",
      bullets: [
        "Business Assets. \"Business Assets\" means everything that is used for the Business: software, source code, designs, documents, data, domain names, accounts, equipment, money, contracts, licences, registrations and goodwill.",
        "Intellectual Property. \"Intellectual Property\" means copyright, inventions, patents, designs, trade marks, trade names, domain names, databases, know-how and trade secrets, whether registered or not, anywhere in the world.",
        "Confidential Information. \"Confidential Information\" means all information about the Business, its clients and its products that is not public, in any form.",
        "Shares. \"Shares\" means shares in the Company and every right to receive them.",
        "Board. \"Board\" means the board of directors of the Company.",
        "Reserved Matter. \"Reserved Matter\" means a decision listed in the table of Section {authority} that nobody may take alone after incorporation.",
        "Laws. A reference to an Act includes its rules and every later change or replacement of it.",
      ],
    },
    {
      key: "nature",
      title: "Legal Nature and Adoption by the Company",
      body: `${lit} is a sole proprietorship. In Indian law, a sole proprietorship and its owner are the same person, and nobody can make a contract with himself. This Section therefore states openly what this Agreement does at each stage.`,
      bullets: [
        "Until incorporation. This Agreement is the Founder's signed declaration of the facts and his written commitment on how he will lead the Business. It is a dated and sealed record for future co-founders, employees, clients, banks and investors. It is not presented as a contract between two separate persons.",
        "For the future Company. The Founder also makes these commitments as the promoter of the Company, for its benefit.",
        "Adoption. This Agreement becomes a contract between the Company and the Founder when (a) the Board approves it by a resolution, after the Founder has disclosed his interest, (b) the Company tells the Founder in writing that it accepts it, and (c) both sign a short deed of adoption.",
        "Time limit. The Founder places this Agreement before the Board within thirty (30) days after incorporation.",
        "Basis in law. For contracts made by promoters before incorporation, the Founder relies on Sections 15(h) and 19(e) of the Specific Relief Act, 1963, which require that the Company accepts the contract and communicates this acceptance.",
        "Personal responsibility. Until the Company has taken over a contract, and the other party has agreed where this is needed, the Founder remains personally responsible for it.",
      ],
      mandatoryAck: true,
    },
    {
      key: "appointment",
      title: "Appointment as President, Founder and CEO",
      body: `${founder} is the President, Founder and Chief Executive Officer of ${lit}. He holds the first position in the Business.`,
      bullets: [
        "Founder. The title \"Founder\" describes a fact. It remains his for life, whatever office he holds later. There is no other founder on the Date of Signature.",
        "President. As President, he represents the Business to clients, partners, authorities, the press and the public.",
        "Chief Executive Officer. He leads the Business from its start and continues to do so without interruption when the Company takes over.",
        "Other leadership positions. Until he appoints other people in writing, he also carries the duties of the other leadership positions, such as technology, product, operations, finance and marketing.",
        "In the Company. On incorporation, the Founder is to be named as a first director, as President, and as Chief Executive Officer or Managing Director. President, Founder and Chief Executive Officer are titles of the Company. The legal offices under the Companies Act, 2013 are director and Managing Director. An appointment as Managing Director is for at most five (5) years at a time and can be renewed.",
        "Deputy. The Founder may name a person in writing who acts for him for a limited time and with limited powers. The Founder remains responsible for the choice.",
      ],
      mandatoryAck: true,
    },
    {
      key: "duties",
      title: "Duties and Standard of Care",
      body: "The Founder leads the Business honestly, with care, and in its best interest. His duties include:",
      bullets: [
        "Direction. Setting the strategy, the yearly goals and the budget, and reviewing them at least every three (3) months.",
        "Clients. Making sure that every project has a written scope, a fair price and an accepted delivery.",
        "Products. Leading the development of Logic Super Intelligence, Logic Voice, Groundline, Health Care and Campus Drivers, and deciding which product is ready for the public.",
        "People. Choosing, leading and supporting the team, and giving every person a written agreement before the work starts.",
        "Money. Keeping the Business able to pay its debts, and keeping complete accounts.",
        "Law. Making sure that the Business keeps to the law, to its contracts and to the promises on its website.",
        "Truthful statements. Making only claims about the Business, its products, clients and results that can be proved.",
        "Duties of a director. From his appointment as a director, the duties in Section 166 of the Companies Act, 2013 apply in addition.",
      ],
    },
    {
      key: "authority",
      title: "Authority and Decision Rights",
      body: "Before incorporation, the Founder decides alone. After incorporation, the following division applies:",
      table: {
        headers: ["Decision", "Before incorporation", "After incorporation"],
        rows: [
          ["Daily work, projects, prices and suppliers within the budget", "Founder", "Founder as CEO"],
          ["Hiring, pay and dismissal below the leadership team", "Founder", "Founder as CEO"],
          ["Yearly budget, and spending outside the budget", "Founder", "Reserved Matter: Board"],
          ["Leadership appointments and their pay", "Founder", "Reserved Matter: Board"],
          ["Loans, guarantees and security over assets", "Founder", "Reserved Matter: Board, and shareholders where the law requires it"],
          ["Sale or exclusive licence of important Intellectual Property", "Founder", "Reserved Matter: Board"],
          ["Contracts with the Founder, his relatives or his other businesses", "Founder, with a written record", "Reserved Matter: Board, after disclosure"],
          ["New Shares, options, buy-back or a change of rights", "Not possible", "Reserved Matter: Board and shareholders"],
          ["Change of the memorandum or articles, merger, sale or closing", "Not applicable", "Reserved Matter: Board and shareholders"],
        ],
      },
      bullets: [
        "Written record. Every decision on a Reserved Matter is recorded in writing with its date and its reasons.",
        "Founder's consent. As long as the Founder holds at least 25% of the Shares, a Reserved Matter also needs his written consent, as far as the law allows this.",
        "Emergencies. The Founder may act alone when a delay would cause serious harm. He informs the Board within 48 hours.",
      ],
      mandatoryAck: true,
    },
    {
      key: "ownership",
      title: "Ownership of the Business Today",
      body: `The Founder declares that he has been the only owner of the Business since ${date} and still is on the Date of Signature.`,
      bullets: [
        "Sole owner. The Founder owns 100% of the Business and of the Business Assets. No other person holds a share, an option or a right to the profit.",
        "No spoken promises. A share in the Business or in the Company can be promised only in a written agreement that the Founder has signed. Nobody can rely on a spoken promise or on a chat message.",
        "Names and brands. The names and logos of Logic Intelligence Technologies, Logic Super Intelligence, Logic Voice, Groundline, Health Care and Campus Drivers, and all other names in Schedule C, are used by the Business and belong to it, as far as rights in them exist.",
        "Accounts held for the Business. Domain names, code repositories, hosting, databases, email, payment, bank and social media accounts that are used for the Business belong to it, even when they are registered in the Founder's own name.",
        "Unlimited liability. The Founder understands that the owner of a sole proprietorship is liable for its debts with his own property. This is one of the reasons for the incorporation in Section {incorporation}.",
      ],
      mandatoryAck: true,
    },
    {
      key: "work",
      title: "Work Created by the Founder",
      body: `The Founder declares that he alone has planned, designed, built and put into operation the work of ${lit} so far, from the domain and the first page of the website to the live products and systems. Schedule C lists this work.`,
      bullets: [
        `Record. The history of the main project begins on 3 May 2026. It names the Founder as the only person who has contributed to it. The domain was registered on 27 August 2026.${added.record}`,
        "Tools. The Founder used software tools, including tools with artificial intelligence and automatic update services, under his own direction. They are tools. They are not authors, partners or owners.",
        "Work of others. Open-source software, open AI models, fonts, cloud services and other parts made by third parties belong to their owners. The Business uses them under their licences and does not claim to own them.",
        "No other owner. No employee, freelancer, employer, college or client has a right in this work, as far as the Founder knows.",
        "Content of clients and partners. Names, logos, data and content of clients and partners remain their property.",
        "Credit. The Business may state on its website, products and documents that it was founded and built by the Founder.",
        "Later work. The Founder adds important new work to this record at the yearly review. Other people who contribute later are named with their contribution.",
      ],
      mandatoryAck: true,
    },
    {
      key: "incorporation",
      title: "Incorporation as a Private Limited Company",
      body: "The Founder intends to turn the Business into a private limited company when its income, its clients or its investors make this useful. He plans this step for 2027, and for 31 December 2028 at the latest. This is a plan, not a promise to others. The steps are:",
      table: {
        headers: ["Step", "What is done", "Companies Act, 2013"],
        rows: [
          ["1. Name and documents", "Reserve the name, and prepare the memorandum and the articles", "Sections 4 and 5"],
          ["2. People", "At least two members and two directors. At least one director is resident in India", "Sections 3 and 149"],
          ["3. Registration", "File the incorporation with the Registrar of Companies, with PAN and TAN", "Section {ownership}"],
          ["4. First Board meeting", "Within thirty (30) days: directors' interests, first auditor, bank account, and this Agreement", "Sections 139, 173 and 184"],
          ["5. Share certificates", "Within two (2) months after incorporation", "Section 56"],
          ["6. Start of business", "Payment for the Shares and the declaration, within 180 days", "Section 10A"],
          ["7. Transfer of the Business", "Business transfer agreement and assignment of Intellectual Property (Section {transfer})", "Board and shareholders"],
          ["8. Registrations", "Udyam, GST where required, payment gateway, trade marks, insurance and client notices", "Other laws"],
        ],
      },
      bullets: [
        "Second member. A private limited company needs at least two members. Until a co-founder or an investor joins, the second member holds only the smallest number of Shares that is needed. If this person holds them for the Founder, both make the declarations under Section 89 of the Companies Act, 2013.",
        "One Person Company. While the Founder is the only owner, he may choose a One Person Company instead. This form needs a nominee who takes over if the Founder dies or cannot act.",
        "Articles. The articles of the Company contain the rules of Sections {authority}, {capital}, {vesting}, {shareTransfer}, {equity} and {board} as far as the law allows, because rules on the transfer of Shares bind the Company only when they are in its articles.",
        "Professional help. A company secretary, a chartered accountant or a lawyer prepares the filings and confirms in writing that the law in force at that time is met.",
      ],
      mandatoryAck: true,
    },
    {
      key: "transfer",
      title: "Transfer of the Business to the Company",
      body: "After incorporation, the Founder transfers the whole Business to the Company as a going concern, by a written business transfer agreement.",
      bullets: [
        "Everything moves. The transfer includes all Business Assets and all liabilities of the Business on the transfer date, with a list of both.",
        "Only Shares in return. The Founder receives Shares in the Company and nothing else, unless a chartered accountant advises differently in writing.",
        "Tax condition. Under Section 70(1)(zf) of the Income-tax Act, 2025, the transfer is not taxed as a capital gain only if (a) all assets and liabilities of the Business move to the Company, (b) the Founder receives nothing except Shares, and (c) he holds at least 50% of the voting power and keeps it for five (5) years after the transfer.",
        "Protection of the tax condition. During these five (5) years, no issue or transfer of Shares may take the Founder below 50% of the voting power until a chartered accountant has explained the tax cost in writing. If a condition is broken, for example because he holds less than 50% within this time, Section 71 of the Income-tax Act, 2025 withdraws the exemption: the gain is then taxed as a capital gain of the Company in the tax year of the breach.",
        "Client contracts. Contracts move with the consent of the client where this is needed. Clients are told in writing before the change, and running projects continue without interruption.",
        "Personal data. Personal data moves only for the purposes for which it was collected, and people are informed where the law requires it.",
        "Until the transfer is complete. After incorporation, the Founder holds every asset that has not moved yet for the benefit of the Company.",
      ],
      mandatoryAck: true,
    },
    {
      key: "capital",
      title: "Share Capital and the Founder's Shares",
      body: "The Business has no Shares today, because a sole proprietorship cannot issue any. The following applies from incorporation:",
      bullets: [
        "First Shares. All first Shares are issued to the Founder, except the smallest number that a second member must hold and any Shares promised in a written agreement that the Founder has signed.",
        "Payment. The Founder pays for his Shares in full, in money or by the transfer in Section {transfer}.",
        "One class. The Company starts with one class of equity Shares. Each Share carries one vote and the same right to dividends.",
        "Amounts. The authorised capital, the paid-up capital and the number of Shares are not decided yet. They are listed as open in Schedule B and are recorded in the memorandum.",
        "Register. The Company keeps a correct register of members and a list that shows every holder, every option and every promise of Shares.",
        "First offer of new Shares. New Shares are offered first to the existing holders in proportion to their holdings, unless the shareholders decide otherwise as Section 62 of the Companies Act, 2013 allows.",
      ],
      mandatoryAck: true,
    },
    {
      key: "vesting",
      title: "Vesting and Leaving",
      body: "\"Vesting\" means that a holder earns Shares over time and gives back the unearned part when he or she leaves early.",
      bullets: [
        "Today. The Founder is the only owner, so his ownership is complete and no vesting applies to him.",
        "When vesting starts. If a co-founder or an outside investor joins and asks for it, the Founder may agree in writing that vesting also applies to his Shares.",
        "Usual terms. In that case the starting point is four (4) years, with a first step after one (1) year and equal monthly steps after it. The time that the Founder has already worked for the Business counts.",
        "Good leaver. A person who leaves because of illness, disability or death, or who is removed without a serious reason, keeps all earned Shares.",
        "Bad leaver. A person who is removed because of fraud, theft, a serious breach of this Agreement or a crime against the Business loses the unearned Shares. The Company or the other holders may buy the earned Shares at a fair value.",
        "Sale of the Company. If the Company is sold and the Founder loses his position within twelve (12) months because of the sale, all his Shares count as earned.",
        "Value. A registered valuer decides the fair value when the parties do not agree. Tax and company law at that time are respected.",
      ],
    },
    {
      key: "shareTransfer",
      title: "Transfer of Shares",
      body: "These rules apply to every holder of Shares and are written into the articles of the Company.",
      bullets: [
        "Right of first refusal. Whoever wants to sell Shares offers them first to the other holders, in proportion to their holdings, at the same price and on the same terms. The offer is open for thirty (30) days.",
        "Right to join a sale. If the Founder sells more than half of his Shares to an outsider, the other holders may sell the same proportion of their Shares on the same terms.",
        "Duty to join a sale. If holders of at least 75% of the Shares, including the Founder, accept an honest offer for the whole Company, the other holders sell on the same terms and at the same price per Share.",
        "Family and estate. The Founder may transfer Shares to his spouse, children, parents or a family trust if they first accept these rules in writing.",
        "No hidden transfers. A pledge, a promise of future sale or a transfer of voting rights needs the consent of the Board.",
        "Invalid transfers. The Company does not register a transfer that breaks these rules.",
      ],
    },
    {
      key: "equity",
      title: "Co-Founders, Team Shares and Investors",
      body: "The Founder may invite others to own a part of the Company. Fair rules from the start protect everyone.",
      bullets: [
        "In writing only. Every promise of Shares or options is made in a signed agreement that states the percentage, the vesting and the conditions.",
        "Co-founders. A co-founder signs the Co-Founder Agreement (LIT/11) before the work starts. The promised Shares are issued only after incorporation.",
        "Employees. The Company may create an option plan for its employees. Its size is not decided yet and is listed as open in Schedule B.",
        "Investors. An investment needs a written term sheet, a valuation as the law requires, a shareholders' agreement, and a resolution of the Board and the shareholders.",
        "Shared dilution. New Shares reduce every holding in the same proportion, unless a holder agrees in writing to give up more.",
        "Majority. The Founder intends to keep more than 50% of the votes at least for the period in Section {transfer}.4.",
        "Investors from abroad. The rules of the Foreign Exchange Management Act, 1999 are checked before any money is accepted.",
      ],
    },
    {
      key: "rights",
      title: "Rights and Recognition of the Founder",
      body: "The founders of many well-known technology companies keep a lasting role in them. The following rights protect the Founder in the same spirit, as far as the law and the articles allow:",
      bullets: [
        "Lasting recognition. The website, the company profile and the history of the Business always name him as the Founder, also after he has left.",
        "Name and picture. His name, photo, voice and signature are used only with his consent. The Business may use them to describe its history truthfully.",
        "Shares with more votes. A private limited company may issue Shares with different voting rights if its memorandum or articles allow it. Whether the Founder receives such Shares is open and is listed in Schedule B.",
        "Information. As long as he holds Shares, he may see the yearly accounts, the list of holders and the important decisions of the Board.",
        "Place at the table. If he is no longer a director but still holds at least 10% of the Shares, he may attend Board meetings as a guest without a vote. He keeps everything confidential.",
        "Advice. After he has left his office, the Company may appoint him as an adviser under a separate written agreement.",
        "No change without him. A right in this Section can be reduced only with his written consent.",
      ],
    },
    {
      key: "board",
      title: "Board and Meetings",
      body: "From incorporation, the Company is directed by its Board.",
      bullets: [
        "Seat of the Founder. As long as the Founder holds at least 25% of the Shares, he has the right to be a director and, as President, to lead the meetings of the Board.",
        "Size. The Board starts with the two directors that the law requires. New directors are chosen for their skills and their integrity.",
        "Meetings. The first meeting takes place within thirty (30) days after incorporation. After it, the Board meets as often as Section 173 of the Companies Act, 2013 requires, and at least every three (3) months.",
        "Votes. Each director has one vote. If the votes are equal, the person who leads the meeting has a second vote, if the articles allow it.",
        "Minutes. Every meeting has written minutes, and every shareholder may see the yearly accounts.",
        "Conflicts. A director discloses every personal interest before the discussion begins.",
      ],
    },
    {
      key: "pay",
      title: "Pay, Drawings and Expenses",
      body: "This Section separates the Founder's own money from the money of the Business.",
      bullets: [
        "Today. The Founder receives no salary, because the owner of a sole proprietorship cannot employ himself. He may take money out of the profit. Each amount is recorded as a drawing.",
        "After incorporation. The Board fixes the salary and the benefits of the Founder by a resolution, in relation to what the Company can afford. No amount is agreed in this Agreement.",
        "Expenses. The Business pays reasonable business expenses against a bill. Private expenses are never paid by the Business.",
        "Taxes. Income tax is deducted from the salary and paid as the law requires.",
        "Loans to directors. The Company gives the Founder no loan, guarantee or security, except where Section 185 of the Companies Act, 2013 allows it.",
        "Dividends. Profit is shared only as a dividend or in another way that the law allows, in proportion to the Shares.",
      ],
      mandatoryAck: true,
    },
    {
      key: "money",
      title: "Money from the Founder",
      body: "The Founder may support the Business with his own money.",
      bullets: [
        "Record. Every amount is recorded on the day it is paid, as capital or as a loan, with the source of the money.",
        "Loans to the Company. A loan from the Founder to the Company needs a written agreement with the repayment terms. As a director, he declares in writing that he has not borrowed this money.",
        "No duty to pay more. The Founder is not obliged to put more money into the Business or the Company, or to give a personal guarantee.",
        "Earlier amounts. The amounts that the Founder has already spent on the Business are listed, with proof, before the transfer in Section {transfer}.",
      ],
    },
    {
      key: "time",
      title: "Time, Other Work and Community Roles",
      body: "The Founder gives the Business his main working time and attention.",
      bullets: [
        "Known role. The Founder is also Chief Technology Officer of the Coimbatore Startup Community, and the Business is its Exclusive / Official Technology Partner under Agreement CSC-AGR-2026-249A12 (effective 1 November 2026). Both facts are disclosed here and are allowed.",
        "Studies. The Founder studies Artificial Intelligence and Data Science at Rathinam Technical Campus, Coimbatore (2025 to 2029). His studies are allowed. He knows of no rule that gives the college a right in the Business.",
        "Other work. The Founder may teach, speak, write, study, invest and hold other roles if they do not compete with the Business and do not harm his duties.",
        "Disclosure. New paid roles, directorships and investments in the same field are recorded in writing. After incorporation, they are disclosed to the Board.",
        "Business chances. A business chance that fits the Business is first offered to it.",
        "Rest. The Founder takes regular rest and holidays and arranges a deputy for this time.",
      ],
    },
    {
      key: "ip",
      title: "Intellectual Property",
      body: "The work of the Founder is the most important asset of the Business. It must belong to the Business without any doubt.",
      bullets: [
        "Existing work. All Intellectual Property that the Founder has created for the Business up to today belongs to the Business. This includes the source code, designs, models, prompts, documents and data of its website and its products.",
        "Future work. All Intellectual Property that the Founder creates for the Business in future belongs to it from the moment of its creation.",
        "Assignment to the Company. With the transfer in Section {transfer}, the Founder assigns all this Intellectual Property to the Company in a separate signed deed that lists the works, beginning with Schedule C. The assignment is worldwide, for the full term of the rights, and includes every known way of use.",
        "Name of the author. The Founder keeps the right to be named as the author of his work.",
        "Private projects. Work that the Founder creates in his own time, without Business Assets and outside the field of the Business, stays his own if it is listed in Schedule B. No such work is listed today.",
        "Work of others. Every employee, contractor, intern and co-founder signs an assignment of Intellectual Property before starting work.",
        "Registration. The Founder registers the main names and logos as trade marks when the budget allows it, in the name of the Business or the Company.",
        "Open source. Open-source parts are used only under their licences, and a list of them is kept.",
      ],
      mandatoryAck: true,
    },
    {
      key: "ai",
      title: "Artificial Intelligence and Product Safety",
      body: "The Business builds products with artificial intelligence. The Founder is responsible for using it with care.",
      bullets: [
        "Honest description. Users are told when they talk to an AI system and what it cannot do.",
        "Client data. Data of clients and users is not used to train models without their clear permission.",
        "Human control. A person checks decisions that can seriously affect someone's health, money, work or rights.",
        "Licences. Models, data and tools of other companies are used only as their terms allow.",
        "Testing. A product is tested for errors, unfair results and misuse before its release, and faults are corrected without delay.",
      ],
    },
    {
      key: "confidentiality",
      title: "Confidentiality",
      body: "The Founder protects the Confidential Information of the Business and of its clients.",
      bullets: [
        "Use. Confidential Information is used only for the Business and is shared only with people who need it and have agreed to protect it.",
        "Exceptions. This does not cover information that is public without a breach, was already known, or must be disclosed by law. In the last case, only the necessary part is disclosed.",
        "Duration. The duty continues for five (5) years after the Founder leaves. For trade secrets, source code and personal data, it continues as long as they are secret.",
        "Return. On leaving, the Founder returns all documents, devices and data of the Business and deletes his copies.",
      ],
      mandatoryAck: true,
    },
    {
      key: "data",
      title: "Data Protection and Information Security",
      body: "The Business keeps to the Digital Personal Data Protection Act, 2023 and the Digital Personal Data Protection Rules, 2025. The Founder is responsible for this until the Board names another person.",
      bullets: [
        "Purpose. Personal data is collected only for a clear purpose, with notice and consent where the law requires them, and is deleted when it is no longer needed.",
        "Access. Each person has only the access that his or her work needs. Important accounts use two-step sign-in.",
        "Secrets. Passwords and keys are kept in a secure place and never in public code. They are changed when a person leaves.",
        "Backups. Important data is backed up regularly, and restoring it is tested.",
        "Incidents. A data breach is recorded, limited at once and reported to the authority and to the affected people as the law requires.",
      ],
    },
    {
      key: "accounts",
      title: "Accounts, Banking and Taxes",
      body: "The Founder keeps the money of the Business in order, so that a client, a bank, an auditor or an investor can check it at any time.",
      bullets: [
        "Separate account. The Founder keeps the money of the Business in its own bank account and does not mix it with private money.",
        "Client payments. Clients pay through Cashfree Payments or by bank transfer against a valid invoice, and every payment has a receipt.",
        "Books. All income and expenses are recorded with proof, at least once a month.",
        "GST. The Business is not registered for GST today and charges none. It registers as soon as the law requires it.",
        "Returns. Income tax and other returns are filed on time. A chartered accountant checks them.",
        "In the Company. From incorporation, an auditor checks the yearly accounts, and the yearly filings with the Registrar of Companies are made on time.",
      ],
    },
    {
      key: "compliance",
      title: "Compliance and Workplace",
      body: "The Business respects the law and the people who work for it.",
      bullets: [
        "Registrations. The Udyam registration and all other registrations and licences are kept correct and valid.",
        "Employees. The Business keeps to the labour laws on wages, social security, working conditions and safety that apply to its size.",
        "Respect. There is no discrimination and no harassment. The law on the prevention of sexual harassment at the workplace is followed.",
        "No bribes. Nobody gives or accepts a bribe or a hidden commission.",
        "Public promises. Prices, terms and policies on the website are true and up to date.",
      ],
    },
    {
      key: "conflicts",
      title: "Conflicts of Interest",
      body: "The interest of the Business comes before the private interest of the Founder in every matter of the Business.",
      bullets: [
        "Own dealings. A contract between the Business and the Founder, his relatives or another business of his is made in writing, at a fair market price.",
        "In the Company. The Founder discloses such interests under Section 184 of the Companies Act, 2013. Related party contracts follow Section 188.",
        "Gifts. The Founder accepts no gift that could influence a decision of the Business.",
        "Coimbatore Startup Community. The Business is the Exclusive / Official Technology Partner of the community. Decisions about paid work or fees between them follow their signed agreements, including CSC-AGR-2026-249A12 (effective 1 November 2026).",
      ],
    },
    {
      key: "competition",
      title: "Fair Competition After Leaving",
      body: "The Founder may work where he likes after he has left. The Business remains protected against unfair acts.",
      bullets: [
        "While in office. While he leads the Business, the Founder does not own, run or advise a business that competes with it, unless the Board agrees in writing.",
        "Clients and team. For twelve (12) months after leaving, the Founder does not approach clients or employees of the Business in order to take them away.",
        "No ban on work. After leaving, the Founder is free to work in the same field, because Section 27 of the Indian Contract Act, 1872 does not allow a general ban.",
        "Names. After leaving, he does not use the names, logos or code of the Business as his own. He may say truthfully that he founded it.",
      ],
    },
    {
      key: "liability",
      title: "Liability, Indemnity and Insurance",
      body: "The Founder takes risks for the Business and needs fair protection once it is a separate Company.",
      bullets: [
        "Honest decisions. The Founder is not liable to the Company for a loss from a decision that he made honestly, with care and with proper information.",
        "Indemnity. As far as the law allows, the Company pays costs and claims against the Founder that arise from his proper work for it.",
        "Limits. This does not cover fraud, a crime, intentional harm, gross negligence or a breach of duty for which the law allows no protection.",
        "Insurance. The Board considers professional liability, cyber, and directors' and officers' insurance when the Company can afford it.",
      ],
    },
    {
      key: "absence",
      title: "Illness, Absence and Death",
      body: "Clients and team members must be able to rely on the Business even if the Founder suddenly cannot act.",
      bullets: [
        "Emergency file. The Founder keeps a sealed and up-to-date list of important accounts, contracts, clients and contacts, and tells one trusted person where it is. Passwords are not written in this Agreement.",
        "Trusted person. The name of this person is not decided yet and is listed as open in Schedule B.",
        "Short absence. If the Founder cannot act for more than seven (7) days, his deputy informs the clients and keeps the services running.",
        "Long absence. If the Founder cannot act for more than ninety (90) days after incorporation, the Board names an acting CEO. The Founder may return when he is able to work again.",
        "Death before incorporation. A sole proprietorship ends with the death of its owner. Its assets and debts pass to his heirs. The Founder makes a will that covers the Business.",
        "Death after incorporation. The Company continues. The Founder names a nominee for his Shares under Section 72 of the Companies Act, 2013 and also makes a will.",
        "Clients. In every case, paid work is finished or the unused part of the payment is returned, as far as this is possible.",
      ],
      mandatoryAck: true,
    },
    {
      key: "removal",
      title: "Resignation and Removal",
      body: "This Section applies from incorporation. Before it, the Founder alone decides whether he continues the Business.",
      bullets: [
        "Resignation. The Founder may resign as Chief Executive Officer with ninety (90) days written notice.",
        "Removal for a serious reason. The Board may remove him as Chief Executive Officer because of fraud, a crime against the Company, a serious breach that he does not correct within thirty (30) days after written notice, or long inability to work.",
        "Fair process. Before a removal, the Founder receives the reasons in writing and has at least fourteen (14) days to answer.",
        "Directors. The shareholders decide on his removal as a director under Section 169 of the Companies Act, 2013.",
        "Handover. The Founder hands over accounts, documents, clients and knowledge in an orderly way.",
        "Shares. The loss of an office does not take away earned Shares.",
      ],
    },
    {
      key: "closing",
      title: "Sale or Closing of the Business",
      body: "If the Business or the Company is sold or closed, this happens in an orderly and honest way.",
      bullets: [
        "Sale. A sale needs a written agreement, a check by professionals and the decisions named in Section {authority}.",
        "Closing. Running projects are finished or handed over, clients receive their data and code as agreed, and employees receive what they are owed.",
        "Order of payment. Debts and taxes are paid first. What remains belongs to the Founder or, in the Company, to the shareholders in proportion to their Shares.",
        "Records. Accounts and contracts are kept as long as the law requires.",
      ],
    },
    {
      key: "disputes",
      title: "Disputes and Governing Law",
      body: "The laws of India govern this Agreement. The following steps apply to disputes after the adoption in Section {nature}:",
      bullets: [
        "Talk. The parties first try to solve the matter in a personal meeting within fifteen (15) days.",
        "Mediation. If this fails, they ask a neutral mediator for help and give this step thirty (30) days.",
        "Arbitration. If no solution is found, one arbitrator, chosen by both parties, decides under the Arbitration and Conciliation Act, 1996. The seat is Coimbatore, and the language is English.",
        "Courts. The courts of Coimbatore, Tamil Nadu are responsible for urgent orders and for all matters that cannot go to arbitration.",
      ],
    },
    {
      key: "general",
      title: "General Terms",
      body: "The following rules apply to the whole Agreement:",
      bullets: [
        "Changes. A change is valid only in writing with a new signature. Earlier versions are kept.",
        "Yearly review. The Founder reviews this Agreement once a year, and before every co-founder, investor or incorporation.",
        "Order of documents. After incorporation, the law and the articles of the Company come first, then a shareholders' agreement, then this Agreement.",
        "Invalid parts. If one rule is invalid, the others remain valid.",
        "No transfer. The rights and duties of the Founder under this Agreement are personal.",
        `Notices. Official notices to the Founder are sent by email to ${COMPANY.emails.vikash} and to ${ctx.recipientEmail}. Official notices to the Business are sent by email to ${COMPANY.email} and to ${COMPANY.adminEmail}.`,
        `Special terms. ${added.terms || "No special terms were added."}`,
      ],
    },
    {
      key: "signature",
      title: "Electronic Signature, Stamp Duty and Legal Advice",
      body: "This Agreement is signed electronically under Section 10A of the Information Technology Act, 2000.",
      bullets: [
        "Signature. The Founder signs in with his own email address, accepts every section and signs with his full name. The time, the device and a SHA-256 seal are saved.",
        "Copies. The signed PDF is sent by email and can be checked on the website at any time.",
        "Stamp duty. The deed of adoption, the business transfer agreement and the assignment of Intellectual Property are stamped as the law of Tamil Nadu requires. If this Agreement itself is ever produced as a chargeable instrument before an authority or a court, the stamp duty under the Indian Stamp Act, 1899, as amended in Tamil Nadu, is paid.",
        "Legal advice. This Agreement is a careful draft and does not replace legal or tax advice. A lawyer and a chartered accountant check it before the Company adopts it.",
      ],
      mandatoryAck: true,
    },
    {
      key: "scheduleA",
      title: "Schedule A: Particulars",
      body: "These facts are recorded on the Date of Signature:",
      table: {
        headers: ["Particular", "Recorded value"],
        rows: [
          ["Business", lit],
          ["Legal form", "Sole proprietorship"],
          ["Udyam registration", `${COMPANY.registration.msmeUdyamNumber} (${COMPANY.registration.enterpriseType}, ${COMPANY.registration.majorActivity})`],
          ["Address of the Business", COMPANY.address],
          ["GST", "Not registered"],
          ["Official email", COMPANY.email],
          ["Administration & legal email", COMPANY.adminEmail],
          ["Official business phone", COMPANY.phone],
          ["President, Founder and owner", founder],
          ["Position", ctx.recipientRole],
          ...added.scheduleA,
          ["Founder company email", COMPANY.emails.vikash],
          ["Email of the Founder", ctx.recipientEmail],
          ["Ownership today", "100% of the Business"],
          ["Pay", ctx.compensationOrFee || "As set out in Section {pay}"],
          ["Effective Date", date],
          ["Date of Signature", "The date in the certificate of electronic signature"],
        ],
      },
      mandatoryAck: true,
    },
    {
      key: "scheduleB",
      title: "Schedule B: Points to Decide Before Incorporation",
      body: "These points are not decided finally yet. The Founder decides each of them in writing before the Company is formed.",
      table: {
        headers: ["Point", "Position today", "Advice from"],
        rows: [
          ["Date of incorporation", "Planned for 2027, and for 31 December 2028 at the latest", "Chartered accountant"],
          ["Private limited company or One Person Company", "Open. This Agreement expects a private limited company", "Company secretary"],
          ["Second member and second director", "Open", "Company secretary"],
          ["Authorised and paid-up capital, and number of Shares", "Open", "Chartered accountant"],
          ["Shares for co-founders", "None promised in this Agreement", "Lawyer"],
          ["Size of the employee option plan", "Open", "Lawyer"],
          ["Salary of the Founder in the Company", "Open. The Board decides", "Chartered accountant"],
          ["Trusted person for emergencies, and nominee for the Shares", "Open", "Lawyer"],
          ["Private projects of the Founder that stay his own", "None listed", "Lawyer"],
          ["Shares with more votes for the Founder", "Open", "Lawyer"],
          ["Trade marks to register, and in which order", "Open", "Trade mark attorney"],
        ],
      },
      mandatoryAck: true,
    },
    {
      key: "scheduleC",
      title: "Schedule C: Record of the Work",
      body: "On the Date of Signature, the work of the Founder for the Business includes:",
      table: {
        headers: ["Area", "What has been created"],
        rows: [
          ["Company and brand", "The name, the logo, the colours, the design of the documents and the official social media accounts"],
          ["Domain and email", "logicintelligencetechnologies.in with its sub-domains and official email addresses"],
          ["Website", "The home page and the pages for the company, services, products, industries, prices, packages, work, blog, jobs, investors, partners, downloads, developer documents, support and contact"],
          ["Legal pages", "Privacy, terms, refunds, delivery, cookies, acceptable use, data processing, data retention, accessibility, security and AI transparency"],
          ["Services and prices", "The description and the prices of the services, and the catalogue for written quotations"],
          ["Logic Super Intelligence", "The AI workspace with chats, projects, memory, documents and web search, and the models Logic Swift 1.0, Logic Core 1.0, Logic Prism 1.0, Logic Forge 1.0 and Logic Apex 1.0, which are built on open AI models"],
          ["AI Lab", "The internal training workspace of Logic Super Intelligence, with the logic-nano teaching model and its neuron tools"],
          ["Logic API and Console", "The programming interface, keys, usage records, prepaid credits, the connection for other AI tools (MCP) and the command-line program"],
          ["Logic Voice", "The voice-first personal AI assistant, in development"],
          ["Health Care", "The platform for hospitals and clinics"],
          ["Groundline", "Voice-and-vision AI product turning real-world observation into verified, human-approved digital actions (in active development)"],
          ["Campus Drivers", "The mobility platform for students and colleges, in development"],
          ["AI agents for messages", "Omnichannel AI agents and Logic Inbox with human handoff timers across WhatsApp Business Cloud API, Instagram Messaging API, and Telegram Bot API"],
          ["Mobile and desktop apps", "The Logic apps for phones and computers, in development and packaging"],
          ["Automation", "Automation workflows for the daily work of the Business"],
          ["Admin Control Center", "Enquiries, clients, projects, quotations, invoices, payments, agreements, messages, analytics and roles"],
          ["Client and staff workspaces", "Separate protected areas for clients and for employees, each with its own rights"],
          ["Payments", "Online payment through Cashfree, invoices, receipts and their checks"],
          ["Agreements and documents", "The agreement templates, the digital signing page, the sealed PDF files and the page that checks a seal"],
          ["Data and security", "The structure of the database, access rules, sign-in, limits against misuse, audit records, monitoring and backups"],
          ["Emails and notices", "The design, the texts and the automatic sending of all emails and messages"],
          ["CSC Circle", "The digital platform of the Coimbatore Startup Community, built as its Exclusive / Official Technology Partner under Agreement CSC-AGR-2026-249A12 (effective 1 November 2026). Logic Intelligence Technologies retains ownership of the underlying platform code and architecture (licensed to the community for operations), while the community owns its name, logo, brand, editorial content, and member data"],
          ...added.scheduleC,
        ],
      },
      mandatoryAck: true,
    },
    {
      key: "declaration",
      title: "Declaration and Acceptance",
      body: `By signing, ${founder} declares that he has read all __COUNT__ sections and that he will lead ${lit} as described here. He also declares:`,
      bullets: [
        "Age and capacity. He is at least eighteen (18) years old and able to make a contract under the Indian Contract Act, 1872.",
        "Truth. The facts in this Agreement are true to the best of his knowledge. He corrects them in writing if they change.",
        "Freedom. He signs freely. No other contract, employer or court order prevents him from leading the Business.",
        "Director. He knows of no reason under Section 164 of the Companies Act, 2013 that would prevent him from becoming a director.",
        "Acceptance. He accepts every section of this Agreement and all three schedules.",
      ],
      mandatoryAck: true,
    },
  ];
}

export const FOUNDER_CEO_AGREEMENT: ExtendedAgreementDefinition = {
  type: "founder-ceo-agreement",
  code: "LIT/43",
  referencePrefix: "DIG-FND",
  category: "executive_leadership",
  categoryLabel: "Executive & Leadership",
  title: "President, Founder and CEO Agreement",
  subtitle: "Ownership, leadership, the work created so far, Intellectual Property and the path to a private limited company.",
  defaultRoleLabel: "President, Founder & Chief Executive Officer",
  legalFrameworks: ["Section 10A IT Act 2000", "Companies Act 2013", "Indian Contract Act 1872", "Specific Relief Act 1963", "Income-tax Act 2025"],
  roleSpecificClauses: (ctx) => {
    const all = sections(ctx);
    const numbers = new Map(all.map((section, index) => [section.key, index + 1]));
    const resolve = (text: string) =>
      text.replace("__COUNT__", String(all.length)).replace(/\{([a-zA-Z]+)\}/g, (_, key: string) => {
        const number = numbers.get(key);
        if (!number) throw new Error(`The agreement refers to an unknown section: ${key}`);
        return String(number);
      });
    return all.map(({ title, body, bullets, table, mandatoryAck }, index) => {
      const number = String(index + 1).padStart(2, "0");
      return {
        id: `LIT/43-${number}`,
        number,
        title,
        body: resolve(body),
        ...(bullets ? { bullets: bullets.map((item, i) => `${index + 1}.${i + 1} ${resolve(item)}`) } : {}),
        ...(table ? { table: { headers: table.headers, rows: table.rows.map((row) => row.map(resolve)) } } : {}),
        ...(mandatoryAck ? { mandatoryAck } : {}),
      };
    });
  },
};

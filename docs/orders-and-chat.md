# Orders, payment pages and the chat

How a "yes" becomes a quotation, a payment and a note in the Leads Sheet.

## One page for everything that is paid
- `/order/<token>` (`src/app/order`): repair, meeting, payment ordered by the founder. All details are filled in, the button to pay is at the bottom, "Problem?" opens a support ticket. A project quotation is led on to `/quotation/<token>`.
- Table `service_orders`, written only by the server (`src/lib/orders/service.ts`). Rules and all texts: `src/lib/orders/rules.ts`. Steps and times: `src/config/repair-details.ts`.
- What is due is always calculated from the database (`due()`), never taken from the browser. Below ₹5,000 the customer pays after the repair, from ₹5,000 one half before and one half after.

## From the yes to the money
1. A clear yes by email or WhatsApp (`clearYes`) makes an order that waits ten minutes. The founder can answer STOP. Above ₹50,000 it waits for SEND.
2. QStash calls `/api/jobs/order`; the half-hourly job (`/api/jobs/due`) catches up if a timer was lost.
3. The quotation goes out in the chat (card, picture, PDF) and by email (PDF attached), and the sheet notes it.
4. Yes again, or the first half paid: the customer lets us in (see below). "REPAIRED 1001: what I changed" in the founder's chat, or "We repaired it" in the sheet, sends the report and the payment page.
5. Paid: message in the chat, invoice and receipt by email, "Paid" in the sheet, stars after one day, website care after 30 days.
6. New websites become a real quotation with an agreement (Admin, Quotations). An accepted quotation opens its project at the agreement (`src/lib/engagements/from-quotation.ts`).

## A repair on the customer's own server
One file has every question, every step for each hosting company, the rules and the way back: `src/config/website-intake.ts`. We never ask for a password: the customer invites us.
1. Before the price: the form "Please look at my website" on `/services/website-repair` (checked in `src/lib/orders/intake.ts`, pictures go straight into the private folder `intake-files`). It becomes a row in the Leads Sheet with the answers and the price from our list as a suggestion. The founder looks at the website and sends the price; nothing goes out by itself.
2. Before the start: the order page asks what is still open, shows the rules (not repaired means not paid, we ask before it gets bigger, 7 days of support, confidential) and needs the tick for the permission. The server refuses a start or a payment without it.
3. After the yes: "Let us into your website" with the steps for his hosting company, also when there is only a folder or a ZIP file. "You can start, you are invited" starts the time. Somebody else looks after the website: he writes the name, and the founder calls. Reminders after one and three days, then the founder is told.
4. Bigger than planned: "The work is bigger" or `BIGGER 1001 2,999, 3 hours: the reason`. The work stops until the customer has decided. `CANNOT 1001: the reason` ends the order without a payment; a paid half is sent back in Admin, Payments.
5. The end: the report on his page, 7 days of support for the same fault, and the steps to take our access back.
A password or a key in a form or in a chat is refused and never stored (`looksSecret`). Pictures and recordings are deleted after 90 days.

## A project in nine steps
`src/lib/projects/steps.ts` is the one list of the steps, their names and addresses. Client: `/client/projects/<ref>/<step>`. Founder: `/admin/projects` or his WhatsApp.
1. `openProject` (`open.ts`): from the chat, a paid enquiry, the project planner or Admin. One open project for each address and kind. What is known already fills in the form.
2. The requirements make the quotation from the price list by themselves (`quote.ts`, `price.ts`): up to ₹50,000 after ten minutes, above it the founder is asked. When nothing fits, he makes it in Admin, and publishing it opens step 2.
3. Accepted, signed (up to ₹50,000 confirmed by itself), first half paid (`paid.ts`), onboarding, "Yes, start", development, ready, accepted, second half paid, handover, "I have everything".
4. Every move (`engine.ts`) happens only while the step stands where we read it, so a double click or a message that comes twice changes nothing and nobody hears twice. The client gets a workspace notice and one email (`news.ts`), the founder one message.
5. The price comes only from the accepted quotation. ₹199 of a paid enquiry are taken off the first half, once, as their own line.
6. The button in an email leads to `/client/enter` and signs the client in with one press (`enter.ts`, key `PROJECT_LINK_SECRET`, seven days). Links in a chat are plain: there he signs in with the code.
7. Files lie in the private folder `project-files`; every address checks who asks.

## The chat
- `handleInbound` (`src/lib/omnichannel/channels.ts`): founder's desk, then answers of leads, clients asking about their own things (`client-desk.ts`), meetings and the service list (`chat-flows.ts`), then the assistant.
- Own words are possible for 24 hours after the last message of the person (`whatsAppOpen`). After that only approved templates (`templates.ts`), which cost a little and go out only while `WHATSAPP_TEMPLATES` is `on`.
- The founder's desk (`founder-desk.ts`, `founder-actions.ts`): "help" shows everything. Whatever goes to another person or concerns money asks for one yes.

## Timers
- QStash schedules (`ensureSchedules`): every half hour `/api/jobs/due`, 9:00 and 20:00 India time `/api/jobs/founder-report`. The GitHub workflow is the second line and creates missing schedules.
- Once a week a copy of the database goes to Google Drive, LIT Records / Backups (`src/lib/ops/backup.ts`).

## Tests
`tests/unit/orders.test.ts`, `orders-story.test.ts` (the whole way against an invented database), `website-intake.test.ts`, `chat-secrets.test.ts`, `clients-from-quotation.test.ts`, `projects-story.test.ts` (a whole project, each action twice), `chat-flows.test.ts`, `repair-details.test.ts`. In Admin, Leads Sheet, Numbers there is a test run with one rupee.

# Email design

All emails have one design. It follows the company's PDF documents and ends with the footer of the website.

- **Frame:** `emails/components/email-layout.tsx`. Logo and address, a short label, the title, the main facts, the message, the footer.
- **Parts:** `emails/components/email-content.tsx` (text, boxes, lists, notices), `email-button.tsx`, `email-footer.tsx`, `email-styles.ts`.
- **Colours:** black text on white, light sky blue for lines and boxes. No text on pictures, no light text, no text below 12 px.
- **Boxes:** all boxes of a message have the same width, stand in the middle and have curved corners.
- **Footer:** the same links and columns as `src/components/layout/footer.tsx`. Change both together.
- **Wording:** short sentences, only facts that are true today. LIT is not registered for GST, so no email may promise a GST invoice.

Previews: `/admin/email-preview` (`src/lib/email/template-registry.tsx`). A new template needs an entry there.

Sign-in emails: `npm run emails:auth` writes `supabase/templates/*.html`. They become active only when the same text is saved in the Supabase dashboard under Authentication, Emails.

Tests: `tests/unit/all-email-designs.test.tsx` (contrast, sizes, footer) and `tests/unit/email-challenger-stress.test.ts` (width, equal boxes, curved corners on a small phone).

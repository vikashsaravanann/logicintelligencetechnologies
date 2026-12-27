# Email design

All company emails have the design of LIT Template Two, Three or Four, the same as the letters in Admin › Leads Sheet.

| Design | Look | Kinds of email |
| --- | --- | --- |
| Two | pink ground, green bar, handwriting, message as a paper ticket on wine red | welcome, onboarding, workspace, news |
| Three | blue ground, cream bars, warm photo, wine red | payment, documents, project milestones, maintenance |
| Four | brown ground, blue bar, envelope with stamp | verification, security, notices, support, confirmations |

- **Choice:** the `design` of a template decides (`LOOK_OF` in `emails/components/email-looks.ts`).
- **Frames:** `emails/components/email-frames.tsx`. **Entrance for all templates:** `email-layout.tsx`.
- **Parts:** `email-content.tsx`, `email-button.tsx`, `email-footer.tsx`. They use placeholders for colours and fonts; `finishEmail` (`src/lib/email/finish-email.ts`) puts in the real ones after rendering. Every new way to send an email must use `sendEmail` or `finishEmail`.
- **Boxes:** same width, curved corners, never an outline.
- **Name:** "Logic Intelligence Technologies" always stands on one line, and the logo is always the complete round one.
- **Pictures blocked:** every email must be complete without pictures. Behind text on a photo there is always a plain dark colour.
- **Wording:** short sentences, only facts that are true today. LIT is not registered for GST, so no email may promise a GST invoice.

Previews: `/admin/email-preview` (`src/lib/email/template-registry.tsx`). A new template needs an entry there.

Password and sign-in emails: the website sends them itself (`src/app/api/auth/email-access/route.ts`), because on the free plan Supabase only sends its own standard texts. `npm run emails:auth` also writes the four texts for Supabase (`supabase/templates/*.html`); they are used only if somebody enters an SMTP server in the Supabase dashboard.

Tests: `tests/unit/all-email-designs.test.tsx` and `tests/unit/email-challenger-stress.test.ts` (width, contrast, name on one line, equal boxes, curved corners, no outline at 320, 390 and 760 pixels, with all pictures blocked).

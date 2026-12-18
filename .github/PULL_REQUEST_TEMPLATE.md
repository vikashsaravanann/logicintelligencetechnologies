## Summary
<!-- Briefly describe what this PR changes and why. -->

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Documentation / Open-source hygiene
- [ ] Security / RLS hardening

## Checklist
- [ ] Uses exact branding (`Logic Intelligence Technologies`; never appends `Private Limited` or `Pvt. Ltd.`)
- [ ] Zero secrets, API keys, `.env*` files, or private customer data committed
- [ ] Input validation uses strict `zod` schemas and database tables enforce fail-closed Supabase RLS (`auth.uid()`)
- [ ] Local verification passed:
  - `npm run check:brand`
  - `npm run typecheck`
  - `npm run lint`
  - `npm test`
  - `npm run build`

# Contributing to Logic Intelligence Technologies

Thank you for helping improve the **Logic Intelligence Technologies** platform, **Logic Super Intelligence (`Logic SI`)**, **Universal MCP Server**, and **Logic CLI**.

---

## Development Setup

```bash
git clone https://github.com/vikashsaravanann/logicintelligencetechnologies.git
cd logicintelligencetechnologies
npm install
cp .env.example .env.local
npm run dev
```

---

## Engineering & Security Standards

1. **Strict TypeScript:** Avoid `any` unless strictly justified at external boundaries. All changes must pass `npm run typecheck`.
2. **Input Validation (Zod):** Every API route and server action must validate inputs with strict Zod schemas.
3. **Fail-Closed Authorization & RLS:**
   - All user-owned tables in `supabase/migrations/` must enable Row-Level Security (`auth.uid() = user_id`) and revoke `anon` privileges.
   - Never expose `SUPABASE_SERVICE_ROLE_KEY`, SMTP passwords, Cashfree secrets, or private keys in client components or git commits.
4. **Never Commit Secrets:** Keep `.env*` local (only `.env.example` with safe placeholders is tracked).
5. **Brand Invariants:** Always use `Logic Intelligence Technologies` (never append `Private Limited` or `Pvt. Ltd.`), reference the active 3-model lineup (`Logic Opus 0.1`, `Logic Cadence 0.1`, `Logic Symphony 0.1`), and run `npm run check:brand`.

---

## Pull Request Workflow

1. Create a focused branch from `main` (e.g., `feat/my-improvement` or `fix/issue-slug`).
2. Write clean, modular TypeScript/React code and add or update unit tests under `tests/`.
3. Run the complete local verification suite before opening a PR:

```bash
npm run check:brand && npm run typecheck && npm run lint && npm test && npm run build
```

4. Fill out the [Pull Request template](.github/PULL_REQUEST_TEMPLATE.md) clearly describing what changed, why, and how it was verified.

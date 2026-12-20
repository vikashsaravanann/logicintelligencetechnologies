# Engineering Charter — Logic Intelligence Technologies

Every contributor and AI coding agent working in this repository **must** follow these non-negotiable engineering standards:

## 1. Non-Negotiable Brand & Product Invariants
- **Company Name:** Always **`Logic Intelligence Technologies`** (or `LIT`). NEVER append `"Private Limited"` or `"Pvt. Ltd."`.
- **Active 4 Products:** **`Logic Voice`**, **`Groundline`**, **`Campus Drivers`**, and **`Health Care`** (two words; never prefix `"LIT"` to `"Smart Hospital Platform"`). Keep VoiceShield excluded from public company pages.
- **Active `/logic` Model Names:** **`Logic Swift 1.0`**, **`Logic Core 1.0`**, **`Logic Prism 1.0`**, **`Logic Forge 1.0`**, **`Logic Apex 1.0`** (old ids `opus`/`cadence`/`symphony` remain accepted as aliases).
- **No Unapproved Promises or Public Repo Leaks:** Never advertise `"Free demo"`, `"Free trial"`, or `"Free"` services; never add GitHub source links onto public marketing/product pages; never fabricate certifications (e.g., ISO/IEC 42001 or SOC 2) unless actually certified.

## 2. Plan-Before-Code & Prove-Every-Fix Discipline
1. Inspect existing code paths and schemas before editing — never guess column names, API shapes, or test harnesses.
2. **Prove every bug fix with a test:** Write a failing test or assertion reproducing the bug first, apply the minimal clean fix, and verify it passes cleanly.
3. Run the **Pre-Deploy Regression Gate** before every push:
   - `npm run typecheck`
   - `npm run lint` (includes Modular Monolith import boundary rules)
   - `npm run check:brand`
   - `npm run test` (includes `fast-check` property tests)
   - `npm run test:simulations` & `npm run test:security`
   - `npm run build`

## 3. 8-Question Functional Code Review Checklist (Mandatory on Financial, Billing & AI Code)
Before approving or merging code touching money, GST, quotations, CSC splits, quotas, or retries:
1. Does the function mutate any input object or array (`sort`, `push`, `splice`)? -> Use `Readonly<T>` / `ReadonlyArray<T>`.
2. Are side effects (`db`, `fetch`, `sendEmail`, `Date.now()`, `Math.random()`) mixed inside pure calculations? -> Pure Core, effects at the edge!
3. Given identical inputs, does it always produce identical outputs?
4. Is every external write / charge protected by a strict **`idempotencyKey`** (never wrapping non-idempotent POST/payment/email mutations inside blind retries — and never retrying timed-out writes without an idempotency key)?
5. Do malformed/negative/NaN inputs return typed Errors/Results (`MoneyResult<T>`) instead of silent `0` defaults?
6. Is there zero shared mutable state across serverless requests (use Redis/Supabase)?
7. Is money computed strictly in **exact integer paise / cents** (never binary float)?
8. Are date/timezone operations (`Asia/Kolkata`) explicit and passed cleanly?

## 4. Data Access, Sandbox & SQL Safety Rules
- **Session-Bound Auth First (Pre-Retrieval):** Resolve signed-in `user.id` and permissions strictly BEFORE calling RAG retrieval, account lookups, or memory stores. Never trust user-typed emails/IDs in prompts.
- **RLS & PII Masking:** Enforce fail-closed Supabase RLS (`auth.uid() = user_id` / `service_role`) and query masked DB views so human Staff & `/logic` AI obey identical column restrictions.
- **Markdown Exfiltration:** Never render untrusted external `<img>` URLs inside AI Markdown output (`LogicMarkdown.tsx`).
- **SQL Migrations & Queries:** Always run a matching `SELECT` preview before any manual/scripted `UPDATE` or `DELETE` with the same `WHERE` clause; use `IS NULL` / `IS NOT NULL` (never `= NULL`); use `LEFT JOIN` when parent rows with 0 children must stay visible; avoid `SELECT *` on wide/growing tables; enforce `LIMIT` pagination.

## 5. Architecture Boundaries & Rust-Under-Python Escalation Rule
- Stay **Modular Monolith** (`src/modules/<domain>/index.ts`); cross-module private imports fail ESLint.
- Never deploy Kubernetes or `LlamaIndex.TS` (archived); keep AI tools framework-free behind one retrieval handshake.
- Standardize Python services (`services/`) on `uv`, `Ruff`, `pydantic>=2.0`, `tiktoken`, and `safetensors` ONLY.
- **`PyO3` + `maturin` Escalation Rule:** Only port Python to Rust if profiling real data confirms a CPU bottleneck: (1) profile first, (2) cross boundary in large batches (never per-item in loops), (3) release the GIL, (4) build Linux/macOS wheels in CI, and test logic parity.

## 6. Git & Deploy Workflow
See [docs/GIT_WORKFLOW.md](docs/GIT_WORKFLOW.md) (`pull.ff only`, `--force-with-lease`, never rewrite shared `main`, undo pushed issues with `git revert`, hotfix via `git cherry-pick -x`).

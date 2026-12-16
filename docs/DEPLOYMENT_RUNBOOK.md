# Logic Intelligence Technologies — Deployment & Hotfix Runbook

**Scope:** Corporate Platform (`logicintelligencetechnologies.in`), `/logic` (Logic Super Intelligence), `/logicvoice/*`, `/groundline/*`, and Admin/Staff/Client Portals.

---

## 1. Staging → Production Promotion Workflow

1. **Feature / Fix Branches:** Develop on a short-lived feature branch and open a Pull Request targeting `staging` (or `main`).
2. **Automated CI Gate (`.github/workflows/ci.yml`):** Every push and PR runs:
   - `npm ci --prefer-offline`
   - `npm run typecheck` (`tsc --noEmit`)
   - `npm run lint` (`eslint`)
   - `npm run check:brand`
   - Tracked-source secret leak scan
   - `npm run build` (`next build`)
   - `npm run test:unit` & `npm run test:integration`
   - `npm run verify:environment`
3. **Preview / Staging Verification:** Vercel builds Preview deployments automatically per branch/PR with isolated environment variables. Verify `/api/health` and `/api/health/ready` return HTTP `200` before merging to `main`.
4. **Database Migrations (Expand-Only):**
   - Never drop live columns/tables in a release with active traffic.
   - Apply additive SQL migrations from `supabase/migrations/` and verify with `npm run test:db`.
5. **Production Promotion:** Merge to `main` triggers `.github/workflows/production.yml` and Vercel production deployment to `https://www.logicintelligencetechnologies.in`, followed by `/api/health` verification and `npm run smoke:test`.

---

## 2. 1-Click Rollback (Vercel & GitHub)

### Option A — Instant Vercel Dashboard / CLI Rollback (< 30 seconds)
1. Open Vercel Dashboard → `logicintelligencetechnologies` (`prj_Oij4lC7BxRmiAcxim3REtNuNms0y`) → **Deployments**.
2. Locate the last known healthy Production deployment and click **⋯ → Instant Rollback** (or run `vercel rollback <deployment-url>`).
3. Verify `GET https://www.logicintelligencetechnologies.in/api/health/ready` returns `200`.

### Option B — Automated Workflow Rollback
Trigger `.github/workflows/rollback.yml` via GitHub Actions `workflow_dispatch` if a git revert + redeploy is required.

---

## 3. Safe `git cherry-pick` Production Hotfixes

When `staging` has unshipped work and `main` requires an urgent isolated fix:

```bash
# 1. Start from latest production main
git checkout main
git pull origin main
git checkout -b hotfix/<short-slug>

# 2. Cherry-pick ONLY the verified fix commit(s) cleanly
git cherry-pick -x <commit-sha>

# 3. Validate locally before pushing
npm run typecheck && npm run lint && npm run test:unit && npm run build

# 4. Push, open PR -> main, wait for CI green, merge, and back-merge main -> staging
git push origin hotfix/<short-slug>
```

---

## 4. Serverless, Load Balancing & Outbound Resilience

- **Edge Load Balancing & TLS:** Vercel Edge Network terminates TLS, handles Anycast routing/load balancing across regions, and enforces `next.config.ts` security headers (`HSTS`, `X-Content-Type-Options`, `Permissions-Policy`, `X-Frame-Options`, `COOP`, CSP Report-Only) and `Cache-Control: private, no-store` on all authenticated/private routes.
- **Render Reconcile Worker:** `render.yaml` + `scripts/render-reconcile-worker.mjs` runs behind Render's TLS reverse proxy with `/health` liveness probing and `CRON_SECRET` authentication.
- **Circuit Breakers & Timeouts:** `src/lib/ops/metrics.ts` and `src/lib/ai/circuit-breaker.ts` enforce bounded outbound timeouts and circuit-breaker cooldowns for upstream AI/payment calls.

---

## 5. Architecture Decisions (Why Certain Tools Are Intentionally Excluded)

| Concept | Status | Rationale on LIT Stack |
|---|---|---|
| **Kubernetes / Heavy Self-Hosted Docker Clusters** | Intentionally Skipped | Vercel Serverless + Render managed Node services handle autoscaling, TLS, and rollbacks with zero cluster maintenance overhead. |
| **Kafka / RabbitMQ Clusters** | Intentionally Skipped | Superseded by Supabase Transactional Outbox (`email_outbox`) + Cron/Render workers + DLQ (`/admin/automations/dead-letter`). |
| **DynamoDB / Premature Database Sharding** | Intentionally Skipped | Supabase PostgreSQL with composite + BRIN time-series indexes (`20261216210000_infra_rpc_indexes_partitioning.sql`) and atomic RPCs handles current and projected scale cleanly. |
| **FTP** | Intentionally Skipped | Obsolete/insecure; superseded by HTTPS Git deploys and private Supabase Storage Signed URLs with magic-byte validation. |
| **TensorFlow / PyCharm** | Intentionally Skipped | Inference runs via OpenRouter/Groq/Anthropic APIs in TypeScript/Next.js; no Python ML training runtime in this web repository. |

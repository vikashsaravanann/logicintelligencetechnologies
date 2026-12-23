# Rollback & failure-testing runbook

Logic Intelligence Technologies website (Next.js on Vercel, Supabase, Upstash Redis, Cashfree, SMTP).

## 1. What each dependency is allowed to do when it fails

| Dependency | Class | Behaviour when down or slow |
|---|---|---|
| Supabase Auth / sessions / RLS | Must work now | Fail closed: private pages redirect to login, Super Admin routes return 404. Never served from a shared cache (`private, no-store`). |
| Cashfree order creation | Must work now | 10 s timeout + circuit breaker. Checkout shows an honest error, keeps the typed details, offers WhatsApp. Never marks an order paid without a verified webhook or a server-side order check. |
| Cashfree webhook verification | Must work now | Bad or missing signature → rejected. The reconcile cron re-checks unpaid orders with Cashfree directly. |
| Transactional email (SMTP) | Can wait | Written to `email_outbox` (idempotency key per email). Drained every 30 min (GitHub Actions) plus daily (Vercel cron). Backoff with jitter, max 5 attempts, then marked failed for review in Admin. |
| AI chatbot providers | Degradable | 22 s timeout. Circuit breaker opens after 5 failures in 60 s for 30 s; the chat then answers instantly from its built-in knowledge fallback (with phone/WhatsApp contact) instead of waiting. |
| Upstash Redis (rate limits) | Must work now in production | Rate limiter fails closed in production (requests are refused rather than left unlimited). The circuit breaker fails open (never blocks a call on its own). |

## 2. Rolling back a bad deploy (about 1 minute)

1. Vercel dashboard → Project → Deployments → pick the last good **Production** deployment → **⋯ → Promote to Production** (instant, no rebuild).
   CLI alternative: `vercel rollback <deployment-url>`.
2. Fix forward on the branch, then fast-forward `main` as usual.
3. Environment variable mistakes: change the value in Vercel → Settings → Environment Variables, then **Redeploy** the current production deployment (env changes only apply to new deployments).
4. Database migrations are forward-only. A bad migration is fixed by a new migration, never by editing an applied one.

## 3. Failure-injection checklist (run on a Vercel Preview, never on production)

For each row, test both **down** (wrong host or credential) and **slow** (point the host at an endpoint that hangs, for example `https://httpbin.org/delay/30`).

| Test | How to inject | Expected result |
|---|---|---|
| SMTP down | Set `SMTP_HOST` to an invalid host on the Preview | Form and payment succeed; email rows sit in `email_outbox` as `retrying`; restoring the host and running the drain sends each email exactly once. |
| SMTP slow | Point `SMTP_HOST` at a black-hole IP | Request still returns within its timeout; email queued, not lost. |
| AI provider down | Set the provider key to an invalid value | After 5 failures the breaker opens; the chat answers from its built-in fallback within ~1 s. |
| AI provider slow | Point the provider base URL at a delayed endpoint | Answer times out at ~22 s once, then fallbacks are instant while the breaker is open. |
| Cashfree down | Set the Cashfree API base to an invalid host | Checkout shows "payment could not be started", the form keeps its values, no order is marked paid. |
| Redis down | Unset the Upstash variables on the Preview | Rate-limited routes return 429 (fail closed); pages still load. |
| Auth outage | Invalid Supabase anon key on the Preview | Private routes redirect to login or return 404; no private data is shown. |

After each test: restore the variable, redeploy the Preview, and confirm normal behaviour.

## 4. Live header checks after every deploy

```bash
curl -sI https://www.logicintelligencetechnologies.in/ | grep -iE 'x-vercel-cache|cache-control|strict-transport'
curl -sI https://www.logicintelligencetechnologies.in/profile | grep -iE 'cache-control|x-robots-tag'   # expect private, no-store + noindex
curl -s  https://www.logicintelligencetechnologies.in/robots.txt | head
curl -s  https://www.logicintelligencetechnologies.in/llms.txt | head -5
```

## 5. Why there is no Kubernetes or Docker in production

Vercel already provides global load balancing, TLS termination, autoscaling and instant rollback; Supabase and Upstash are managed. Adding containers or an orchestrator would add cost and moving parts without improving reliability at the current scale. Revisit only if a long-running worker is needed that Vercel Functions, Schedules or Queues cannot host.

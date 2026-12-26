# What runs by itself

Everything on this page works today. The old workflow server, its workflows and its admin page were removed on 27 December 2026.

| What | When | Where | What it does |
| --- | --- | --- | --- |
| LIT — Core CI & Quality Gate | Every push | GitHub Actions, `ci.yml` | Types, lint, wording, tests, build |
| LIT — Production Deployment | After a green gate on `main` | GitHub Actions, `deploy-production.yml` | Builds on GitHub and publishes to Vercel |
| LIT — Scheduled Operations | Planned twice an hour, but GitHub really runs it only a few times a day | GitHub Actions, `scheduled-ops.yml` | Sends queued emails, then runs what is due: reminders, connection check, a look whether filters block our own domain, sitemaps, search check, clean-up of old logs. The email queue also reads the inbox |
| Email queue, payment check | Once a day | Vercel Cron, `vercel.json` | A second safety net for emails, and Cashfree orders compared with our own |
| LIT — Leads Recheck | On the 1st and the 15th | GitHub Actions, `leads-recheck.yml` | Opens every website of Admin › Leads Sheet again and writes the result into the sheet |
| LIT — Logic Auto-Learning, GPU Fine-tune | Every week | GitHub Actions, `logic-auto-learning.yml`, `logic-gpu-finetune.yml` | Trains with chats whose owners agreed |
| LIT — AI & RAG Evaluation | Every week | GitHub Actions, `ai-rag-eval.yml` | Asks fixed questions and compares the answers |
| LIT — Security & Dependency Audit | Every week | GitHub Actions, `security-audit.yml` | Looks for packages with known holes |
| LIT — Keep Logic Voice awake | Every ten minutes | GitHub Actions, `keep-logic-voice-awake.yml` | Calls the voice server, so that it does not fall asleep |

Started by hand: `release-desktop.yml`, `release-mobile.yml` and `rollback.yml`.

## Rules

- This repository and its logs are public. No job prints names, addresses, chat texts or keys.
- Jobs that need the website send `CRON_SECRET` or `OUTBOX_DRAIN_SECRET` as a bearer token (`src/lib/ops/cron-auth.ts`).
- Vercel Hobby gives four hours of active processor time a month. Long work runs on GitHub, and the website only hands out the list and stores the result.
- GitHub pauses schedules when a repository has no activity for 60 days. Any push, or "Enable workflow" on GitHub, starts them again.
- A failed job sends an email from GitHub. Failures inside the website are written to `app_errors` and reported to the founder.

## The check of the leads

`scripts/leads-recheck.mjs` opens each website once as a phone does, and `scripts/leads-recheck/judge.mjs` decides. "Repaired" is written only when the page really opened and the fault is gone. A robot check, an empty page or a closed `robots.txt` gives "Not clear". When more than a third of the websites do not open, nothing is stored, because then the connection is the problem.

A trial without storing anything: `LIST_FILE=list.json OUT_FILE=result.json node scripts/leads-recheck.mjs`. Keep both files outside this repository.

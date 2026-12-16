---
name: lit-qa-50point
description: Run Logic Intelligence Technologies' 50-point quality, brand, RLS security, and 5-viewport (Mobile to TV) UI verification gate before releases. Do NOT use for quick single-typo edits.
---

# LIT 50-Point Release QA Skill

1. Verify non-negotiable brand invariants via `npm run check:brand`.
2. Verify strict TypeScript, ESLint Modular Monolith boundaries, and Python Ruff lint.
3. Run property-based money tests, security governance tests, multi-turn LangGraph scenarios, and chaos staging latency checks.
4. Confirm clean layout across 390px, 768px, 1280px, 1440px, and 1920px viewports (`scripts/customer-staging-qa.mjs`).

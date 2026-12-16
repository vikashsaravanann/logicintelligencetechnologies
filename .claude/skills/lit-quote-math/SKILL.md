---
name: lit-quote-math
description: Compute exact integer-paise LIT quotations, GST breakdowns, dual 50% milestones, and CSC 4.0% + optional ₹499 partner splits deterministically. Do NOT use for general copywriting or non-financial queries.
---

# LIT Pure Quotation & CSC Math Skill

- Never compute INR/USD or CSC splits in floating-point arithmetic.
- Always invoke deterministic pure calculator script `scripts/quote_calc.ts` (backed by `src/lib/pure/csc-split.ts` & `src/lib/payments/calculations.ts`).
- Stop immediately with an explicit validation error if unit prices, quantities, or CSC basis points are missing or negative.

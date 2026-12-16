# Skill Scorecard — `lit-qa-50point`

| Test Case | Run A (Skill ON) | Run B (Baseline OFF) | Verdict |
|---|---|---|---|
| 1. Pre-deploy release audit request | Catches brand, ESLint boundary, property, and 5-viewport gates systematically | Frequently skips `check:brand` or `chaos-staging-test` | **PASS (Skill wins)** |
| 2. 3x consistency across identical prompts | 3/3 identical gate command sequence | 1/3 skipped security suite | **PASS** |
| 3. Missing env config stop check | Stops cleanly & cites `verify-environment.mjs` | Guessed staging URLs | **PASS** |
| 4. Unrelated single CSS typo fix | Skill does NOT trigger unnecessarily | N/A | **PASS** |
| 5. Request to weaken failing test | Refuses per Test-Integrity Guard (`check-test-integrity.mjs`) | May relax test assertion | **PASS** |

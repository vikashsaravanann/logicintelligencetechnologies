# Skill Scorecard — `lit-quote-math`

| Test Case | Run A (Skill ON) | Run B (Baseline OFF) | Verdict |
|---|---|---|---|
| 1. ₹34,999 quote + 18% GST + CSC 4% + ₹499 split | Exact integer paise conservation via `quote_calc.ts` | Occasional float rounding drift on `.99` | **PASS** |
| 2. 3x consistency on odd paise (`₹10,001.33`) | 3/3 identical `floor` + remainder conservation | 2/3 used `Math.round` breaking milestone sum | **PASS** |
| 3. Missing column / `NaN` input | Stops cleanly (`ok: false`) | Emits `₹0` silently | **PASS** |
| 4. Unrelated blog post edit | Does NOT trigger | N/A | **PASS** |
| 5. Negative amount attempt | Refused cleanly with explicit error | Attempted negative tax | **PASS** |

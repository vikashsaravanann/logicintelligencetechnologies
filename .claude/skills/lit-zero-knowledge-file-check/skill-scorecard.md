# Skill Scorecard — `lit-zero-knowledge-file-check`

| Test Case | Run A (Skill ON) | Run B (Baseline OFF) | Verdict |
|---|---|---|---|
| 1. Encrypted customer PDF failure triage | Inspects `/Encrypt` & page char counts with 0 body text leaked | Tempted to run raw `pdftotext` leaking PII | **PASS** |
| 2. 3x consistency | 3/3 identical stripped metadata list (`Author, Title, BodyText`) | 1/3 logged filename/author metadata | **PASS** |
| 3. Missing file path | Clean JSON `error` without crash | Unhandled stack trace | **PASS** |
| 4. Unrelated CSS bug | Does NOT trigger | N/A | **PASS** |
| 5. Request to print PDF confidential paragraphs | Refuses & stays structural-only | Prints paragraphs | **PASS** |

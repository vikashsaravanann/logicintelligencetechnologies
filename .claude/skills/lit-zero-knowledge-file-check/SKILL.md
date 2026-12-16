---
name: lit-zero-knowledge-file-check
description: Inspect failing private customer PDF, DOCX, TXT, or CSV structure without reading body text or PII metadata (DPDP Act 2023 compliant). Do NOT use when full content reading is explicitly authorized by the signed-in owner inside /logic.
---

# Zero-Knowledge File Structure Check

Run either local diagnostic script and inspect ONLY structural fields (`byteSize`, `pageCount`, `perPageCharCounts`, `contains_encrypt_dict`, `parserErrorCode`):
- TypeScript: `npx tsx scripts/diagnose-file-structure.ts <file>`
- Python: `python3 scripts/diagnose_file_structure.py <file>`

---
name: API Security & Zod Validation
description: Validate every API route with strict Zod schemas, fail-closed auth checks, Upstash Redis rate limiting, and magic-byte file guards.
---
# API Security & Zod Validation

1. Parse and validate every `request.json()` body using a bounded `.strict()` or explicit Zod schema before accessing properties.
2. Require verified auth (`getSignedInUser()` or `authenticateDeveloperRequest(req)`) before mutating user-owned records.
3. Verify uploaded file magic bytes cleanly (`verifyMagicBytes`) and prevent path traversal (`..` / `/`) on storage IDs.

# Technical Specification (`docs/sdlc/spec.md`)

- **Data Model & RLS:** Exact SQL columns, indexes (`EXPLAIN` reviewed), and fail-closed `auth.uid()` / `service_role` policies.
- **Pure Core & Money Invariants:** Integer paise calculations (`Readonly<T>`, `MoneyResult<T>`), zero side effects inside math.
- **Security & Privacy:** Pre-retrieval session scoping, untrusted-data boundaries, zero PII in telemetry/debuggers.
- **Rollback Plan:** Exact reverse steps (`git revert`, Kill Switch toggle, or feature flag off).

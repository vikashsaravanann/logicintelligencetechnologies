# Execution Plan (`docs/sdlc/plan.md`)

1. **Plan Before Code:** Inspect target files & tests first (`CLAUDE.md` gate).
2. **Prove Every Fix With a Test:** Write failing assertion first -> implement minimal fix -> verify green.
3. **Pre-Deploy Regression Gate:** `typecheck`, `lint`, `check:brand`, `test`, `test:simulations`, `test:security`, `eval-rag-golden`, `build`.

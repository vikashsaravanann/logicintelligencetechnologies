# Git Workflow & Branch Protection Charter — Logic Intelligence Technologies

Standardized team rules to prevent lost commits, rewritten shared history, and bad deploys:

## 1. Safe Local Git Configuration
Set fast-forward / clean rebase defaults locally:
```bash
git config pull.ff only        # or pull.rebase true for feature branches
git config fetch.prune true
```

## 2. Integrating Upstream Changes Mid-Work
1. Always inspect upstream before merging:
   ```bash
   git fetch origin
   git log HEAD..origin/main --oneline
   ```
2. On private feature branches ONLY: rebase or merge cleanly; push exclusively with `--force-with-lease` (NEVER `--force`).
3. **Never rebase `main` or shared branches** that other collaborators/CI track.

## 3. Protected `main` & Reversing Mistakes Safely
- Keep `main` protected (no force push, CI gate required).
- Keep commits small and atomic (one logical fix/feature per commit).
- To undo a pushed commit on `main`: ALWAYS use `git revert <commit-hash>` (or `git revert -m 1 <merge-hash>` for merge commits) — **never** `git reset --hard` + force push on shared history.

## 4. Safe Hotfix Cherry-Pick Protocol
1. Inspect the fix commit first (`git show <hash>`) to confirm it has no hidden dependencies.
2. Cherry-pick cleanly onto the target release branch preserving provenance:
   ```bash
   git cherry-pick -x <hash>
   ```
3. Run the full verification gate (`typecheck`, `lint`, `test`, `build`) before pushing.

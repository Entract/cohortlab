# AGENTS.md

## Project mission
Build CohortLab, a local Electron research workstation and persistent Codex research workspace that compiles hypotheses into auditable longitudinal analyses over NLSY79. NLSY97 and cross-cohort work are post-hackathon scope.

## Read first
Before implementation, read in order:

1. `plan/docs/SPEC.md`
2. `plan/docs/RULES.md`
3. `plan/docs/01_VISION_AND_POSITIONING.md`
4. `plan/docs/06_SYSTEM_ARCHITECTURE.md`
5. `plan/docs/05_RESEARCH_INTEGRITY_AND_GOVERNANCE.md`
6. the document relevant to the active task.

## Working method
- Work from the dependency-aware Alepou board in `plan/tasks.json`.
- Keep `main` runnable.
- Commit after each coherent verified task.
- Record commit SHA, tests, changed files and known issues in the task result.
- Do not begin broad refactors while a vertical slice is incomplete.
- Prefer a single complete path over parallel unfinished features.

## Technical defaults
- TypeScript strict mode.
- Electron context isolation on; renderer Node integration off.
- React renderer.
- Typed IPC with schema validation.
- SQLite for app state, DuckDB/Parquet for analysis.
- No raw dataset files in Git.
- Synthetic fixtures for CI.
- All filesystem writes atomic where practical.
- Analysis uses approved deterministic TypeScript/SQL operators; unrestricted model-generated code execution is out of scope.

## Research defaults
- No analysis without protocol version.
- No numeric result authored by the model.
- Record source RNUMs and survey years for mappings.
- Keep special missing codes distinct.
- Validate temporal order.
- Label associational findings accurately.
- Preserve weighted and unweighted counts.

## Verification commands
Define and maintain commands equivalent to:

```bash
npm run lint
npm run typecheck
npm test
npm run test:integration
npm run build
npm run package:win
```

If a command is not yet implemented, create it early rather than documenting a fictional command.

## Handoff packet
At the end of every substantial session update a handoff file containing:

- objective;
- implementation state;
- architecture decisions;
- active dataset hashes if available;
- latest commit;
- passing/failing tests;
- known defects;
- exact next action.

## Prohibitions
- Do not commit the full NLS archives.
- Do not embed API keys.
- Do not make the renderer a privileged shell.
- Do not hide cached/prepared mode.
- Do not change protocol rules to make a result more significant.
- Do not claim full complex-survey inference unless implemented and tested.

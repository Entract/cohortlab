# Alepou Bootstrap

## Project name
`CohortLab`

## Project objective
Build a judge-runnable Windows Electron desktop research workstation with embedded Codex App Server, local NLSY79/NLSY97 ingestion, protocol-driven longitudinal analysis, provenance and report export before the OpenAI Build Week submission deadline.

## Repository recommendation
Create a new private repository, for example `Entract/CohortLab`. Keep it distinct from MariaMail and Alepou. Do not place the raw NLS ZIPs in the repository.

## Seed files
Copy this entire planning pack to the repository root before starting the implementation session. Add the downloaded archives to a local ignored directory such as:

```text
data/raw/nlsy79/
data/raw/nlsy97/
```

or retain them in a separate local folder and register paths in a non-committed developer config.

## Alepou rules

- Use GPT-5.6 Sol at extra-high reasoning for the main implementation worker.
- Prefer one long-lived worker with task-level verification.
- Do not allow the worker to spend the first session rewriting the plan.
- Require commit plus SHA for every completed task.
- Require tests and a manual smoke note.
- Preserve a runnable vertical slice.
- Use the task dependencies from `tasks_seed.json`.
- Keep the initial focus on the prepared NLSY79 fertility loop.

## Initial Alepou prompt

> Read `SPEC.md`, `RULES.md`, `AGENTS.md`, all numbered planning documents, and `tasks_seed.json`. Create a dependency-aware implementation board without deleting requirements. Begin with repository/bootstrap tasks and work toward the first complete NLSY79 fertility vertical slice before generalising to NLSY97. Use a single durable Codex implementation session where possible. For every task: implement, test, manually verify, commit, record SHA and update the handoff state. Do not commit raw NLS data. Do not expose a terminal-first evaluator experience. Do not claim causal inference. Stop only for a genuine product-owner decision or an external credential/data blocker.

## First owner decisions

The build can start with these defaults and revisit them later:

- Working name: CohortLab.
- Category: Work & Productivity.
- Repository: private during Build Week.
- Primary platform: Windows x64.
- Raw data: locally attached official ZIPs.
- Product state DB: SQLite.
- Analytical engine: DuckDB + Parquet.
- UI: Electron + React + TypeScript.
- Runtime: embedded/supervised Codex App Server.
- Report: HTML + Chromium PDF.

## Human checkpoints

1. Approve initial visual direction after shell is functional.
2. Confirm actual NLS full-archive filenames and import behaviour.
3. Review the full-archive fertility protocol before the first real run.
4. Approve the cross-cohort demonstration after variable audit.
5. Review evaluator packaging and video storyboard.
6. Supply the final `/feedback` session ID and Devpost credentials manually.

---
category: orchestrator
---

# CohortLab Rules

These rules are binding for implementation unless explicitly changed by the project owner.

1. **The model plans; deterministic code computes.** Never display model-invented counts, estimates or p-values.
2. **No silent research decisions.** Variable mappings, exclusions, recodes, weights and model choices must be visible and versioned.
3. **Freeze before execution.** Every non-trivial run uses an immutable protocol version.
4. **Preserve source archives.** Never edit or delete the user’s original ZIP.
5. **Local-first data custody.** Respondent-level data stay local by default.
6. **Metadata is not respondent data.** Prefer sending variable documentation and bounded aggregates to Codex.
7. **No causal overclaim.** Claim language must match the design state.
8. **Post hoc is labelled.** Changes after results are visible create a new exploratory protocol version.
9. **Missing codes remain distinct.** Refusal, don’t know, valid skip, out-of-universe and structural absence cannot be collapsed without an explicit transformation.
10. **Temporal order is validated.** Covariates measured after exposure are not baseline confounders.
11. **Prepared results are labelled.** Never imply a cached run executed live.
12. **Every claim has evidence.** Reports link claims to result objects and source artifacts.
13. **No raw NLS data in Git.** Use acquisition instructions, checksums, fixtures and derived non-sensitive artifacts.
14. **The app must remain runnable.** Preserve a working main branch after each milestone.
15. **No terminal-first judge experience.** Launch into a desktop welcome screen.
16. **No unnecessary infrastructure.** Prefer SQLite/DuckDB and local jobs over distributed services.
17. **One durable implementation agent.** Use task phases and review modes before creating unnecessary agent swarms.
18. **Tests are part of each task.** A feature is incomplete without verification.
19. **Failures retain evidence.** Keep logs and partial-stage diagnostics for recovery.
20. **Do not optimise for confirming the hypothesis.** Null, attenuated and contradictory results are valid outputs.
21. **NLSY79 only for Build Week.** NLSY97 and cross-cohort functionality remain post-hackathon scope.
22. **Conversation proposes; structured state governs.** Chat cannot silently approve mappings, mutate protocols or alter results.
23. **AI never reads the complete respondent matrix.** Model access is limited to metadata, documentation, approved state, disclosure-controlled aggregates and validated result objects.
24. **Only approved columns are extracted.** Preserve the full ZIP and create immutable narrow caches keyed by source and column-set identity.
25. **No arbitrary generated-code execution.** Approved typed protocols select trusted TypeScript/SQL operators.
26. **Hierarchy provenance is explicit.** Source, curated and inferred catalogue assertions must remain distinguishable.
27. **Ingestion, extraction and analysis timing are separate.** Never market cached analysis speed as clean-import speed.

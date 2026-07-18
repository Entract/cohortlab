---
category: orchestrator
---

# CohortLab Planning Pack

**Working title:** CohortLab

**Positioning:** From hypothesis to auditable longitudinal evidence.

**Hackathon dataset:** NLSY79 public-use full-cohort archive.

**Primary platform:** Windows-first Electron desktop application with a version-pinned Codex App Server and deterministic TypeScript/SQL analysis runtime.

This directory is the approved implementation contract for the OpenAI Build Week project.

## What CohortLab is

CohortLab is first a structured longitudinal-data catalogue, retrieval system and Codex research workspace. Its central interface is a persistent project conversation where users discuss hypotheses, save ideas, locate variables, review mappings and protocols, run bounded studies, and discuss outputs.

The conversation does not replace research state. Dataset registrations, variable families, mapping decisions, protocol versions, runs, findings and evidence are durable structured objects that remain visible and inspectable beside the conversation.

CohortLab is not a generic chatbot over a respondent table. The model never receives the complete respondent matrix and cannot invent mappings, silently alter cohorts, execute arbitrary generated code or author numerical results. Codex and GPT-5.6 reason over metadata and bounded aggregates; approved typed protocols compile to deterministic TypeScript/SQL operators executed by DuckDB.

## Planning documents

1. `01_VISION_AND_POSITIONING.md` — product thesis, audience and boundaries.
2. `02_HACKATHON_STRATEGY.md` — Build Week scope, judging story and time-box.
3. `03_PRODUCT_REQUIREMENTS.md` — functional and non-functional requirements.
4. `04_USER_JOURNEYS_AND_UX.md` — conversation-first desktop experience.
5. `05_RESEARCH_INTEGRITY_AND_GOVERNANCE.md` — epistemic and privacy safeguards.
6. `06_SYSTEM_ARCHITECTURE.md` — Electron, storage, process and runtime boundaries.
7. `07_DATA_INGESTION_AND_STORAGE.md` — immutable archive registration, metadata ingestion and narrow extraction.
8. `08_METADATA_AND_SEMANTIC_VARIABLE_GRAPH.md` — hierarchical catalogue, families and retrieval.
9. `09_STUDY_DESIGN_COMPILER.md` — question-to-protocol compilation and approval.
10. `10_COHORT_AND_EXPOSURE_ENGINE.md` — cohort flow and longitudinal construction.
11. `11_STATISTICAL_ANALYSIS_ENGINE.md` — bounded descriptive and adjusted analyses.
12. `12_CODEX_APP_SERVER_AND_AGENT_ORCHESTRATION.md` — Codex runtime and bounded tools.
13. `13_REPORTING_PROVENANCE_AND_ARTIFACTS.md` — findings, reports and evidence bundles.
14. `14_INITIAL_DEMONSTRATIONS_NLSY79.md` — the two NLSY79 demonstrations.
15. `15_IMPLEMENTATION_TESTING_AND_RELEASE.md` — work breakdown, verification and packaging.
16. `16_BUILD_WEEK_DEMO_AND_SUBMISSION.md` — video, README and judging package.

Supporting documents are `SPEC.md`, `RULES.md` and `SOURCES.md`. Repository instructions live at `AGENTS.md`. Original generated task/bootstrap inputs are retained under `plan/source/cohortlab_planning_pack/` for audit history.

## Hackathon build target

The approved build will:

- preserve the official NLSY79 ZIP unchanged and register it by SHA-256;
- ingest documentation and variable metadata into SQLite FTS;
- display a navigable hierarchy whose source, curated and inferred provenance is explicit;
- support natural-language question → metadata retrieval → family proposal → human approval → typed protocol → bounded execution;
- stream only protocol-authorised reference-number columns into immutable narrow Parquet caches;
- run deterministic DuckDB descriptives and narrow HC3-adjusted models;
- ship one complete contraception/fertility flagship study and one lighter expected-versus-realised family-size study;
- provide a truthful prepared/offline demonstration while retaining a working clean-import path;
- export inspectable findings, HTML/PDF reports and evidence bundles without respondent-level rows.

## Explicit post-hackathon scope

NLSY97, cross-cohort harmonisation, embeddings, unrestricted generated-code execution, advanced statistics, general causal inference, arbitrary datasets and cloud collaboration are deferred.

A smaller complete and trustworthy loop is the governing release principle.

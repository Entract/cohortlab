---
category: release
---

# 02 — Hackathon Strategy

## Submission position

CohortLab enters **Work & Productivity** as an open-source desktop research workspace. It is distinct from MariaMail: CohortLab catalogues longitudinal evidence and governs local research execution, while MariaMail is an operational communications product.

Repository: https://github.com/Entract/cohortlab

## Deadline and rule-sensitive requirements

The submission deadline is July 21, 2026 at 5:00 PM Pacific Time. The entry needs a functioning project, category and description, a public YouTube demonstration under three minutes, a testable repository/build, an English README explaining human/Codex/GPT-5.6 contributions, and the `/feedback` session ID from the principal implementation thread.

The test build must remain free and available through judging. No respondent data, unlicensed media or unsupported research claims may be exposed.

## Product and judging story

### Technological implementation

Show a real Codex product integration rather than decorative chat:

- supervised, version-pinned Codex App Server using GPT-5.6 Sol;
- bounded metadata and protocol tools;
- persistent project conversation;
- real NLSY79 metadata ingestion and hierarchy construction;
- protocol-gated narrow extraction;
- deterministic DuckDB computation;
- evidence-linked reporting.

### Design

The central product experience is a calm persistent research conversation with visible structured objects. A user can move from idea to catalogue evidence, mapping approvals, protocol, execution and findings without using a terminal.

### Potential impact

NLSY79 contains roughly 178,000 variables across decades. CohortLab reduces the documentary and engineering cost of finding defensible longitudinal evidence while preserving expert control.

### Quality of idea

Most AI-data systems assume a useful table already exists. CohortLab works on the harder prior problem: finding documented variable families, defining the cohort and freezing the design before computation.

## Demonstration narrative

1. Start in a persistent project conversation with the contraception/fertility hypothesis.
2. Search the Investigator-style NLSY79 hierarchy and open exact source documentation.
3. Review a proposed pill versus non-hormonal family and its universe warnings.
4. Approve the typed study protocol.
5. Show the resolved  reference-number set and a labelled prepared narrow cache.
6. Execute cohort flow, descriptive analysis and bounded HC3-adjusted models in seconds.
7. Reveal that the raw completed-fertility difference is accompanied by pre-existing fertility-preference differences.
8. Discuss the more cautious interpretation with Codex.
9. Open the lighter expected-versus-realised family-size study.
10. Export and inspect a claim-to-source evidence chain.

The trust moment is that CohortLab weakens an attractive interpretation rather than optimizing for confirmation.

## Scope

### Must ship

- Windows x64 Electron evaluator.
- Persistent project and conversation workspace.
- Safe NLSY79 registration, hashing and clean-import path.
- SQLite metadata catalogue with FTS.
- Visible source/curated/inferred hierarchy provenance.
- Natural-language retrieval and human-approved mappings.
- Typed immutable protocols.
- Protocol-driven narrow Parquet extraction and DuckDB execution.
- Flagship contraception/fertility study.
- Lighter expected-versus-realised family-size study.
- Findings, provenance, HTML/PDF and evidence export.
- Prepared/offline demo, reset and clean-machine instructions.

### Explicitly deferred

- NLSY97 and cross-cohort harmonisation.
- Third prepared investigation.
- Embeddings.
- Arbitrary generated-code execution.
- Unrestricted Python/R.
- Advanced statistics and general causal inference.
- Cloud collaboration, plugin SDK and restricted-use data.
- Arbitrary undocumented datasets.

## Data distribution strategy

The repository contains source code, synthetic fixtures, selected cited metadata where appropriate, aggregate expected results, hashes and validation logic. It does not contain:

- the full NLSY79 archive;
- `data/benchmarks/nlsy79_contraception_fertility.zip`;
- respondent-level narrow extracts;
- caches that contain respondent rows.

Prepared results and caches are labelled. The product retains a working path from an official local ZIP to regenerated metadata and authorised narrow extracts.

## Delivery phases

### Phase A — conversation and catalogue foundation

Create the secure Electron project/chat workspace, local state, NLSY79 metadata ingestion, hierarchical catalogue and retrieval.

### Phase B — governed execution

Add approval-backed protocols, narrow extraction, DuckDB operators, cohort flow and evidence schemas.

### Phase C — Codex and validated studies

Integrate GPT-5.6 Sol through bounded tools, validate both NLSY79 studies against source and benchmark expectations, and connect findings to the conversation.

### Phase D — evaluator readiness

Add reports, prepared mode, packaging, security and performance verification, README, screenshots, video and submission materials.

Keep the main branch runnable after every task.

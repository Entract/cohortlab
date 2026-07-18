---
category: release
---

# 15 — Implementation, Testing and Release

## Delivery model

The live Alepou board uses fourteen meaningful, revertible slices including the planning baseline. Each completed task is one verified commit. Dependencies preserve a runnable vertical path and prioritize the conversation/catalogue experience before broader analysis features.

## Implementation slices

1. **Planning and Git baseline** — approved documents, repository instructions, safe ignore policy, public remote and dependency-aware board.
2. **Electron project/conversation workspace** — secure shell, typed IPC, local migrations, persistent project rail and central conversation.
3. **NLSY79 metadata ingestion** — safe ZIP inspection, registration, SHA-256, SDF/CDB/RNUM parsers, SQLite/FTS and durable progress.
4. **Hierarchy and retrieval** — source/curated/inferred catalogue, variable/family inspector, FTS UI and bounded retrieval.
5. **Question, mapping and protocol approval** — proposal cards, mapping decisions, typed protocol schema, validation, hashing and semantic diff.
6. **Narrow extraction** — approved-RNUM resolver, streaming projector, immutable Parquet cache, atomic recovery and cache identity.
7. **Deterministic analysis** — DuckDB operator registry, cohort flow, missingness, weighted/unweighted descriptives, HC3 models and result schemas.
8. **Codex runtime** — pinned App Server over stdio, GPT-5.6 Sol, generated schemas, bounded local tools, auth and offline state.
9. **Conversational orchestration** — state packets, tool-driven project turns, proposal/approval gates, run/result discussion and audit.
10. **Flagship study** — full/archive benchmark validation, prepared mappings/protocol/cache expectations, sensitivities and prepared result assets.
11. **Lighter study** — expected-versus-realised NLSY79 protocol, mappings, validated results and prepared assets.
12. **Findings and export** — claim verification, findings UI, semantic HTML/PDF, respondent-free evidence bundle and hashes.
13. **Evaluator release** — prepared/offline mode, reset, Windows packaging, security/performance checks and clean-machine verification.
14. **Submission package** — README, screenshots, video, testing instructions, license/data notes and final rules audit.

The active task board is authoritative for exact dependencies and paths.

## Testing layers

### Unit tests

- ZIP path and resource safety;
- SDF/CDB/RNUM parsing;
- FTS token/search behaviour;
- hierarchy provenance and family rules;
- missing-code and universe recodes;
- protocol validation/hash/diff;
- authorised-column resolution;
- HC3/operator fixtures;
- claim and report-value formatting.

### Synthetic integration

Tiny NLS-like ZIPs exercise:

- inspection through metadata ingestion;
- catalogue/hierarchy retrieval;
- mapping and protocol approval;
- narrow column extraction;
- deterministic cohort/analysis;
- prepared and live-state UI;
- export without respondent rows.

CI never requires private NLS files.

### Real-data acceptance

On the local official NLSY79 archive:

- source hash and manifest recorded;
- respondent/variable counts in expected ranges;
- anchor RNUMs and universes parsed;
- common searches return expected families;
- authorised extractor emits no extra columns;
- flagship cohort is non-empty and plausible;
- repeated cached run reproduces aggregates;
- expected-versus-realised study maps and executes;
- source ZIP remains byte-identical.

### Benchmark acceptance

When `data/benchmarks/nlsy79_contraception_fertility.zip` is available:

- verify expected 518-variable structure;
- reproduce committed non-sensitive aggregates within tolerances;
- compare full-archive mappings/cohort definitions;
- explain accepted discrepancies;
- never commit the benchmark or respondent rows.

### UI and workflow tests

- first launch and prepared project;
- create/open persistent conversation;
- attach/fail/retry NLSY79 registration;
- browse/search hierarchy;
- approve/reject mapping;
- validate/fork protocol;
- extraction progress/cancellation/recovery;
- cached analysis in seconds;
- prepared-versus-live labels;
- result/evidence navigation;
- reset and report export.

### Security/privacy tests

- malicious ZIP paths and expansion;
- renderer IPC abuse;
- unapproved path/RNUM/operator requests;
- protocol bypass attempts;
- prompt injection in documentation;
- aggregate small-cell rejection/suppression;
- evidence export respondent-row scan;
- secret and raw-data repository scan.

## CI checks

- formatting;
- lint;
- TypeScript typecheck;
- unit and synthetic integration tests;
- dependency audit;
- secret/raw-data scan;
- license inventory;
- production build;
- Windows package smoke test where runner permits.

Real-data and benchmark tests run locally and produce hashed aggregate acceptance reports.

## Performance gates

Measure separately:

- archive hash/inspection;
- metadata parse;
- FTS/hierarchy build;
- initial narrow extraction;
- cache lookup;
- prepared descriptives;
- bounded regression;
- report render.

Target behaviour:

- UI stays responsive during long jobs;
- common FTS searches return in under one second on the target machine;
- cache lookup is effectively immediate;
- prepared descriptives and narrow models complete in seconds;
- performance claims never include first-time extraction unless explicitly stated.

## Release form

Primary evaluator:

```text
CohortLab-Evaluation-Windows-x64.zip
  CohortLab.exe
  resources/
  README-FIRST.txt
```

It launches without a console or administrator rights where possible.

## Judge modes

### Prepared/offline

Open a validated project conversation, catalogue snapshot, protocols, result objects and reports immediately. All prepared content is labelled.

### Live cached

With a local approved narrow cache, rerun deterministic analyses in seconds without live Codex.

### Clean import

Attach the official NLSY79 ZIP, build metadata, approve a protocol and create a narrow extract. This proves credibility but is not the judge’s fastest first interaction.

## Definition of done

- one complete flagship and one lighter NLSY79 study;
- free-form bounded question-to-execution workflow;
- persistent conversation linked to structured research objects;
- full matrix never exposed to AI;
- no NLSY97 code or claims;
- clean Windows evaluator path;
- prepared/live states truthful;
- reports and evidence export correctly;
- public repository instructions are accurate;
- raw, benchmark, cache and respondent-level files absent from Git;
- principal Codex `/feedback` ID and Build Week history documented;
- demo can be reset and repeated.

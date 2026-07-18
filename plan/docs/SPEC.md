---
category: feature
---

# CohortLab — Normative Specification

## Objective

Build a Windows-first Electron application that combines a structured NLSY79 catalogue with a persistent Codex research conversation. Users move from natural-language questions to approved variable mappings, typed protocols, deterministic longitudinal analyses, traceable findings and exportable evidence.

## Hackathon dataset

The only respondent dataset supported during Build Week is the official NLSY79 public-use full-cohort archive. NLSY97 and all cross-cohort functionality are post-hackathon work.

The source ZIP is registered in place, hashed and never modified. Raw archives, the local 518-variable benchmark, narrow respondent extracts and caches are excluded from Git.

## Central workspace

Each project contains a persistent conversation linked to structured objects:

- saved ideas and hypotheses;
- dataset registration and source hash;
- catalogue searches and documentation reads;
- variable-family proposals and approval decisions;
- immutable protocol versions;
- analysis runs, findings, claims and exports;
- Codex session and audit events.

Conversation can create proposals but cannot silently mutate approved mappings, protocols or completed results.

## Core loop

1. Register and validate the NLSY79 archive.
2. Parse metadata into SQLite and build FTS indexes.
3. Browse or retrieve source, curated and inferred catalogue families.
4. Discuss a question in the project conversation.
5. Review and approve variable-family mappings.
6. Generate, validate and freeze a typed protocol.
7. Resolve the protocol to an authorised reference-number set.
8. Stream only those columns into an immutable narrow Parquet cache.
9. Execute bounded deterministic TypeScript/SQL operators in DuckDB.
10. Review cohort flow, missingness, weighted and unweighted results, diagnostics and limitations.
11. Discuss claim-safe outputs and export HTML/PDF plus an evidence bundle.

## Required architecture

- Secure Electron main/preload/React renderer separation with typed IPC.
- SQLite for projects, conversation, catalogue, protocols and audit state.
- SQLite FTS for metadata retrieval.
- DuckDB and immutable narrow Parquet extracts for analysis.
- Version-pinned Codex App Server over stdio using GPT-5.6 Sol.
- Version-specific generated App Server schemas.
- Bounded local research tools; no unrestricted runtime shell or generated-code execution.
- Prepared offline demonstration mode and a working clean-import path.
- Versioned artifacts and deterministic validation.

## Data and model boundary

The AI must never read the complete respondent matrix. It may receive documentation, metadata, approved protocol state, aggregate distributions subject to disclosure controls and structured result objects. Respondent-level extraction is performed deterministically after protocol approval.

## Required demonstrations

1. **Flagship:** contraception method, fertility preferences and completed fertility in NLSY79, validated against the local 518-variable benchmark.
2. **Lighter study:** expected versus realised family size within NLSY79.

A free-form conversation must demonstrate question → retrieval → family proposal → approval → typed protocol → bounded execution. It is a workflow capability, not a third prepared study.

## Analysis scope

Required operators:

- weighted and unweighted counts, means and proportions;
- missingness and cohort-flow tables;
- raw group differences and uncertainty;
- narrow adjusted linear or linear-probability models;
- HC3 robust standard errors;
- predefined exposure and covariate sensitivities.

No causal language, general causal identification, unrestricted Python/R, advanced model catalogue or full complex-survey variance claim.

## Safeguards

- no silent variable mappings or protocol changes;
- no analysis without an approved immutable protocol;
- no model-authored numeric results;
- no full respondent matrix exposed to the model;
- no mutation or deletion of source archives;
- every headline claim linked to deterministic evidence;
- post-result protocol changes create exploratory versions;
- prepared and cached outputs visibly labelled;
- source, curated and inferred hierarchy provenance shown;
- respondent-level files excluded from Git and exports by default.

## Performance expectations

First-time archive inspection, metadata ingestion and first column extraction may be long-running jobs with visible progress, cancellation and recovery. After an approved narrow extract exists:

- common catalogue searches target sub-second response;
- prepared descriptives and bounded regressions target execution in seconds;
- report navigation and evidence inspection remain interactive.

Prepared demonstrations may use prebuilt aggregate results and local caches, while preserving a tested clean-import route.

## Required evaluator artifacts

- Windows x64 build;
- public source repository;
- accurate setup and dataset-acquisition instructions;
- synthetic fixtures;
- aggregate expected-result fixtures and validation logic;
- clean reset;
- HTML/PDF report and evidence export;
- tests and license inventory;
- `/feedback` session ID;
- Build Week commit documentation.

## Definition of success

A judge can open CohortLab, enter a persistent research conversation, search the NLSY79 catalogue, inspect hierarchy provenance, approve a protocol, run or replay the contraception/fertility study, see the raw association challenged by pre-existing preferences, inspect every evidence link and export a polished report without installing a development toolchain.

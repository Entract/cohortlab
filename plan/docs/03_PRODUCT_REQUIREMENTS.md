---
category: feature
---

# 03 — Product Requirements

## Core user outcome

A user can maintain a persistent research conversation, navigate a structured NLSY79 catalogue and transform a hypothesis into an approved, reproducible longitudinal analysis without exposing the complete respondent matrix to AI.

## Functional requirements

### FR-1 Project and conversation workspace

The application shall persist projects, conversation messages, saved ideas, active investigation context and links to mappings, protocols, runs, findings and reports. A message may propose structured changes but may not silently apply approvals.

### FR-2 Dataset registration

The application shall register the official NLSY79 ZIP without modifying it. Records include absolute path, byte size, SHA-256, detected release, archive manifest, adapter version, registration time and health state.

### FR-3 Safe archive inspection

ZIP contents shall be inspected before use. Absolute paths, traversal, unsupported structure and unsafe resource profiles are rejected or clearly reported.

### FR-4 Metadata-first ingestion

The application shall parse short descriptions, codebooks, universes, value labels, reference-number lists and useful import metadata into SQLite. SQLite FTS shall index documentation without first converting the respondent matrix.

### FR-5 Hierarchical catalogue

The catalogue shall expose exact reference number, question name, title, year, universe, codes, source location, family membership and hierarchy path. Every hierarchy node or family assignment is labelled as source, curated or inferred with supporting evidence and confidence.

### FR-6 Retrieval and documentation

Users and Codex shall retrieve variables by natural language, exact reference number, text, year, universe and hierarchy filters. Results are family-first but retain access to every underlying variable and source excerpt.

### FR-7 Research question intake

Users can discuss questions in the project conversation, start either prepared NLSY79 study, duplicate a protocol or create a constrained free-form investigation.

### FR-8 Mapping proposal and approval

Codex may propose variable families and alternatives. Users must be able to accept, reject or replace mappings after reviewing wording, universe, years, response codes and provenance.

### FR-9 Typed protocol

The application shall materialise population, exposure, comparator, outcomes, time, covariates, weights, missingness, analysis operators, sensitivities and claim policy in a validated schema.

### FR-10 Human execution gate

No non-trivial analysis executes until mappings and a protocol version are approved and frozen. Prepared demonstrations remain visible and reviewable even when pre-approved.

### FR-11 Narrow extraction

The approved protocol shall resolve to an explicit authorised reference-number set. CohortLab streams only those respondent columns into an immutable narrow Parquet cache identified by source, column-set, adapter and transformation hashes.

### FR-12 Cohort construction

Trusted TypeScript/SQL operators shall produce ordered cohort-flow steps with included, excluded, missing, weighted and unweighted counts. All recodes and special-value treatments are versioned.

### FR-13 Analysis execution

DuckDB shall execute bounded weighted and unweighted descriptives, missingness, group differences, narrow adjusted models and HC3 standard errors. Numeric results always originate from deterministic execution.

### FR-14 Findings and conversation

Results shall appear as validated result and claim objects. The conversation can explain and challenge these objects but cannot edit their numeric values. Users can click from claims to tables, SQL, protocol decisions and source metadata.

### FR-15 Report and evidence export

The application shall export semantic HTML, Chromium PDF where available, and a machine-readable evidence bundle containing protocols, mappings, cohort flow, deterministic SQL, results, figures, audit events, environment and hashes. Respondent-level data are excluded by default.

### FR-16 Audit trail

The application shall record model requests and responses, bounded tool calls, documentation reads, mapping decisions, protocol revisions, compiler operations, executions, validations, claim reviews and exports.

### FR-17 Prepared scenarios

The app shall ship one complete contraception/fertility flagship study and one lighter expected-versus-realised family-size study, both using only NLSY79.

### FR-18 Reset and recovery

The evaluator can reset project/run state and prepared demonstrations without deleting the registered source ZIP. Interrupted ingestion or extraction leaves diagnosable state and can restart safely.

## Non-functional requirements

### NFR-1 Data custody

Raw and derived respondent rows stay local. The model runtime may receive metadata, documentation, approved protocol state, disclosure-controlled aggregates and structured results, never the complete respondent matrix.

### NFR-2 Reproducibility

Identical source hash, adapter/compiler versions, protocol and random seed should produce materially identical cohort counts and estimates.

### NFR-3 Performance

First metadata ingestion and first column extraction are explicitly long-running operations with progress. After metadata indexing, common searches target sub-second response. Once a narrow extract exists, prepared descriptives and bounded regressions target execution in seconds.

### NFR-4 Recoverability

Long-running jobs are cancellable and safely restartable. Outputs are written to temporary locations, validated and committed atomically.

### NFR-5 Transparency

No generated mapping, inferred family, default or warning is hidden in a log. Prepared versus live execution is always visible.

### NFR-6 Security

The renderer has no Node or shell authority. Runtime research sessions use bounded tools. No unrestricted generated code is executed. ZIP safety, prompt-injection boundaries, IPC schemas and path authorization are tested.

### NFR-7 Accessibility

Primary flows support keyboard navigation, readable contrast, scalable text and non-colour status indicators.

### NFR-8 Judge readiness

A clean Windows x64 machine can launch the evaluator without separately installing Node, Python, R, DuckDB or PostgreSQL. Live Codex unavailability does not prevent prepared-run inspection.

## Local benchmark

The private benchmark is expected at:

`data/benchmarks/nlsy79_contraception_fertility.zip`

It contains the 518-variable extract used for the initial analysis. It is excluded from Git. Only aggregate expected results and validation logic may be committed.

## Acceptance criteria for the first vertical slice

- NLSY79 source archive registered and validated without mutation.
- Metadata searchable before respondent extraction.
- Contraception and fertility families visible with provenance.
- Prepared mappings and protocol reviewable in the conversation workspace.
- Only approved reference-number columns extracted.
- Baseline cohort and pill/non-hormonal groups produced.
- Raw completed-fertility and baseline-preference comparisons reproduced within documented tolerances.
- Adjusted HC3 model and at least one comparator sensitivity execute.
- Findings contain no causal language.
- Every displayed number links to deterministic evidence.
- Report and respondent-free evidence bundle export successfully.

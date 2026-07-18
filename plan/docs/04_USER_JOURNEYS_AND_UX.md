---
category: feature
---

# 04 — User Journeys and UX

## Experience model

CohortLab is a persistent Codex research workspace grounded in a structured longitudinal catalogue. The project conversation is the central operating surface: users develop hypotheses, save ideas, request catalogue searches, review proposed mappings and protocols, start bounded runs, and discuss outputs.

Conversation remains visibly connected to durable objects. A proposal appears as a reviewable card; approval is an explicit action; completed results cannot be changed by prose. This should feel like a serious research notebook with an expert collaborator, not a generic chat window or an IDE.

## Application structure

### Project rail

- recent and pinned projects;
- NLSY79 dataset health;
- prepared study templates;
- active and completed runs;
- exported reports;
- settings and runtime status.

### Central conversation

- durable message history;
- saved ideas and hypothesis notes;
- streamed Codex activity;
- inline catalogue results;
- mapping and protocol proposal cards;
- run progress and findings summaries;
- explicit approve, reject, revise, fork and inspect actions.

### Research inspector

A contextual panel or drawer displays the structured object selected from conversation:

- variable hierarchy and documentation;
- mapping evidence;
- protocol sections and semantic diff;
- cohort flow and model specification;
- result tables, claim evidence and audit timeline.

The conversation is reconstructed from persisted messages plus current structured state. It must not rely on an in-memory startup snapshot.

## Journey A — first launch and NLSY79 registration

1. The app explains its NLSY79-only hackathon scope and prepared mode.
2. The user can open a prepared project immediately or choose **Attach NLSY79 archive**.
3. CohortLab inspects the ZIP in place, displays files, size and detected release, and computes SHA-256.
4. The user confirms registration.
5. A durable job reports separate stages: metadata parse, FTS indexing, hierarchy construction and validation.
6. Respondent data are not converted during metadata ingestion.
7. The dataset card reports respondents, variable count, years, source hash, metadata health and cache state.

First-time work may continue in the background. The app never opens a terminal window.

## Journey B — catalogue and hierarchy

1. From conversation, the user asks to find contraceptive-method variables around 1982.
2. Codex invokes bounded metadata search and returns ranked families.
3. The inspector opens to the corresponding hierarchy path.
4. Nodes visibly distinguish source-derived, curated and inferred provenance.
5. The user expands a family into exact RNUMs and opens question wording, universe, response codes and source location.
6. Candidate or conflicting members are labelled and never silently treated as equivalent.
7. The user saves the family to the project or requests alternatives.

Users can also browse the hierarchy directly without using AI.

## Journey C — flagship prepared study

1. The user opens **Contraception, preferences and completed fertility**.
2. The conversation explains the question without asserting an answer.
3. Inline cards show population, baseline, exposure, comparator, outcomes, controls and mapping decisions.
4. The user inspects the 1982 method universe and the exclusive-group recodes.
5. The user approves or forks the typed protocol.
6. CohortLab displays the authorised RNUM set.
7. If no matching extract exists, a distinct extraction job streams only those columns and caches a narrow Parquet artifact.
8. Analysis stages then run in seconds: cohort flow, missingness, descriptives, raw differences, adjusted HC3 model and sensitivities.
9. The findings view contrasts the tempting raw result with pre-existing fertility-preference differences.
10. The user discusses interpretation with Codex and opens the claim-to-evidence chain.
11. The user exports a report and evidence bundle.

Prepared mode may skip directly to a validated cache/result set but must say so.

## Journey D — free-form bounded workflow

1. The user asks: “How well did young women’s expected family size predict the number of children they eventually had?”
2. Codex retrieves NLSY79 expectation, parity and age families.
3. The conversation presents alternatives and material warnings.
4. The user accepts, rejects or replaces mappings.
5. A typed protocol card appears with visible defaults.
6. Deterministic validation checks temporal order, coverage and permitted operators.
7. After approval, only the required columns are extracted or reused.
8. The bounded study executes and results return as structured evidence.
9. The user discusses uncertainty and saves a follow-up idea.

This is the supported free-form workflow. Arbitrary generated-code execution is not offered.

## Journey E — expert audit

An expert can:

- inspect deterministic SQL and operator versions;
- review every value recode and missing-code decision;
- view weighted and unweighted counts;
- compare hierarchy provenance;
- fork a protocol parameter and see a semantic diff;
- compare planned and exploratory runs;
- export a respondent-free evidence package.

## Key objects and screens

### Dataset card

Source path, hash, release, size, respondent/variable counts, years, adapter version, metadata status, narrow-cache usage and last validation.

### Conversation proposal card

Proposal type, rationale, source evidence, confidence, unresolved risks and explicit actions. It links to the immutable object created on approval.

### Hierarchical catalogue

Expandable topic/family paths, filters, FTS search, provenance badges, coverage summaries and exact-variable details.

### Protocol editor

Structured plain-language sections with technical expansion, source links, approval state, version hash and semantic diff.

### Cohort flow

Ordered counts for each restriction, including missing and weighted/unweighted totals.

### Findings

Answer, magnitude, uncertainty, raw-versus-adjusted contrast, limitations and rival explanations. Numeric values render from result objects.

### Audit

A readable chronology of conversation, retrieval, mapping, approval, compilation, extraction, execution, verification and export.

## Visual direction

Use a serious editorial-research aesthetic:

- warm off-white surfaces and ink-black type;
- restrained vermilion for actions and warnings;
- serif display headings with neutral sans-serif operational text;
- dense but readable variable tables;
- scientific rather than dashboard-like charts;
- no gradients, glassmorphism or decorative AI imagery.

## Error and uncertainty UX

Warnings appear where the decision occurs:

- “Inferred family — this analytical relationship is not supplied by the official hierarchy and requires review.”
- “Candidate mapping — wording differs across waves.”
- “Valid skip is treated as not selected only inside the documented eligible universe.”
- “Comparator combines methods with different effectiveness.”
- “This estimate is associational and does not identify a causal effect.”
- “Prepared cache — analysis was not extracted from the ZIP during this interaction.”

Failed ingestion or extraction retains diagnostics and offers a safe restart.

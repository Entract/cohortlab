---
category: feature
---

# 13 — Reporting, Provenance and Artifacts

## Report objective

The report must answer the research question while making the design and limitations impossible to overlook. It should be useful to a decision-maker and inspectable by a quantitative researcher.

## Standard report structure

1. **Title and research question**
2. **Executive answer** — measured, conditional and claim-state appropriate.
3. **Why the question matters**
4. **Study design** — population, exposure, comparator, outcomes and follow-up.
5. **Cohort flow**
6. **Baseline characteristics and selection**
7. **Primary findings**
8. **Adjusted and sensitivity findings**
9. **Interpretation and rival explanations**
10. **Limitations**
11. **Methods**
12. **Data and variable sources**
13. **Reproducibility and run identity**

## Finding presentation

Each headline finding is a claim object with:

- claim ID;
- sentence;
- result references;
- protocol section;
- claim state;
- caveats;
- reviewer status.

Clicking a claim in the application opens its evidence chain.

## Visuals

The first release should generate:

- cohort flow diagram;
- baseline balance table;
- raw versus adjusted estimate plot;
- parity distribution;
- fertility-expectation trajectory where available;
- sensitivity/specification plot;
- expected-versus-realised family-size calibration for the lighter NLSY79 demonstration.

Charts must state whether estimates are weighted and include denominators or sample sizes where useful.

## HTML and PDF

Generate the report as semantic HTML with print CSS. Electron’s Chromium runtime creates PDF. This avoids a separate document engine while supporting polished output.

Visual direction:

- ivory page;
- ink black;
- restrained vermilion accents;
- serif headlines;
- sans-serif tables and methods;
- compact figures;
- page folios, dataset release and confidentiality/public-use footer;
- no clipped tables or orphan headings.

## Evidence bundle

Every run export should include:

```text
run_<id>/
  manifest.json
  protocol.json
  mappings.json
  cohort_flow.csv
  analysis_dataset_schema.json
  sql/
  operators.json
  results/
  figures/
  report.html
  report.pdf
  audit.jsonl
  environment.json
  README.md
```

Respondent-level analysis data should not be included by default. The manifest explains how to regenerate it from the registered official archive.

## Manifest

The manifest records:

- app version and commit;
- dataset source hashes;
- adapter versions;
- protocol hash;
- run start and finish;
- model and reasoning configuration;
- Codex session ID;
- analysis-runtime versions;
- random seeds;
- artifacts with hashes;
- warnings and failed stages;
- whether results were live or prepared/cached.

## Audit timeline

Events should include:

- user question;
- model clarification;
- variable searches;
- documentation reads;
- mapping proposals and approvals;
- protocol patches;
- deterministic protocol compilation;
- narrow-extract creation or cache reuse;
- validation;
- execution;
- result verification;
- claim review;
- export.

The audit must be readable by humans, not only JSON.

## Report composer constraints

The composer receives structured results and approved methods. It may organise and explain but cannot:

- invent literature references;
- omit a primary null result in favour of a secondary significant result;
- state a mechanism as observed when only an outcome association was measured;
- convert p-values into certainty;
- hide model warnings;
- alter rounded values inconsistently.

## Initial fertility report narrative

The prepared report should demonstrate intellectual honesty:

- the raw pill group may show fewer completed children;
- the difference in ever becoming a mother may be small or uncertain;
- pill users may already report lower desired family size before the selected exposure measurement;
- adjustment and alternative designs may attenuate the association;
- the data can test behavioural patterns but cannot directly demonstrate neural pruning.

This makes the report more compelling, not less. The system is shown protecting the researcher from an attractive overclaim.

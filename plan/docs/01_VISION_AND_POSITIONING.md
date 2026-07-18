---
category: feature
---

# 01 — Vision and Positioning

## Product thesis

Large longitudinal datasets contain answers to important questions that are rarely asked because the cost of asking them is too high. The difficulty is not merely statistical computation. Researchers must locate variables scattered across hundreds of thousands of fields, reconcile changing questionnaire wording across waves, understand skip patterns and sample universes, establish temporal order, define exposure and comparison groups, account for attrition and weights, and then preserve every choice well enough for another person to reproduce the result.

CohortLab turns that fragmented workflow into a governed research process. A persistent project conversation is the working surface: a user develops a hypothesis, saves ideas, searches the catalogue, reviews mappings and protocols, runs bounded analyses, and discusses the resulting evidence. The conversation is backed by durable structured research objects rather than transient chat context.

The central product promise is:

> Ask a difficult population question. Receive an inspectable study, not an AI opinion.

## Why this is not “chat with your data”

Most AI-data products assume the relevant table already exists. They help write SQL, create charts or summarise a dataframe. Longitudinal survey research begins much earlier. The table itself is the intellectual product: who enters the cohort, when baseline occurs, what counts as exposure, which observations are censored, which outcome is considered complete, and how conflicting survey answers are resolved.

CohortLab therefore treats the research protocol as a first-class artifact. The model may recommend a design, but no analysis runs until the application has materialised:

- the research question and estimand;
- eligibility criteria;
- index date or baseline wave;
- exposure and comparator definitions;
- outcomes and follow-up windows;
- confounders selected using pre-outcome information;
- missingness and attrition policy;
- survey weights and variance method;
- primary model;
- falsification and sensitivity analyses;
- claim language permitted by the design.

## Initial audience

The first users are applied researchers, policy analysts, investigative journalists, doctoral students and evidence teams who understand a domain question but do not want to spend days navigating legacy survey interfaces. The application should also serve expert quantitative researchers by making compiled SQL, metadata mappings, protocol rules and cohort logic fully visible.

The software must not pretend that statistical expertise is unnecessary. Its value is to compress mechanical and documentary work while making assumptions more explicit than they often are in hand-built scripts.

## Long-term opportunity

The NLS cohorts are the first adapters, not the product boundary. The same architecture can support PSID, HRS, Add Health, Understanding Society, public health cohorts, administrative registries and organisational longitudinal data. The durable product layer is the machinery for:

- ingesting data plus survey documentation;
- constructing a semantic time-aware variable graph;
- compiling natural-language questions into study protocols;
- generating reproducible cohort and analysis pipelines;
- validating results against research-integrity rules;
- delivering evidence packages rather than isolated charts.

## Working identity

**Working name:** CohortLab

**Tagline:** From hypothesis to auditable longitudinal evidence.

**Alternative concise line:** Research questions in. Reproducible evidence out.

The name is intentionally literal for Build Week. It explains the product before the demo begins. Brand refinement can happen after a working system exists.

## Product principles

### Evidence before eloquence
The system must prefer an incomplete but traceable answer over a polished unsupported conclusion.

### The model plans; deterministic operators compute
Codex can inspect documentation, retrieve candidate families, propose mappings and draft typed protocols. Approved protocols compile through trusted TypeScript/SQL operators. Final counts, estimates, confidence intervals and charts must come from deterministic execution.

### Every transformation has provenance
A user must be able to move from a sentence in the report to the model result, analysis table, cohort query, source variables and original documentation.

### Alternative explanations are product features
The system should actively identify selection effects, reverse causation, measurement changes and pre-existing group differences. A null or ambiguous result is a successful research outcome.

### Local-first by default
Public-use datasets can be hundreds of megabytes compressed and several gigabytes expanded. They should remain on the user’s machine. The application should index locally and send only bounded metadata or deliberately selected summaries to the model runtime.

### Expert control without expert friction
A novice can follow a guided protocol. An expert can inspect and edit every generated object. The same run must support both views.

## Explicit non-goals for the hackathon

- Supporting arbitrary undocumented CSV files.
- Claiming general causal inference from observational associations.
- Implementing every statistical model.
- Automatically downloading restricted-use data.
- Redistributing the NLS raw archives.
- Building a cloud collaboration platform.
- Producing a publication-ready academic manuscript.
- Allowing unrestricted model-written Python, R, SQL or shell code to execute.
- Supporting NLSY97 or cross-cohort harmonisation during the hackathon.
- Adding embeddings before catalogue and full-text retrieval are proven insufficient.

## Success definition

A judge should be able to install or open the evaluator build, attach the locally downloaded NLSY79 archive or use the labelled prepared mode, continue a persistent project conversation, inspect catalogue and protocol decisions, run a bounded study, see why a tempting result weakens after accounting for baseline differences, and export a report plus a reproducibility bundle.

The emotional moment is not “the AI made a graph.” It is:

> The software found the variables, built the cohort, caught the confounding, and showed me exactly how it knew.

---
category: feature
---

# 05 — Research Integrity and Governance

## Purpose

CohortLab’s most important feature is not automation. It is disciplined uncertainty. The system must make it harder to accidentally convert a plausible story into an unsupported causal claim.

## Epistemic states

Every finding must be assigned one of the following states:

- **Descriptive:** reports observed distributions or differences.
- **Associational:** adjusted relationship without a credible causal identification strategy.
- **Quasi-experimental:** uses a documented natural experiment or identification design with assumptions.
- **Predictive:** evaluates out-of-sample prediction, not explanation.
- **Exploratory:** generated after inspecting outcomes or through broad search.
- **Inconclusive:** data or design cannot discriminate among relevant explanations.

The report language is constrained by this state. An associational run may say “was associated with,” not “caused.”

## Pre-analysis object

Before execution, CohortLab creates a versioned protocol. The protocol is not presented as formal preregistration unless it was genuinely registered before analysis, but it serves the same discipline internally.

The protocol records:

- original hypothesis text;
- primary estimand;
- target population;
- dataset and release;
- temporal ordering;
- baseline definition;
- eligibility and exclusions;
- exposure and comparator;
- primary and secondary outcomes;
- covariates and why each is pre-exposure;
- missing-data policy;
- survey-design treatment;
- primary model and link function;
- multiplicity policy;
- sensitivity analyses;
- planned tables and figures;
- claim category;
- unresolved risks.

Any material change after results are visible creates a new protocol version and marks the run as post hoc.

## Variable-mapping governance

No semantic match becomes a source variable silently. Mappings have:

- exact source reference numbers;
- question text and title;
- survey year;
- response universe;
- answer codes;
- transformation;
- confidence;
- evidence used to group it with other waves;
- user approval state.

Where a question changes meaning, the system creates separate families or a comparability warning. Similar words are insufficient evidence of equivalence.

## Temporal integrity

The application must prevent common longitudinal mistakes:

- controlling for variables measured after exposure;
- using an outcome to define the exposure group;
- classifying people with information unavailable at baseline;
- treating intermittent observations as continuous exposure without disclosure;
- comparing completed outcomes when follow-up is incomplete;
- mixing calendar time, respondent age and survey wave.

Every covariate must have a measurement date relative to baseline. Unknown timing is displayed as a protocol risk.

## Selection and confounding checks

Every comparative investigation should include, where possible:

- baseline outcome preference or precursor variables;
- demographic balance;
- pre-trend or prior-outcome checks;
- overlap diagnostics;
- comparison of included and excluded respondents;
- attrition by exposure group;
- alternative comparator definitions;
- analysis restricted to a common support region.

The fertility demonstration must prominently show that pill and non-hormonal users differed in desired family size before the selected 1982 exposure measure. That is a product-strengthening result, not an inconvenience to hide.

## Survey design

NLS datasets include complex sampling and attrition. The engine must distinguish:

- descriptive estimates intended to represent a target population;
- model-based within-sample comparisons;
- cross-wave analyses requiring longitudinal weights;
- oversamples and discontinued subsamples;
- unweighted diagnostic counts.

The UI should display weighted and unweighted sample sizes separately. The application must not guess a weight when several are plausible; it should recommend candidates and explain the target population each represents.

## Missing data

Missing values must be classified, not collapsed blindly. The metadata layer should distinguish refusal, don’t know, not asked, valid skip, out of universe and structural absence. Default analyses may use complete cases only when the implications are visible. More advanced imputation can be added later.

## Multiplicity and researcher degrees of freedom

Free-form exploratory runs can generate many variants. CohortLab must record every executed specification and avoid presenting the smallest p-value as the primary finding. The report should state how many models were run and which were planned.

## Protocol and compiler controls

The hackathon build does not execute arbitrary model-generated code. Codex proposes typed mappings, protocol fields and permitted operator parameters. Before execution, deterministic validators enforce:

- approved variable and reference-number boundaries;
- temporal ordering;
- supported operator and model types;
- explicit missing-code recodes;
- deterministic seeds where relevant;
- validated result schemas;
- fixture tests for every prepared recode;
- independent benchmark checks for headline aggregates where practical.

The model cannot edit a result table. Any analytical change creates a protocol version and reruns trusted TypeScript/SQL operators.

## Claim review

Before report publication, a claim reviewer compares each narrative statement with the evidence graph. It checks:

- the direction and magnitude match the output;
- uncertainty is represented;
- denominators are correct;
- weighted versus unweighted values are not confused;
- caveats are not contradicted elsewhere;
- causal language matches the protocol state;
- subgroup claims are supported by subgroup analysis;
- no unsupported mechanism is inferred.

## Ethical boundary

Public-use data can still represent real people. CohortLab must avoid small-cell disclosure, sensational profiling and attempts to re-identify respondents. Prepared aggregate artifacts suppress cells below 10 by default, respondent-level rows are excluded from exports, and restricted data are out of scope for the hackathon.

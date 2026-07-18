---
category: feature
---

# 09 — Study Design Compiler

## Definition

The study design compiler translates a persistent project conversation plus retrieved NLSY79 metadata into a versioned protocol and a bounded executable plan. It is not a single model prompt. Every stage has typed outputs, visible alternatives and deterministic validation.

## Compilation stages

### 1. Question normalisation
Capture the original wording, then produce a neutral analytic restatement. Separate mechanism claims from measurable population outcomes.

Example:

Original idea: prolonged hormonal contraception may weaken later maternal motivation.

Measurable question: among women initially avoiding pregnancy and childless at baseline, is observed hormonal-pill use associated with later fertility expectations, probability of motherhood or completed number of children compared with reversible non-hormonal contraception?

### 2. Estimand selection
Define exactly what quantity is sought. Possibilities include:

- mean difference in completed number of biological children;
- risk difference in ever becoming a mother;
- change in expected family size after baseline;
- dose-response by repeated observed pill-use waves.

The user may select a primary estimand and secondary outcomes.

### 3. Target population
Specify sex, age range, baseline child status, sexual activity, contraceptive intent, survey participation and exclusion criteria.

### 4. Time axis
Choose survey wave, calendar year, respondent age or event time. Define baseline, exposure window and outcome horizon.

### 5. Concept retrieval
Request variable-family candidates from the metadata graph. Record accepted and rejected mappings.

### 6. Design proposal
Construct exposure, comparator, outcome and covariate definitions. Identify whether the design is descriptive, associational, quasi-experimental or predictive.

### 7. Threat model
List rival explanations and whether the dataset can test them. For the fertility study:

- pre-existing fertility preference;
- relationship status;
- education and career plans;
- religion;
- health contraindications;
- method effectiveness;
- differential follow-up;
- measurement error in intermittent contraceptive reports.

### 8. Analysis plan
Select cohort flow, descriptive table, primary model, weighting, uncertainty estimation and sensitivities.

### 9. Protocol validation
A deterministic validator checks required fields, temporal order, variable coverage and unsupported claims.

### 10. Approval and freeze
The protocol receives a hash and version. Execution uses that immutable version.

## Protocol schema

Suggested top-level structure:

```json
{
  "question": {},
  "estimand": {},
  "dataset": {},
  "population": {},
  "time": {},
  "exposure": {},
  "comparator": {},
  "outcomes": [],
  "covariates": [],
  "weights": {},
  "missingness": {},
  "models": [],
  "diagnostics": [],
  "sensitivities": [],
  "claimPolicy": {},
  "mappingDecisions": []
}
```

## Role of Codex

Codex should:

- interpret the research question;
- search and inspect metadata;
- propose explicit alternatives;
- draft the protocol;
- select parameters for supported cohort and analysis operators;
- explain assumptions;
- revise the protocol after user edits.

Codex must not:

- choose a convenient variable without exposing alternatives;
- look at outcome results before freezing the primary protocol unless the run is labelled exploratory;
- silently change exclusions;
- infer causal identification from adjustment alone;
- output final numerical results from prose reasoning.
- request respondent columns outside the approved mapping set.
- execute arbitrary generated Python, R, SQL or shell code.

## Clarifying questions

The system should ask few but consequential questions. It should not create conversational friction for details that can be handled as explicit defaults. Each default is visible and editable.

Good question: “Should realised fertility be evaluated at the latest reliable NLSY79 wave or by a fixed respondent age?”

Bad question: “What chart colour do you prefer?”

## Design templates

The first release can support a small set of templates:

- baseline exposure → later outcome cohort study;
- repeated exposure → trajectory or completed outcome;
- prediction of later outcome from early-life variables.

Event-time models, cross-cohort comparison and arbitrary model definitions are deferred.

Templates constrain the compiler and improve reliability.

## Study-design diff

When the user changes the protocol, show a semantic diff:

- population changed;
- exposure window lengthened;
- comparator now excludes withdrawal;
- education added as baseline confounder;
- claim state remains associational.

Each executed run links to the exact protocol version.

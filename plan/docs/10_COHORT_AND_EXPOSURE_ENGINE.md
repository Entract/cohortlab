---
category: feature
---

# 10 — Cohort and Exposure Engine

## Purpose

The cohort engine turns a protocol into respondent-level analytic datasets while preserving every inclusion, exclusion and recoding decision.

## Cohort compilation

A cohort plan is represented as ordered steps. Each step has:

- stable ID;
- plain-language description;
- SQL or transformation reference;
- input artifact;
- output artifact;
- included count;
- excluded count;
- missing count;
- weighted count where relevant;
- validation assertions.

Example fertility flow:

1. Begin with all NLSY79 respondents.
2. Restrict to female respondents.
3. Require interview and fertility data at baseline.
4. Require no biological children at baseline.
5. Require report of contraceptive use and method.
6. Exclude sterilisation, abstinence-only and unclassifiable methods.
7. Classify pill-only and reversible non-hormonal-only groups.
8. Require completed-fertility outcome at the selected final wave.
9. Apply covariate completeness or missingness strategy.

## Exposure definitions

The fertility demonstration should support multiple definitions:

### Baseline method
Pill-only versus reversible non-hormonal-only use in a selected baseline wave.

### Repeated observed use
Count or proportion of eligible waves reporting pill use versus non-hormonal use.

### Persistent category
Require the same category in at least two or three observations.

### Time-varying exposure
Represent method at each wave and model later outcomes or preference trajectories.

The UI must distinguish observed waves from continuous duration. It cannot call three reported waves “six years of pill use” without modelling assumptions.

## Comparator taxonomy

Non-hormonal methods may include:

- condom;
- diaphragm;
- copper IUD where identifiable;
- foam, jelly or spermicide;
- natural family planning;
- rhythm;
- withdrawal.

These methods differ greatly in efficacy and user characteristics. The protocol should define a primary comparator and sensitivities such as barrier-only or highly effective non-hormonal methods. Hormonal IUDs cannot be conflated with copper IUDs when the source variable does not distinguish them.

## Outcomes

### Ever became a mother
Derived from biological-child records or final child count.

### Completed number of biological children
Use the latest reliable created variable or construct from child records. Confirm that follow-up is sufficiently complete for the cohort.

### Parity categories
Zero, one, two, three or more.

### Fertility expectations and desires
Preserve distinct concepts: ideal family size, desired number of children and expected number of children.

### Timing outcomes
Age at first birth and interval from baseline to first birth.

## Longitudinal transformations

The engine should support:

- wide-to-long conversion for repeated families;
- age-at-interview calculation;
- event date ordering;
- lagged covariates;
- cumulative observed exposure;
- first occurrence;
- last observation carried forward only when explicitly justified;
- fixed-age outcome snapshots within NLSY79.

## Value-code handling

NLS special values must be mapped using metadata. Each transformation records raw codes treated as missing, valid zero or structural absence. Recoding tests should use tiny fixtures covering every branch.

## Exposure overlap and ambiguity

A respondent may report multiple methods. Primary strategies:

- exclusive category only;
- hierarchy by biological mechanism;
- multi-label exposure;
- exclude mixed users;
- sensitivity including mixed users.

The protocol chooses one. The first fertility benchmark uses exclusive pill-only and exclusive non-hormonal groups for interpretability, with mixed users in sensitivity analysis.

## Cohort preview

Before full analysis, show:

- group counts;
- year and age distribution;
- exposure coverage;
- missing outcomes;
- baseline desired and expected children;
- major demographic differences.

This preview helps catch implausible definitions before running models.

## Reusable derived datasets

The protocol resolver first creates or reuses an immutable raw narrow Parquet extract containing only authorised RNUMs plus required identity columns. Each run then creates a separate immutable analysis artifact containing approved recodes and derived fields. Extract identity uses source and column-set hashes; analysis identity adds protocol and transformation versions.

---
category: feature
---

# 11 — Statistical Analysis Engine

## Philosophy

The hackathon analysis engine is deliberately small, deterministic and testable. It exposes trusted TypeScript/SQL operators rather than allowing Codex to generate and run arbitrary code. The engine reports descriptive or associational evidence and never claims general causal inference.

## Runtime

DuckDB reads immutable narrow Parquet extracts. A typed protocol selects supported operators and parameters. Each operator:

- validates required fields and types;
- applies explicit special-value recodes;
- records deterministic SQL and version;
- returns schema-validated result objects;
- records weighted and unweighted sample counts;
- emits warnings and provenance;
- is covered by synthetic and aggregate benchmark tests.

No Python or R runtime is bundled.

## First-release operators

### Cohort and missingness

- ordered cohort-flow counts;
- missing-code/missingness tables;
- included-versus-excluded summaries;
- outcome-availability and attrition summaries.

### Descriptives

- weighted and unweighted counts;
- means, medians and proportions;
- group differences;
- confidence intervals;
- parity and categorical distributions;
- standardised mean differences.

### Bounded adjusted models

- ordinary least squares for continuous outcomes;
- linear-probability models for binary outcomes;
- optional simple transformations declared by protocol;
- HC3 heteroskedasticity-robust standard errors;
- coefficient, confidence interval, sample and basic diagnostic outputs.

Logistic, count, survival, mixed, fixed-effects, matching, propensity weighting and general causal models are post-hackathon scope unless later approved and independently tested.

## Survey treatment

NLSY79 weights may be used for documented descriptive targets and, where explicitly selected, weighted regressions. The app always displays unweighted sample size.

HC3 is not presented as full complex-survey variance estimation. Reports state:

- which weight was used and why;
- whether an estimate is weighted;
- that strata/cluster design variance is not implemented;
- that adjusted comparisons remain associational.

If no defensible weight is approved, the app reports unweighted estimates rather than guessing.

## Flagship sequence

1. Construct the approved female, childless-at-baseline, documented-universe cohort.
2. Define exclusive pill and exclusive reversible non-hormonal groups.
3. Report missingness and cohort flow.
4. Compare baseline ideal, desired and expected family-size measures.
5. Compare eventual motherhood.
6. Compare completed biological-child count and parity.
7. Fit narrow adjusted models including approved pre-exposure preferences and demographic controls.
8. Run predefined comparator/covariate sensitivities.
9. Report attrition and outcome completeness.
10. Compare headline aggregates with committed benchmark expectations.

The expected trust pattern is that a raw completed-fertility difference can coexist with pre-existing family-size preference differences, weakening any simple mechanistic interpretation.

## Lighter study sequence

Within NLSY79:

1. choose an approved young-adult baseline/age band;
2. map expected family size and existing parity;
3. define realised family size at a fixed later age or approved final observation;
4. report calibration, mean error and absolute error;
5. stratify only where sample and measurement support it;
6. discuss prediction and measurement limitations without cross-cohort claims.

## Comparator sensitivities

The flagship primary comparison uses exclusive pill versus exclusive reversible non-hormonal barrier/IUD reports. Planned sensitivity variations can:

- restrict the comparator to barrier methods;
- exclude behavioural methods;
- classify behavioural methods separately;
- include mixed users under an explicit hierarchy;
- change baseline preference controls;
- restrict baseline age or common follow-up;
- require repeated observed method reports if validated.

Intermittent survey reports are never called continuous duration.

## Result schema

Every result includes:

- stable result ID;
- operator and SQL/version identity;
- source extract and protocol hashes;
- estimate, standard error and confidence interval where applicable;
- units and reference category;
- weighted status and weight RNUM;
- unweighted sample size;
- missing/excluded counts;
- diagnostics and warnings;
- interpretation/claim constraints.

Narrative generation can reference these IDs but cannot recompute or alter values.

## Benchmark validation

The private benchmark is `data/benchmarks/nlsy79_contraception_fertility.zip`, containing 518 variables. It stays outside Git.

Committed validation assets contain only:

- aggregate expected values or ranges;
- tolerances;
- mapping/RNUM expectations;
- cohort-flow invariants;
- explanatory notes for accepted full-archive differences.

Gross disagreement blocks the prepared flagship study until explained. Cells below 10 are suppressed in committed expectations.

## Reproducibility and speed

Extract creation and analysis timing are reported separately. With a matching narrow cache, prepared descriptives and bounded models should run in seconds.

Operator versions, DuckDB version, platform, protocol, source hash, extract hash and any seeds are recorded. Repeat runs compare headline results within declared tolerances.

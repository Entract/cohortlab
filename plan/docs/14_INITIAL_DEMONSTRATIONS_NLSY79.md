---
category: feature
---

# 14 — Initial Demonstrations: NLSY79

## Demonstration strategy

Ship exactly two prepared NLSY79 studies:

1. A complete flagship investigation of contraceptive method, fertility preferences and later fertility.
2. A lighter investigation of expected versus realised family size.

The natural-language workflow is demonstrated through these and user-created protocols; it is not counted as a third prepared study. NLSY97 and cross-cohort harmonisation are post-hackathon work.

Both studies must be audited against actual archive documentation before their prepared state is marked validated.

## Study 1 — Contraceptive method, preferences and completed fertility

### Question

Among childless women in the documented 1982 contraception universe who report contraceptive methods, is exclusive pill use associated with later fertility preferences, eventual motherhood or completed biological-child count compared with exclusive reversible non-hormonal use?

The product must not overstate this as a cohort of all women “actively avoiding pregnancy”; it observes non-pregnant women reporting methods under the source universe.

### Primary mapping

Verified 1982 method indicators include:

- pill: `R07746.00`;
- condom: `R07747.00`;
- foam: `R07748.00`;
- jelly: `R07749.00`;
- suppository: `R07750.00`;
- diaphragm: `R07751.00`;
- IUD: `R07753.00`;
- natural family planning: `R07756.00`;
- rhythm: `R07757.00`;
- withdrawal: `R07758.00`.

The complete mapping requires codebook/universe validation and may include additional method indicators.

Baseline preference anchors include:

- ideal number of children: `R00131.00` (1979);
- desired number of children: `R00132.00` (1979);
- total expected children: `R00153.00` (1979);
- desired number in 1982: `R07512.00`;
- female expected-family-size measure in 1982: `R07740.00`.

Completed fertility can use validated cross-round created variables such as `R99080.00` and later equivalents, including the selected 2022 measure, with exact mapping recorded in the protocol.

### Exposure/comparator

Primary:

- exclusive pill-only report;
- exclusive reversible non-hormonal barrier/IUD report.

Behavioural methods such as rhythm, natural family planning and withdrawal are not silently pooled into the primary comparator.

Sensitivity definitions:

- barrier-only comparator;
- reversible non-hormonal including IUD;
- behavioural methods as a separate category;
- explicit mixed-method hierarchy;
- repeated observed method reports if coverage and timing validate.

Valid skip is “not selected” only for respondents inside the documented eligible multi-response universe. Outside that universe it remains structural/out-of-universe.

### Outcomes

- later fertility preference where measured comparably;
- ever became a mother;
- completed biological-child count;
- parity distribution;
- age at first birth where reliably constructed.

### Required diagnostics

- ordered cohort flow and missingness;
- baseline ideal/desired/expected family-size balance;
- demographic balance;
- outcome availability and attrition;
- weighted and unweighted summaries;
- comparator-definition sensitivity;
- narrow adjusted models with HC3 standard errors;
- explicit lack of causal identification.

### Trust moment

The prepared narrative should show that a raw difference in completed fertility can coexist with lower baseline desired/expected family size among pill users. Adjustment and sensitivity may attenuate or destabilise the association. This is a successful self-critical result, not a failed hypothesis.

## Study 2 — Expected versus realised family size

### Question

Within NLSY79, how closely do young-adult expectations about total children correspond to later realised biological-child count?

### Candidate design

- select respondents with an approved expectation measure in a defined young-adult age band;
- distinguish expected, desired and ideal family size;
- record parity already present at baseline;
- define realised fertility at a fixed later age or an explicitly justified final observation;
- estimate mean signed error, mean absolute error and simple calibration;
- report remaining childlessness among respondents who expected children;
- stratify by sex only if measurement and sample support it;
- use weighted and unweighted descriptions with bounded adjusted/predictive models only where justified.

The study is descriptive/predictive, not a generational or cross-cohort comparison.

### Product value

It demonstrates that the same hierarchy/retrieval/protocol machinery can answer another substantive NLSY79 question without adding a new dataset adapter or an advanced statistical runtime.

## Benchmark

The private benchmark is expected at:

`data/benchmarks/nlsy79_contraception_fertility.zip`

It contains the 518-variable extract used for the original analysis. It remains local and excluded from Git.

Committed assets may include only aggregate expected results, tolerances and validation logic. The flagship full-archive path must explain differences from the benchmark rather than assuming exact equality.

Expected sanity patterns:

- the 1982 pill and non-hormonal groups can be constructed under the documented universe;
- the restricted raw completed-child count is lower in the pill group;
- eventual motherhood differs less clearly than total parity;
- baseline family-size preferences show pre-existing selection;
- limited adjustment weakens confidence in a simple treatment interpretation.

These are validation expectations, not numbers to force.

## Prepared mode

For judge speed, CohortLab may ship:

- synthetic metadata/data fixtures;
- a prepared catalogue snapshot containing no respondent rows where licensing permits;
- aggregate result objects with small-cell suppression;
- report/evidence artifacts;
- local cache instructions.

If a prepared narrow respondent cache is included only in a local evaluator package, it must remain outside Git, be legally reviewed, and be clearly labelled. The safest default is to exclude respondent caches from distributable artifacts and use aggregate prepared results.

The UI distinguishes:

- prepared recorded result;
- deterministic rerun from an existing local narrow cache;
- live clean extraction from the official archive.

## Demonstration cards

Each study card displays:

- NLSY79 source requirement;
- metadata and extract status;
- prepared/live state;
- estimated metadata-ingestion, extraction and analysis times separately;
- claim type;
- primary outcome;
- major design risk;
- last validated source and protocol hashes.

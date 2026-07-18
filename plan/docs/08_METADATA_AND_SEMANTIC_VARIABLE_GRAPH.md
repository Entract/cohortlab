---
category: feature
---

# 08 — Metadata, Hierarchy and Variable Families

## Product role

The structured catalogue and retrieval system is CohortLab’s foundation. NLSY79 concepts are distributed across waves, reference numbers, sex-specific forms, created variables, skip patterns and changing wording. The product must let users browse this structure directly and let Codex retrieve it through bounded tools.

## Catalogue model

Use relational tables with graph-like edges for:

- dataset and release;
- survey wave/year;
- source variable and question form;
- documentation section;
- respondent universe;
- value-code scheme;
- concept;
- variable family;
- hierarchy node;
- known transformation.

Useful relations include:

- `MEASURED_IN_WAVE`
- `HAS_QUESTION_FORM`
- `APPLIES_TO_UNIVERSE`
- `USES_VALUE_SCHEME`
- `BELONGS_TO_FAMILY`
- `POSSIBLE_SUCCESSOR_OF`
- `EQUIVALENT_AFTER_RECODE`
- `COMPARABLE_WITH_WARNING`
- `DERIVED_FROM`
- `DOCUMENTED_BY`
- `CHILD_OF_HIERARCHY_NODE`

A specialised graph database is unnecessary for the hackathon.

## Official Investigator hierarchy

The application uses the recovered official NLSY79 Investigator hierarchy as its primary browsing tree. This source-provided input has 768 valid nodes, 12 roots, 571 leaves, a maximum parent-edge depth of 5 and no missing parent references.

The one-time membership exporter replays the normal public Investigator request for each leaf with **All Variables** enabled so primary, secondary and tertiary variables are included. It preserves the source compact RNUM, records the equivalent dotted archive RNUM separately, and preserves the many-to-many relationship between hierarchy nodes and variables. Internal-node membership is a source-derived union of descendant leaves. Every leaf and internal-node membership count is checked against the count embedded in the official label; any mismatch fails closed and triggers targeted investigation rather than inferred repair.

Every hierarchy or family assertion carries one provenance class:

- **Source** — supplied by official NLS files, documentation or the public Investigator; deterministic descendant unions of source leaves remain source-derived.
- **Curated** — created through a versioned, human-reviewed CohortLab family rule.
- **Inferred** — proposed from evidence and not approved for analysis by default.

Each assertion records evidence, rule/model version where relevant, confidence, creator/reviewer and timestamps. Provenance badges and filters are visible in the hierarchy UI. Curated or inferred families may supplement explicitly unrecovered relationships and provide analytical groupings, but CohortLab does not generate an inferred replacement for the official tree.

## Variable-family construction

Deterministic seeds include:

- exact repeated question names;
- title/reference patterns;
- compatible survey years;
- matching code schemes;
- source documentation continuity.

Codex may propose additions using retrieved metadata, but equivalence requires visible evidence. Family members have states:

- equivalent;
- equivalent after explicit recoding;
- comparable with warning;
- candidate;
- rejected.

Family membership never erases exact wording, year, universe or value codes.

## Contraception example

The 1982 method questions are multi-response indicators with a documented female/non-pregnant universe. A family can group pill, condom, barrier and IUD indicators for navigation, while the analysis mapping must preserve each exact RNUM and eligibility rule.

A valid skip can become “method not selected” only inside the documented eligible universe. Outside that universe it remains structural/out-of-universe missingness.

The prepared exposure mapping distinguishes:

- exclusive pill use;
- exclusive reversible non-hormonal barrier/IUD use;
- mixed-method reports;
- behavioural methods used in sensitivity analyses;
- unclassifiable or ineligible records.

## Fertility example

Ideal, desired and expected family size are distinct concepts. The catalogue may place them under a shared fertility-preferences hierarchy while retaining separate analytical families and warnings.

Completed biological-child count, motherhood status, parity and age at first birth are likewise related but not interchangeable outcomes.

## Retrieval

SQLite FTS and exact indexes support:

- natural-language text;
- exact RNUM;
- question-name/title terms;
- hierarchy path;
- year/range;
- universe text;
- raw versus created variable;
- source/curated/inferred provenance;
- use in approved protocols.

Results are ranked family-first, then expose exact variables. Ranking combines FTS score, deterministic family evidence, coverage and protocol relevance. Embeddings are explicitly deferred.

## Codex retrieval boundary

Codex can:

- search metadata;
- browse hierarchy nodes;
- read bounded documentation excerpts;
- compare family members across waves;
- propose or critique family assertions;
- attach evidence to a mapping proposal.

It cannot read respondent rows through catalogue tools or approve its own mapping.

## Documentation inspector

A variable view displays:

- exact RNUM and title;
- survey year/question name;
- question text;
- universe and skip logic;
- answer codes;
- source document and location;
- hierarchy/family memberships with provenance;
- uses in project mappings and protocols;
- aggregate preview only after an approved bounded request.

## Validation

Prepared catalogue fixtures and real-data anchor tests verify:

- expected contraceptive and fertility RNUMs are discoverable;
- family members retain universes and codes;
- source/curated/inferred badges are correct;
- rejected candidates do not enter approved protocols;
- FTS searches return useful families without embeddings;
- female-specific/multi-response forms are not double-counted.

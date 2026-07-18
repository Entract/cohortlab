---
category: feature
---

# 07 — Data Ingestion and Storage

## Governing invariant

CohortLab never converts the full NLSY79 respondent matrix into a universal analytical table and never sends that matrix to AI. It preserves the source ZIP unchanged, indexes metadata independently, and creates immutable narrow extracts only after a human-approved protocol resolves to an explicit reference-number set.

This follows the practical reality of the local archive: approximately 178,000 variables and multi-gigabyte uncompressed respondent files make a full wide conversion slow, fragile and unnecessary.

## Source archive lifecycle

### Inspect

Read the ZIP directory without extracting it. Record entry names, sizes and compression methods. Reject absolute paths, parent traversal, unsupported encryption, implausible resource expansion and missing required components.

### Register

Create an NLSY79 source record with:

- source path and filename;
- byte size and SHA-256;
- detected cohort/release;
- immutable archive manifest;
- registration time;
- adapter version;
- validation and metadata-ingestion state.

The original ZIP stays at its user-controlled path and is never edited or deleted.

### Validate

The adapter recognises NLSY79 data, SDF short descriptions, CDB codebook/universe content, RNUM/tagset lists and useful R/SAS import metadata. Optional-file absence produces an explicit capability warning.

## Metadata-first ingestion

Metadata ingestion is a distinct first-time job. It does not convert respondent rows.

1. Parse the ordered RNUM/column list.
2. Parse SDF titles, years and short descriptions.
3. Parse CDB question text, universes, answer codes and documentation sections.
4. Store canonical variable records and searchable documents in SQLite.
5. Build SQLite FTS indexes.
6. Seed source-derived relationships.
7. Apply versioned curated hierarchy rules.
8. Generate confidence-labelled inferred family candidates.
9. Run anchor and coverage validation.
10. Atomically publish the metadata catalogue.

The parser streams source documents and persists progress so interruption can restart safely.

## Canonical metadata

Variable records include:

- dataset/source identity;
- exact RNUM and source column position;
- question name where available;
- title and short description;
- survey year;
- data type hints;
- value labels;
- universe/skip text;
- source documentation location;
- created/raw status;
- hierarchy memberships;
- family memberships;
- provenance, evidence and confidence.

Question text, universe text and codebook excerpts are searchable linked documents.

## Hierarchy provenance

The archive does not supply one complete Investigator-style topic hierarchy. CohortLab therefore presents a useful hierarchy assembled from three explicit sources:

- **Source:** directly evidenced by NLS files or documentation.
- **Curated:** a versioned CohortLab rule reviewed for the prepared domain.
- **Inferred:** a candidate derived from textual/reference/wave evidence and requiring review for analytical use.

The UI never represents curated or inferred nodes as official NLS classifications.

## Protocol resolution

An approved typed protocol resolves every population, exposure, outcome, covariate, weight and diagnostic requirement to exact RNUMs. The resolver produces:

- ordered authorised column list;
- RNUM-to-concept rationale;
- source positions;
- required identifier/core columns;
- extraction schema;
- source, protocol, adapter and resolver hashes;
- unresolved mapping errors.

Extraction cannot begin if a required mapping is unapproved or absent.

## Narrow extraction

1. Locate the CSV or canonical data entry in the ZIP.
2. Stream the header and validate ordered RNUM positions.
3. Read respondent records sequentially without materialising the full matrix.
4. Parse only authorised positions plus required identity fields.
5. Preserve raw coded values; do not apply substantive recodes.
6. Write a temporary narrow Parquet artifact.
7. Validate row count, schema, selected anchor distributions and file hash.
8. Atomically rename and register the immutable extract.

Memory usage must scale with input row width/streaming buffers and selected columns, not with the full matrix.

## Cache identity and reuse

A narrow cache key includes:

- source archive SHA-256;
- adapter and extractor version;
- canonical ordered RNUM set;
- raw-value schema version.

Protocols with the same required raw columns may reuse the extract. Analytical recodes remain protocol/run artifacts and do not mutate it.

Failed or cancelled extraction leaves diagnostics and removable temporary files but never a registered partial cache.

## DuckDB use

DuckDB queries matching narrow Parquet extracts. Trusted views/operators handle:

- special missing-code recodes;
- cohort restrictions;
- derived exposure/comparator categories;
- longitudinal outcomes;
- weighted/unweighted descriptives;
- bounded models and diagnostics.

Each run creates immutable analysis artifacts tied to extract and protocol hashes.

## Data health checks

### Metadata

- expected variable-count range;
- exact RNUM uniqueness and order;
- survey-year distribution;
- codebook/SDF coverage;
- metadata/data-header mismatches;
- known respondent-ID, sex, weight, contraception and fertility anchors.

### Narrow extracts

- expected respondent-count range;
- unique respondent identity;
- exact requested schema;
- valid raw-code domain samples;
- deterministic repeat extraction hash where feasible;
- no unrequested respondent columns.

## Private benchmark

The local 518-variable benchmark belongs at:

`data/benchmarks/nlsy79_contraception_fertility.zip`

It is registered only for validation, excluded from Git and not treated as the product’s normal data source. Validation logic compares committed aggregate expectations/tolerances against benchmark and full-archive results.

## Repository and export policy

Allowed in Git:

- synthetic NLS-like fixtures;
- parser and extractor tests;
- selected cited metadata when appropriate;
- source and benchmark hashes;
- aggregate expected results with cells below 10 suppressed;
- validation rules and tolerances.

Never commit:

- the official full archive;
- the benchmark ZIP;
- respondent-level Parquet/CSV/Arrow files;
- DuckDB/SQLite files containing respondent rows;
- temporary extraction or run caches.

Evidence bundles exclude respondent rows by default and explain regeneration from the registered archive.

## Performance reporting

The UI and benchmark logs report separate durations for:

- archive inspection and hashing;
- metadata parsing and FTS construction;
- hierarchy construction;
- first narrow extraction;
- cached extract lookup;
- analysis execution;
- report generation.

Claims that analysis runs in seconds apply only after a matching narrow extract exists.

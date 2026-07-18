---
category: feature
---

# 06 — System Architecture

## Architectural shape

CohortLab is a local Electron application with three supervised boundaries:

1. **Desktop runtime** — Electron main, secure preload and React renderer.
2. **Research runtime** — deterministic TypeScript services, SQLite, DuckDB and narrow Parquet.
3. **Codex runtime** — a version-pinned Codex App Server process using GPT-5.6 Sol and bounded local tools.

The main process owns lifecycle, filesystem authorization, IPC, job supervision and Codex transport. The renderer never receives unrestricted filesystem, shell or database authority.

## Stack

### Desktop

- Electron, React, TypeScript strict mode and Vite;
- context isolation enabled and renderer Node integration disabled;
- schema-validated IPC;
- explicit state machines for ingestion, extraction and analysis jobs.

### Local state and catalogue

- SQLite for projects, conversation messages, saved ideas, protocols, mappings, artifacts, audit records and dataset registrations;
- SQLite FTS for titles, question text, universes, hierarchy paths and aliases;
- relational tables for variable families and provenance-labelled graph edges.

### Analytical layer

- DuckDB for deterministic querying;
- immutable narrow Parquet extracts;
- TypeScript/SQL operator registry;
- Apache Arrow or validated row objects for bounded tabular interchange;
- no bundled Python or R in the hackathon build.

### Model integration

- pinned Codex CLI/App Server version;
- default stdio JSONL transport;
- version-specific TypeScript or JSON schemas generated from that pinned CLI;
- explicit GPT-5.6 Sol model selection;
- local MCP or equivalent bounded tools for metadata, protocol and approved execution;
- no WebSocket dependency and no experimental dynamic-tool dependency;
- prepared/offline mode when live Codex is unavailable.

### Reporting

- semantic HTML/CSS rendered locally;
- Chromium print-to-PDF;
- JSON/CSV/SQL evidence artifacts without respondent rows.

## Process responsibilities

### Electron main

- window and application lifecycle;
- native file selection and path authorization;
- SQLite connection and migrations;
- dataset registry;
- worker and Codex supervision;
- job cancellation and recovery;
- IPC authorization;
- packaging and OS integration.

### Renderer

- project rail and persistent conversation;
- catalogue and hierarchy navigation;
- proposal/approval interactions;
- protocol editing;
- job progress and findings;
- evidence and audit navigation.

The renderer never parses multi-gigabyte files or executes user/model code.

### Research service

- safe archive inspection and SHA-256;
- SDF/CDB/RNUM metadata parsing;
- FTS and hierarchy construction;
- protocol validation and compilation;
- approved-column projection;
- narrow Parquet cache management;
- DuckDB cohort and analysis operators;
- result validation and evidence manifests.

### Codex adapter

- locate and start the pinned App Server without a console;
- initialise over stdio and stream events;
- persist session/thread associations;
- build compact current-state packets;
- expose only bounded research tools;
- enforce data-minimisation and response-size limits;
- retain graceful offline/read-only behaviour.

## IPC domains

- `projects.create`, `projects.open`, `projects.list`
- `conversation.send`, `conversation.list`, `ideas.save`
- `datasets.inspectArchive`, `datasets.register`, `datasets.ingestMetadata`
- `catalogue.search`, `catalogue.readVariable`, `catalogue.readFamily`
- `mappings.propose`, `mappings.decide`
- `protocols.create`, `protocols.validate`, `protocols.approve`
- `extracts.resolve`, `extracts.create`, `extracts.list`
- `runs.execute`, `runs.cancel`, `runs.readArtifact`
- `reports.export`, `audit.listEvents`
- `codex.status`, `codex.startTurn`, `codex.interrupt`

Every response includes request/trace identity and a structured error form.

## Storage layout

```text
%LOCALAPPDATA%/Entract/CohortLab/
  app.db
  datasets/
    <dataset-id>/
      source.json
      metadata/
      extracts/
        <extract-hash>.parquet
  projects/
    <project-id>/
      protocols/
      runs/
      reports/
  runtime/
  logs/
```

Raw and benchmark archives remain at user-controlled paths. CohortLab records their paths and hashes and never mutates them.

## Core entities

- Project
- ConversationMessage
- SavedIdea
- DatasetSource
- DatasetAdapter
- MetadataDocument
- Variable
- VariableFamily
- HierarchyNode
- ProvenanceAssertion
- MappingDecision
- ProtocolVersion
- Extract
- AnalysisRun
- RunStage
- Result
- Claim
- Artifact
- AuditEvent
- CodexThread

All durable entities use stable IDs. Protocols, extracts, runs and exported artifacts include content/version hashes.

## Job model and performance

Metadata ingestion, first column extraction and analysis are separate job classes.

- **Metadata ingestion** parses documentation and indexes the catalogue without reading the full respondent matrix into AI or converting it to Parquet.
- **Column extraction** streams the source once for an approved RNUM set and atomically commits a narrow immutable cache.
- **Analysis** reuses a matching cache and should complete prepared descriptives and bounded regressions in seconds.

Long jobs persist stage state, progress and diagnostics. Temporary outputs are validated before registration and can be cleaned without touching source archives.

## Security and privacy invariants

- context isolation and Content Security Policy;
- renderer Node integration disabled;
- schema-validated IPC and authorised paths;
- ZIP traversal and resource checks;
- no unrestricted runtime shell;
- no arbitrary generated-code execution;
- raw respondent matrix never sent to the model;
- bounded aggregates subject to small-cell controls;
- prompt-injection delimiters around source documentation;
- respondent-level caches excluded from Git, default export and prepared distributable artifacts.

## Packaging

The Windows x64 evaluator bundles Electron, Node, SQLite and DuckDB dependencies and opens directly into the project workspace. It offers:

- a labelled prepared/offline project for immediate judging;
- a live Codex path when authenticated;
- a tested clean NLSY79 metadata-ingestion and narrow-extraction path.

No separate development toolchain or administrator privilege should be required for the judge path.

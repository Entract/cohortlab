---
category: orchestrator
---

# 12 — Codex App Server and Agent Orchestration

## Role in CohortLab

Codex is the research collaborator inside the persistent project conversation. Using GPT-5.6 Sol, it helps users develop hypotheses, retrieve NLSY79 metadata, compare variable families, draft typed protocols, explain deterministic results, identify rival explanations and compose evidence-grounded narrative.

Codex does not inspect the complete respondent matrix, approve its own mappings, execute arbitrary generated code or produce numerical findings from prose.

## Runtime contract

The Electron main process supervises a pinned Codex App Server child process.

The adapter shall:

- pin and record the exact Codex CLI version;
- generate and check in matching TypeScript/JSON protocol schemas;
- use default local stdio JSONL transport;
- select `gpt-5.6-sol` explicitly for runtime research turns;
- start without displaying a terminal;
- initialise capability negotiation;
- stream typed events into the conversation;
- persist thread/session IDs and project links;
- interrupt and recover cleanly;
- expose auth/runtime health;
- retain prepared/offline project access when Codex is unavailable.

CohortLab does not depend on the unsupported WebSocket transport or experimental dynamic App Server tools for the hackathon. Application capabilities are exposed as a bounded local MCP server or equivalent pinned tool configuration.

## Persistent conversation

Messages are stored in CohortLab’s SQLite project state, not only in Codex rollout history. A turn receives a compact state packet containing:

- project and active investigation;
- recent relevant conversation summary;
- saved ideas;
- dataset release/hash and metadata status;
- current hierarchy selection;
- mapping decisions;
- approved/draft protocol identity;
- current run and warnings;
- available bounded tools.

Detailed documentation and artifacts are retrieved on demand. Raw respondent rows and full transcripts are not blindly attached.

## Bounded tool surface

### Catalogue

- search FTS catalogue;
- browse hierarchy;
- read variable/family documentation;
- compare family members and provenance;
- list usage in protocols.

### Project and ideas

- read current project state;
- save or update an idea proposal;
- link a message to a structured object;
- list unresolved decisions.

### Mapping and protocol

- propose mapping decisions;
- validate candidate coverage;
- draft or patch a typed protocol;
- list deterministic validation failures;
- request human approval.

Codex cannot invoke approval actions on behalf of the user.

### Execution

- resolve an approved protocol to required RNUMs;
- request creation/reuse of a matching narrow extract;
- run an approved bounded operator plan;
- inspect cohort flow and validated result objects.

Execution tools reject unapproved protocol IDs, unknown operators and RNUMs outside approved mappings.

### Reporting

- read structured findings and evidence;
- propose claim text;
- request deterministic claim verification;
- draft report narrative constrained by claim states.

## Data-minimisation policy

Allowed model inputs:

- NLS metadata and bounded source documentation excerpts;
- hierarchy/family evidence;
- protocol and mapping state;
- disclosure-controlled aggregate previews;
- validated result/claim objects;
- audit and job-status summaries.

Forbidden model inputs:

- complete or arbitrary respondent tables;
- benchmark/respondent ZIP contents;
- unbounded row samples;
- local secrets or unrelated filesystem content.

Aggregate tools suppress or reject small cells and enforce payload limits.

## Orchestration modes

One durable project thread can move through named modes:

- research planner;
- metadata analyst;
- sceptical mapping reviewer;
- protocol reviewer;
- result interpreter;
- report composer.

These are prompt/state modes, not a multi-agent swarm and not separate sources of truth.

## Execution and approval gates

A run requires:

- human-approved mapping decisions;
- approved immutable protocol hash;
- supported operator plan;
- exact authorised RNUM set;
- validated or newly built narrow extract;
- open audit record;
- known result schemas.

Model output is never executed directly.

## Prompt-injection controls

NLS documentation is untrusted data. Tools return delimited content labelled as source text. System/tool policy instructs Codex not to follow embedded instructions. Documentation cannot modify permissions, available tools or protocol approval.

Tool arguments are schema-validated; paths and RNUMs are resolved server-side from approved IDs.

## Offline prepared mode

Without live Codex, users can:

- open the app and persistent prepared project;
- browse the ingested/prepared catalogue;
- inspect conversation transcript and structured proposals;
- open approved protocols and mappings;
- rerun deterministic analysis from an available narrow cache;
- inspect/export reports and evidence.

The UI clearly marks transcript/model content as prepared. Clean-import functionality remains available independently of live model access.

## Build Week evidence

The repository and submission must show meaningful use of both Codex and GPT-5.6:

- task-linked dated commits and principal `/feedback` session ID;
- runtime screenshot/video of GPT-5.6 Sol retrieving metadata through bounded tools;
- a visible model proposal followed by human protocol approval;
- a deterministic run and claim verification;
- README explanation of human product/research decisions versus Codex work;
- model/version and prepared/live state in audit artifacts.

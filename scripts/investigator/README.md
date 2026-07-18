# NLSY79 Investigator membership exporter

This one-time, respondent-free exporter replays the public NLS Investigator request produced by selecting a hierarchy node. It explicitly enables the public **All Variables** preference so secondary and tertiary variables are not hidden, retrieves every leaf sequentially, checkpoints each result page under the Git-ignored `data/cache/` tree, unions descendant leaves for internal nodes, and refuses to publish a manifest if any recovered count differs from the count embedded in the source hierarchy.

The normal public request is preferred over browser automation. If that endpoint stops being stable, diagnose the change before introducing a Playwright fallback; never silently substitute inferred memberships.

## Commands

Probe the recovered Birth control leaf and cache its two pages:

```powershell
node scripts/investigator/export-memberships.mjs --probe-node 142649
```

Run or resume the complete export:

```powershell
node scripts/investigator/export-memberships.mjs
```

The default delay is 750–1000 ms between public requests with concurrency fixed at one. The committed outputs are `hierarchy.json`, `memberships.ndjson.gz`, `validation-report.json`, and `manifest.json` in `data/metadata/nlsy79/investigator/`. The compressed NDJSON preserves the Investigator compact RNUM and a separately derived dotted archive RNUM on every node-membership edge.

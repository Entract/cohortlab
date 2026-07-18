import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type StatementSync } from 'node:sqlite';
import type {
  ArchiveManifest,
  CatalogueSource,
  CatalogueStatus,
  CatalogueValidationCheck,
  CatalogueValidationReport,
  CodebookRecord,
  HierarchyMembershipRecord,
  HierarchyNodeRecord,
  ImportResult,
  IngestionJob,
  IngestionProgress,
  RnumRecord,
  SdfRecord,
} from './types';

const BATCH_SIZE = 5_000;

type SourceRow = {
  id: string;
  dataset: 'NLSY79';
  release: string;
  archive_path: string;
  filename: string;
  size_bytes: number;
  sha256: string;
  manifest_json: string;
  adapter_version: string;
  registered_at: string;
  state: CatalogueSource['state'];
  validation_json: string | null;
};

type JobRow = {
  id: string;
  source_id: string;
  status: IngestionJob['status'];
  stage: string;
  processed_items: number;
  total_items: number;
  error_json: string | null;
  started_at: string;
  updated_at: string;
  completed_at: string | null;
};

const migration = `
  CREATE TABLE catalogue_sources (
    id TEXT PRIMARY KEY,
    dataset TEXT NOT NULL CHECK (dataset = 'NLSY79'),
    release TEXT NOT NULL,
    archive_path TEXT NOT NULL,
    filename TEXT NOT NULL,
    size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
    sha256 TEXT NOT NULL UNIQUE,
    manifest_json TEXT NOT NULL,
    adapter_version TEXT NOT NULL,
    registered_at TEXT NOT NULL,
    state TEXT NOT NULL CHECK (state IN ('registered', 'ingesting', 'ready', 'failed')),
    validation_json TEXT
  ) STRICT;

  CREATE TABLE catalogue_ingestion_jobs (
    id TEXT PRIMARY KEY,
    source_id TEXT NOT NULL REFERENCES catalogue_sources(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'complete', 'failed')),
    stage TEXT NOT NULL,
    processed_items INTEGER NOT NULL DEFAULT 0,
    total_items INTEGER NOT NULL DEFAULT 0,
    error_json TEXT,
    started_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    completed_at TEXT
  ) STRICT;

  CREATE INDEX catalogue_jobs_source_updated
    ON catalogue_ingestion_jobs(source_id, updated_at DESC);

  CREATE TABLE catalogue_variables (
    source_id TEXT NOT NULL REFERENCES catalogue_sources(id) ON DELETE CASCADE,
    rnum TEXT NOT NULL,
    compact_rnum TEXT NOT NULL,
    archive_position INTEGER NOT NULL CHECK (archive_position >= 0),
    year TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    question_name TEXT NOT NULL DEFAULT '',
    variable_type TEXT NOT NULL DEFAULT 'unknown'
      CHECK (variable_type IN ('primary', 'secondary', 'tertiary', 'unknown')),
    original_question_name TEXT NOT NULL DEFAULT '',
    question_text TEXT NOT NULL DEFAULT '',
    universe_text TEXT NOT NULL DEFAULT '',
    value_labels_json TEXT NOT NULL DEFAULT '[]',
    codebook_text TEXT NOT NULL DEFAULT '',
    source_location TEXT NOT NULL DEFAULT '',
    PRIMARY KEY (source_id, rnum),
    UNIQUE (source_id, compact_rnum),
    UNIQUE (source_id, archive_position)
  ) STRICT;

  CREATE TABLE catalogue_hierarchy_nodes (
    source_id TEXT NOT NULL REFERENCES catalogue_sources(id) ON DELETE CASCADE,
    node_id TEXT NOT NULL,
    parent_id TEXT,
    title TEXT NOT NULL,
    expected_count INTEGER NOT NULL CHECK (expected_count >= 0),
    node_type TEXT NOT NULL CHECK (node_type IN ('root', 'internal', 'leaf')),
    depth INTEGER NOT NULL CHECK (depth >= 0),
    provenance TEXT NOT NULL CHECK (provenance = 'source'),
    membership_provenance TEXT NOT NULL
      CHECK (membership_provenance IN ('investigator-direct', 'investigator-descendant-union')),
    PRIMARY KEY (source_id, node_id)
  ) STRICT;

  CREATE INDEX catalogue_hierarchy_parent
    ON catalogue_hierarchy_nodes(source_id, parent_id, title);

  CREATE TABLE catalogue_hierarchy_memberships (
    source_id TEXT NOT NULL,
    node_id TEXT NOT NULL,
    rnum TEXT NOT NULL,
    provenance TEXT NOT NULL
      CHECK (provenance IN ('investigator-direct', 'investigator-descendant-union')),
    PRIMARY KEY (source_id, node_id, rnum),
    FOREIGN KEY (source_id, node_id)
      REFERENCES catalogue_hierarchy_nodes(source_id, node_id) ON DELETE CASCADE,
    FOREIGN KEY (source_id, rnum)
      REFERENCES catalogue_variables(source_id, rnum) ON DELETE CASCADE
  ) STRICT;

  CREATE INDEX catalogue_memberships_rnum
    ON catalogue_hierarchy_memberships(source_id, rnum, node_id);

  CREATE VIRTUAL TABLE catalogue_variable_fts USING fts5(
    source_id UNINDEXED,
    rnum,
    question_name,
    description,
    question_text,
    universe_text,
    codebook_text,
    tokenize = 'unicode61 remove_diacritics 2'
  );

  CREATE VIRTUAL TABLE catalogue_hierarchy_fts USING fts5(
    source_id UNINDEXED,
    node_id UNINDEXED,
    title,
    tokenize = 'unicode61 remove_diacritics 2'
  );
`;

function toSource(row: SourceRow): CatalogueSource {
  return {
    id: row.id,
    dataset: row.dataset,
    release: row.release,
    archivePath: row.archive_path,
    filename: row.filename,
    sizeBytes: row.size_bytes,
    sha256: row.sha256,
    manifest: JSON.parse(row.manifest_json) as ArchiveManifest,
    adapterVersion: row.adapter_version,
    registeredAt: row.registered_at,
    state: row.state,
    validation: row.validation_json
      ? (JSON.parse(row.validation_json) as CatalogueValidationReport)
      : null,
  };
}

function toJob(row: JobRow): IngestionJob {
  return {
    id: row.id,
    sourceId: row.source_id,
    status: row.status,
    stage: row.stage,
    processedItems: row.processed_items,
    totalItems: row.total_items,
    error: row.error_json
      ? (JSON.parse(row.error_json) as { message: string; stack?: string })
      : null,
    startedAt: row.started_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at,
  };
}

export class CatalogueStore {
  readonly #database: DatabaseSync;

  constructor(databasePath: string) {
    if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });
    this.#database = new DatabaseSync(databasePath, { timeout: 10_000 });
    this.#database.exec('PRAGMA foreign_keys = ON');
    if (databasePath !== ':memory:') {
      this.#database.exec('PRAGMA journal_mode = WAL');
      this.#database.exec('PRAGMA synchronous = NORMAL');
    }
    this.#migrate();
  }

  #migrate(): void {
    this.#database.exec(`
      CREATE TABLE IF NOT EXISTS catalogue_schema_migrations (
        version INTEGER PRIMARY KEY,
        applied_at TEXT NOT NULL
      ) STRICT;
    `);
    const applied = this.#database
      .prepare('SELECT 1 AS applied FROM catalogue_schema_migrations WHERE version = 1')
      .get() as { applied: number } | undefined;
    if (applied) return;

    this.#database.exec('BEGIN IMMEDIATE');
    try {
      this.#database.exec(migration);
      this.#database
        .prepare('INSERT INTO catalogue_schema_migrations(version, applied_at) VALUES (1, ?)')
        .run(new Date().toISOString());
      this.#database.exec('COMMIT');
    } catch (error) {
      this.#database.exec('ROLLBACK');
      throw error;
    }
  }

  registerSource(input: {
    id: string;
    release: string;
    archivePath: string;
    filename: string;
    sizeBytes: number;
    sha256: string;
    manifest: ArchiveManifest;
    adapterVersion: string;
  }): CatalogueSource {
    const existing = this.getSourceBySha256(input.sha256);
    if (existing) return existing;
    const registeredAt = new Date().toISOString();
    this.#database
      .prepare(`
        INSERT INTO catalogue_sources(
          id, dataset, release, archive_path, filename, size_bytes, sha256,
          manifest_json, adapter_version, registered_at, state
        ) VALUES (?, 'NLSY79', ?, ?, ?, ?, ?, ?, ?, ?, 'registered')
      `)
      .run(
        input.id,
        input.release,
        input.archivePath,
        input.filename,
        input.sizeBytes,
        input.sha256,
        JSON.stringify(input.manifest),
        input.adapterVersion,
        registeredAt,
      );
    return this.getSource(input.id) as CatalogueSource;
  }

  getSource(sourceId: string): CatalogueSource | undefined {
    const row = this.#database
      .prepare('SELECT * FROM catalogue_sources WHERE id = ?')
      .get(sourceId) as SourceRow | undefined;
    return row ? toSource(row) : undefined;
  }

  getSourceBySha256(sha256: string): CatalogueSource | undefined {
    const row = this.#database
      .prepare('SELECT * FROM catalogue_sources WHERE sha256 = ?')
      .get(sha256) as SourceRow | undefined;
    return row ? toSource(row) : undefined;
  }

  getStatus(): CatalogueStatus {
    const sourceRow = this.#database
      .prepare(`
        SELECT * FROM catalogue_sources
        ORDER BY registered_at DESC, id DESC LIMIT 1
      `)
      .get() as SourceRow | undefined;
    if (!sourceRow) return { source: null, job: null };
    const jobRow = this.#database
      .prepare(`
        SELECT * FROM catalogue_ingestion_jobs
        WHERE source_id = ? ORDER BY updated_at DESC, id DESC LIMIT 1
      `)
      .get(sourceRow.id) as JobRow | undefined;
    return { source: toSource(sourceRow), job: jobRow ? toJob(jobRow) : null };
  }

  createJob(sourceId: string): IngestionJob {
    const now = new Date().toISOString();
    const interruptedError = JSON.stringify({
      message: 'The previous ingestion did not finish and was superseded by a restart.',
    });
    this.#database.exec('BEGIN IMMEDIATE');
    try {
      this.#database
        .prepare(`
          UPDATE catalogue_ingestion_jobs
          SET status = 'failed', stage = 'interrupted', error_json = ?,
              updated_at = ?, completed_at = ?
          WHERE source_id = ? AND status IN ('pending', 'running')
        `)
        .run(interruptedError, now, now, sourceId);
      const id = `ingestion_${randomUUID()}`;
      this.#database
        .prepare(`
          INSERT INTO catalogue_ingestion_jobs(
            id, source_id, status, stage, processed_items, total_items,
            started_at, updated_at
          ) VALUES (?, ?, 'running', 'preparing', 0, 0, ?, ?)
        `)
        .run(id, sourceId, now, now);
      this.#database
        .prepare("UPDATE catalogue_sources SET state = 'ingesting', validation_json = NULL WHERE id = ?")
        .run(sourceId);
      this.#database.exec('COMMIT');
      return this.getJob(id) as IngestionJob;
    } catch (error) {
      this.#database.exec('ROLLBACK');
      throw error;
    }
  }

  getJob(jobId: string): IngestionJob | undefined {
    const row = this.#database
      .prepare('SELECT * FROM catalogue_ingestion_jobs WHERE id = ?')
      .get(jobId) as JobRow | undefined;
    return row ? toJob(row) : undefined;
  }

  prepareSource(sourceId: string, jobId: string): void {
    this.#database.exec('BEGIN IMMEDIATE');
    try {
      this.#database.prepare('DELETE FROM catalogue_variable_fts WHERE source_id = ?').run(sourceId);
      this.#database.prepare('DELETE FROM catalogue_hierarchy_fts WHERE source_id = ?').run(sourceId);
      this.#database
        .prepare('DELETE FROM catalogue_hierarchy_memberships WHERE source_id = ?')
        .run(sourceId);
      this.#database.prepare('DELETE FROM catalogue_hierarchy_nodes WHERE source_id = ?').run(sourceId);
      this.#database.prepare('DELETE FROM catalogue_variables WHERE source_id = ?').run(sourceId);
      this.#updateProgress(jobId, 'preparing', 1, 1);
      this.#database.exec('COMMIT');
    } catch (error) {
      this.#database.exec('ROLLBACK');
      throw error;
    }
  }

  async importRnums(
    sourceId: string,
    jobId: string,
    records: AsyncIterable<RnumRecord>,
    onProgress?: (progress: IngestionProgress) => void,
  ): Promise<ImportResult> {
    const statement = this.#database.prepare(`
      INSERT INTO catalogue_variables(source_id, rnum, compact_rnum, archive_position, source_location)
      VALUES (?, ?, ?, ?, 'NLSY79 reference-number list')
    `);
    return this.#consumeBatches({
      sourceId,
      jobId,
      stage: 'reference-numbers',
      total: 0,
      records,
      statement,
      apply: (record) => statement.run(sourceId, record.rnum, record.compactRnum, record.position),
      onProgress,
    });
  }

  async importSdf(
    sourceId: string,
    jobId: string,
    records: AsyncIterable<SdfRecord>,
    total: number,
    onProgress?: (progress: IngestionProgress) => void,
  ): Promise<ImportResult> {
    const statement = this.#database.prepare(`
      UPDATE catalogue_variables
      SET year = ?, description = ?, question_name = ?, source_location = 'NLSY79 SDF'
      WHERE source_id = ? AND rnum = ?
    `);
    return this.#consumeBatches({
      sourceId,
      jobId,
      stage: 'short-descriptions',
      total,
      records,
      statement,
      apply: (record) => statement.run(
        record.year,
        record.description,
        record.questionName,
        sourceId,
        record.rnum,
      ),
      onProgress,
    });
  }

  async importCodebook(
    sourceId: string,
    jobId: string,
    records: AsyncIterable<CodebookRecord>,
    total: number,
    onProgress?: (progress: IngestionProgress) => void,
  ): Promise<ImportResult> {
    const statement = this.#database.prepare(`
      UPDATE catalogue_variables
      SET year = CASE WHEN year = '' THEN ? ELSE year END,
          variable_type = ?,
          original_question_name = ?,
          question_text = ?,
          universe_text = ?,
          value_labels_json = ?,
          codebook_text = ?,
          source_location = 'NLSY79 reference-number list; NLSY79 SDF; NLSY79 CDB'
      WHERE source_id = ? AND rnum = ?
    `);
    return this.#consumeBatches({
      sourceId,
      jobId,
      stage: 'codebook',
      total,
      records,
      statement,
      apply: (record) => statement.run(
        record.year,
        record.variableType,
        record.originalQuestionName,
        record.questionText,
        record.universeText,
        JSON.stringify(record.valueLabels),
        record.codebookText,
        sourceId,
        record.rnum,
      ),
      onProgress,
    });
  }

  async importHierarchyNodes(
    sourceId: string,
    jobId: string,
    records: AsyncIterable<HierarchyNodeRecord>,
    total: number,
    onProgress?: (progress: IngestionProgress) => void,
  ): Promise<ImportResult> {
    const statement = this.#database.prepare(`
      INSERT INTO catalogue_hierarchy_nodes(
        source_id, node_id, parent_id, title, expected_count, node_type,
        depth, provenance, membership_provenance
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    return this.#consumeBatches({
      sourceId,
      jobId,
      stage: 'hierarchy-nodes',
      total,
      records,
      statement,
      apply: (record) => statement.run(
        sourceId,
        record.nodeId,
        record.parentId,
        record.title,
        record.expectedCount,
        record.nodeType,
        record.depth,
        record.provenance,
        record.membershipProvenance,
      ),
      onProgress,
    });
  }

  async importHierarchyMemberships(
    sourceId: string,
    jobId: string,
    records: AsyncIterable<HierarchyMembershipRecord>,
    total: number,
    onProgress?: (progress: IngestionProgress) => void,
  ): Promise<ImportResult> {
    const statement = this.#database.prepare(`
      INSERT INTO catalogue_hierarchy_memberships(source_id, node_id, rnum, provenance)
      VALUES (?, ?, ?, ?)
    `);
    return this.#consumeBatches({
      sourceId,
      jobId,
      stage: 'hierarchy-memberships',
      total,
      records,
      statement,
      apply: (record) => statement.run(sourceId, record.nodeId, record.rnum, record.provenance),
      onProgress,
    });
  }

  async #consumeBatches<T>(options: {
    sourceId: string;
    jobId: string;
    stage: string;
    total: number;
    records: AsyncIterable<T>;
    statement: StatementSync;
    apply(record: T): { changes: number | bigint };
    onProgress: ((progress: IngestionProgress) => void) | undefined;
  }): Promise<ImportResult> {
    let processed = 0;
    let unmatched = 0;
    let transactionOpen = false;
    const begin = (): void => {
      this.#database.exec('BEGIN IMMEDIATE');
      transactionOpen = true;
    };
    const commit = (): void => {
      this.#updateProgress(options.jobId, options.stage, processed, options.total);
      this.#database.exec('COMMIT');
      transactionOpen = false;
      options.onProgress?.({
        jobId: options.jobId,
        stage: options.stage,
        processed,
        total: options.total,
      });
    };

    begin();
    try {
      for await (const record of options.records) {
        const result = options.apply(record);
        if (Number(result.changes) === 0) unmatched += 1;
        processed += 1;
        if (processed % BATCH_SIZE === 0) {
          commit();
          begin();
        }
      }
      commit();
      return { processed, unmatched };
    } catch (error) {
      if (transactionOpen) this.#database.exec('ROLLBACK');
      throw error;
    }
  }

  rebuildSearchIndexes(sourceId: string, jobId: string): void {
    this.#database.exec('BEGIN IMMEDIATE');
    try {
      this.#database.prepare('DELETE FROM catalogue_variable_fts WHERE source_id = ?').run(sourceId);
      this.#database.prepare('DELETE FROM catalogue_hierarchy_fts WHERE source_id = ?').run(sourceId);
      this.#database.prepare(`
        INSERT INTO catalogue_variable_fts(
          source_id, rnum, question_name, description, question_text, universe_text, codebook_text
        )
        SELECT source_id, rnum, question_name, description, question_text, universe_text, codebook_text
        FROM catalogue_variables
        WHERE source_id = ?
      `).run(sourceId);
      this.#database.prepare(`
        INSERT INTO catalogue_hierarchy_fts(source_id, node_id, title)
        SELECT source_id, node_id, title
        FROM catalogue_hierarchy_nodes
        WHERE source_id = ?
      `).run(sourceId);
      this.#updateProgress(jobId, 'search-indexes', 1, 1);
      this.#database.exec('COMMIT');
    } catch (error) {
      this.#database.exec('ROLLBACK');
      throw error;
    }
  }

  validateSource(sourceId: string): CatalogueValidationReport {
    const scalar = (sql: string): number => {
      const row = this.#database.prepare(sql).get(sourceId) as { value: number };
      return row.value;
    };
    const metrics = {
      variableCount: scalar('SELECT COUNT(*) AS value FROM catalogue_variables WHERE source_id = ?'),
      sdfCount: scalar("SELECT COUNT(*) AS value FROM catalogue_variables WHERE source_id = ? AND description <> ''"),
      codebookCount: scalar("SELECT COUNT(*) AS value FROM catalogue_variables WHERE source_id = ? AND codebook_text <> ''"),
      hierarchyNodeCount: scalar('SELECT COUNT(*) AS value FROM catalogue_hierarchy_nodes WHERE source_id = ?'),
      hierarchyRootCount: scalar("SELECT COUNT(*) AS value FROM catalogue_hierarchy_nodes WHERE source_id = ? AND parent_id IS NULL"),
      maximumHierarchyDepth: scalar('SELECT COALESCE(MAX(depth), 0) AS value FROM catalogue_hierarchy_nodes WHERE source_id = ?'),
      hierarchyMembershipCount: scalar('SELECT COUNT(*) AS value FROM catalogue_hierarchy_memberships WHERE source_id = ?'),
      uniqueHierarchyRnumCount: scalar('SELECT COUNT(DISTINCT rnum) AS value FROM catalogue_hierarchy_memberships WHERE source_id = ?'),
    };

    const positionCount = scalar('SELECT COUNT(DISTINCT archive_position) AS value FROM catalogue_variables WHERE source_id = ?');
    const anchor = (where: string): number => scalar(
      `SELECT COUNT(*) AS value FROM catalogue_variables WHERE source_id = ? AND (${where})`,
    );
    const checks: CatalogueValidationCheck[] = [
      {
        id: 'variable-count-range',
        passed: metrics.variableCount >= 150_000 && metrics.variableCount <= 220_000,
        actual: metrics.variableCount,
        expected: '150,000 to 220,000 variables',
        severity: 'error',
      },
      {
        id: 'unique-ordered-positions',
        passed: positionCount === metrics.variableCount,
        actual: positionCount,
        expected: 'one unique archive position per variable',
        severity: 'error',
      },
      {
        id: 'sdf-coverage',
        passed: metrics.sdfCount === metrics.variableCount,
        actual: metrics.sdfCount,
        expected: 'short description for every variable',
        severity: 'error',
      },
      {
        id: 'codebook-coverage',
        passed: metrics.codebookCount === metrics.variableCount,
        actual: metrics.codebookCount,
        expected: 'codebook block for every variable',
        severity: 'error',
      },
      {
        id: 'official-hierarchy-topology',
        passed: metrics.hierarchyNodeCount === 768
          && metrics.hierarchyRootCount === 12
          && metrics.maximumHierarchyDepth === 5,
        actual: `${metrics.hierarchyNodeCount} nodes, ${metrics.hierarchyRootCount} roots, depth ${metrics.maximumHierarchyDepth}`,
        expected: '768 nodes, 12 roots, maximum depth 5',
        severity: 'error',
      },
      {
        id: 'official-hierarchy-memberships',
        passed: metrics.hierarchyMembershipCount === 349_989
          && metrics.uniqueHierarchyRnumCount === 79_032,
        actual: `${metrics.hierarchyMembershipCount} edges, ${metrics.uniqueHierarchyRnumCount} unique RNUMs`,
        expected: '349,989 edges and 79,032 unique RNUMs',
        severity: 'error',
      },
      {
        id: 'respondent-identifier-anchor',
        passed: anchor("question_name LIKE '%CASEID%' OR description LIKE '%CASE ID%' OR description LIKE '%IDENTIFICATION CODE%'") > 0,
        actual: anchor("question_name LIKE '%CASEID%' OR description LIKE '%CASE ID%' OR description LIKE '%IDENTIFICATION CODE%'") > 0,
        expected: 'at least one respondent identifier variable',
        severity: 'error',
      },
      {
        id: 'sex-anchor',
        passed: anchor("question_name IN ('SAMPLE_SEX', 'SEX') OR description = 'SEX OF R' OR description LIKE 'SEX OF RESPONDENT%'") > 0,
        actual: anchor("question_name IN ('SAMPLE_SEX', 'SEX') OR description = 'SEX OF R' OR description LIKE 'SEX OF RESPONDENT%'") > 0,
        expected: 'at least one respondent sex variable',
        severity: 'error',
      },
      {
        id: 'weight-anchor',
        passed: anchor("description LIKE '%SAMPLING WEIGHT%' OR question_name LIKE '%WEIGHT%'") > 0,
        actual: anchor("description LIKE '%SAMPLING WEIGHT%' OR question_name LIKE '%WEIGHT%'") > 0,
        expected: 'at least one sampling weight variable',
        severity: 'error',
      },
      {
        id: 'contraception-anchor',
        passed: anchor("rnum = 'R07746.00' AND description LIKE '%PILL%'") === 1,
        actual: anchor("rnum = 'R07746.00' AND description LIKE '%PILL%'") === 1,
        expected: 'R07746.00 contraception pill variable',
        severity: 'error',
      },
      {
        id: 'fertility-anchor',
        passed: anchor("description LIKE '%CHILDREN EVER BORN%' OR description LIKE '%EXPECTED%NUMBER OF CHILDREN%' OR description LIKE '%TOTAL%CHILDREN%'") > 0,
        actual: anchor("description LIKE '%CHILDREN EVER BORN%' OR description LIKE '%EXPECTED%NUMBER OF CHILDREN%' OR description LIKE '%TOTAL%CHILDREN%'") > 0,
        expected: 'at least one completed or expected fertility variable',
        severity: 'error',
      },
    ];

    return {
      passed: checks.every((check) => check.severity !== 'error' || check.passed),
      generatedAt: new Date().toISOString(),
      checks,
      metrics,
    };
  }

  publish(sourceId: string, jobId: string, report: CatalogueValidationReport): void {
    if (!report.passed) throw new Error('Catalogue validation failed; the partial catalogue was not published.');
    const now = new Date().toISOString();
    this.#database.exec('BEGIN IMMEDIATE');
    try {
      this.#database
        .prepare("UPDATE catalogue_sources SET state = 'ready', validation_json = ? WHERE id = ?")
        .run(JSON.stringify(report), sourceId);
      this.#database
        .prepare(`
          UPDATE catalogue_ingestion_jobs
          SET status = 'complete', stage = 'complete', updated_at = ?, completed_at = ?
          WHERE id = ?
        `)
        .run(now, now, jobId);
      this.#database.exec('COMMIT');
    } catch (error) {
      this.#database.exec('ROLLBACK');
      throw error;
    }
  }

  fail(sourceId: string, jobId: string, error: unknown): void {
    const now = new Date().toISOString();
    const serialised = JSON.stringify({
      message: error instanceof Error ? error.message : String(error),
      ...(error instanceof Error && error.stack ? { stack: error.stack } : {}),
    });
    this.#database.exec('BEGIN IMMEDIATE');
    try {
      this.#database
        .prepare("UPDATE catalogue_sources SET state = 'failed' WHERE id = ?")
        .run(sourceId);
      this.#database
        .prepare(`
          UPDATE catalogue_ingestion_jobs
          SET status = 'failed', stage = 'failed', error_json = ?,
              updated_at = ?, completed_at = ?
          WHERE id = ?
        `)
        .run(serialised, now, now, jobId);
      this.#database.exec('COMMIT');
    } catch (writeError) {
      this.#database.exec('ROLLBACK');
      throw writeError;
    }
  }

  #updateProgress(jobId: string, stage: string, processed: number, total: number): void {
    this.#database
      .prepare(`
        UPDATE catalogue_ingestion_jobs
        SET status = 'running', stage = ?, processed_items = ?, total_items = ?, updated_at = ?
        WHERE id = ?
      `)
      .run(stage, processed, total, new Date().toISOString(), jobId);
  }

  close(): void {
    this.#database.close();
  }
}

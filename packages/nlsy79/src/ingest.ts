import { stat } from 'node:fs/promises';
import type { CatalogueStatus, IngestionProgress } from '@cohortlab/catalogue';
import { CatalogueStore } from '@cohortlab/catalogue';
import { hashArchive, inspectNlsy79Archive, readMetadataEntryLines } from './archive';
import { loadInvestigatorHierarchy } from './hierarchy';
import { parseCodebookLines, parseRnumLines, parseSdfLines } from './parsers';

export const NLSY79_ADAPTER_VERSION = 'nlsy79-1979-2022-v1';

export interface IngestNlsy79Options {
  archivePath: string;
  hierarchyDirectory: string;
  store: CatalogueStore;
  onProgress?: (progress: IngestionProgress) => void;
}

export interface IngestNlsy79Result {
  status: CatalogueStatus;
  reused: boolean;
}

async function* fromArray<T>(records: T[]): AsyncGenerator<T> {
  for (const record of records) yield record;
}

export async function registerAndIngestNlsy79(
  options: IngestNlsy79Options,
): Promise<IngestNlsy79Result> {
  const inspected = await inspectNlsy79Archive(options.archivePath);
  if (inspected.release !== '1979-2022') {
    throw new Error(`This adapter is pinned to NLSY79 release 1979-2022, not ${inspected.release}.`);
  }
  const sha256 = await hashArchive(inspected.archivePath);
  const sourceId = `source_${sha256.slice(0, 24)}`;
  const source = options.store.registerSource({
    id: sourceId,
    release: inspected.release,
    archivePath: inspected.archivePath,
    filename: inspected.filename,
    sizeBytes: inspected.sizeBytes,
    sha256,
    manifest: inspected.manifest,
    adapterVersion: NLSY79_ADAPTER_VERSION,
  });
  if (source.state === 'ready') return { status: options.store.getStatus(), reused: true };

  const job = options.store.createJob(source.id);
  try {
    options.store.prepareSource(source.id, job.id);
    const rnumResult = await options.store.importRnums(
      source.id,
      job.id,
      parseRnumLines(readMetadataEntryLines(inspected.archivePath, inspected.manifest.requiredEntries.rnum)),
      options.onProgress,
    );
    const variableCount = rnumResult.processed;

    const sdfResult = await options.store.importSdf(
      source.id,
      job.id,
      parseSdfLines(readMetadataEntryLines(inspected.archivePath, inspected.manifest.requiredEntries.sdf)),
      variableCount,
      options.onProgress,
    );
    if (sdfResult.processed !== variableCount || sdfResult.unmatched !== 0) {
      throw new Error(`SDF coverage mismatch: ${sdfResult.processed} records, ${sdfResult.unmatched} unmatched, ${variableCount} variables.`);
    }

    const codebookResult = await options.store.importCodebook(
      source.id,
      job.id,
      parseCodebookLines(readMetadataEntryLines(inspected.archivePath, inspected.manifest.requiredEntries.cdb)),
      variableCount,
      options.onProgress,
    );
    if (codebookResult.processed !== variableCount || codebookResult.unmatched !== 0) {
      throw new Error(`Codebook coverage mismatch: ${codebookResult.processed} records, ${codebookResult.unmatched} unmatched, ${variableCount} variables.`);
    }

    const hierarchy = await loadInvestigatorHierarchy(options.hierarchyDirectory);
    const nodeResult = await options.store.importHierarchyNodes(
      source.id,
      job.id,
      fromArray(hierarchy.nodes),
      hierarchy.nodes.length,
      options.onProgress,
    );
    if (nodeResult.processed !== 768 || nodeResult.unmatched !== 0) {
      throw new Error(`Hierarchy node import mismatch: ${nodeResult.processed} records.`);
    }
    const membershipResult = await options.store.importHierarchyMemberships(
      source.id,
      job.id,
      hierarchy.memberships(),
      hierarchy.membershipCount,
      options.onProgress,
    );
    if (membershipResult.processed !== hierarchy.membershipCount || membershipResult.unmatched !== 0) {
      throw new Error(`Hierarchy membership import mismatch: ${membershipResult.processed} records.`);
    }

    options.store.rebuildSearchIndexes(source.id, job.id);
    const report = options.store.validateSource(source.id);
    if (!report.passed) {
      const failures = report.checks.filter((check) => !check.passed && check.severity === 'error');
      throw new Error(`Catalogue health checks failed: ${failures.map((check) => check.id).join(', ')}`);
    }

    const finalFile = await stat(inspected.archivePath);
    if (finalFile.size !== inspected.sizeBytes || finalFile.mtimeMs !== inspected.modifiedAtMs) {
      throw new Error('The NLSY79 source archive changed while metadata was being ingested.');
    }
    options.store.publish(source.id, job.id, report);
    return { status: options.store.getStatus(), reused: false };
  } catch (error) {
    options.store.fail(source.id, job.id, error);
    throw error;
  }
}

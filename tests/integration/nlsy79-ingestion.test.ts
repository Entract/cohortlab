import { createWriteStream, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import yazl from 'yazl';
import {
  CatalogueStore,
  type ArchiveManifest,
  type CatalogueValidationReport,
  type HierarchyMembershipRecord,
  type HierarchyNodeRecord,
} from '@cohortlab/catalogue';
import {
  inspectNlsy79Archive,
  parseCodebookLines,
  parseRnumLines,
  parseSdfLines,
  readMetadataEntryLines,
} from '@cohortlab/nlsy79';

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

async function writeFixtureArchive(destination: string): Promise<void> {
  const zip = new yazl.ZipFile();
  zip.addBuffer(Buffer.from('R0000100\nR0774600\n'), 'nlsy79_all_1979-2022.NLSY79');
  const header = `${'Number'.padEnd(11)}${'Year'.padEnd(8)}${'Variable Description'.padEnd(60)}Question Name`;
  const rows = [
    `${'R00001.00'.padEnd(11)}${'1979'.padEnd(8)}${'CASE ID'.padEnd(60)}CASEID`,
    `${'R07746.00'.padEnd(11)}${'1982'.padEnd(8)}${'CONTRACEPTION METHOD - PILL'.padEnd(60)}Q9-65~000001`,
  ];
  zip.addBuffer(Buffer.from(`Reference\n${header}\n${'-'.repeat(100)}\n${rows.join('\n')}\n`), 'nlsy79_all_1979-2022.sdf');
  const cdb = (rnum: string, questionName: string, year: string, title: string): string => `${rnum}    [${questionName}]                 Survey Year: ${year}\n  PRIMARY VARIABLE\n\n             ${title}\n\nUNIVERSE: Synthetic test respondents\n\n      10       1 YES\n--------------------------------------------------------------------------------\n`;
  zip.addBuffer(
    Buffer.from(cdb('R00001.00', 'CASEID', '1979', 'CASE ID') + cdb('R07746.00', 'Q9-65~000001', '1982', 'CONTRACEPTION METHOD - PILL')),
    'nlsy79_all_1979-2022.cdb',
  );
  zip.addBuffer(Buffer.from('R0000100,R0774600\n1,3\n'), 'nlsy79_all_1979-2022.csv');
  await new Promise<void>((resolve, reject) => {
    zip.outputStream.pipe(createWriteStream(destination)).on('close', resolve).on('error', reject);
    zip.end();
  });
}

async function* records<T>(values: T[]): AsyncGenerator<T> {
  for (const value of values) yield value;
}

describe('NLSY79 metadata-only ingestion boundary', () => {
  it('inspects an archive, refuses respondent rows, and stages searchable metadata', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'cohortlab-ingestion-'));
    temporaryDirectories.push(directory);
    const archivePath = join(directory, 'nlsy79_all_1979-2022.zip');
    await writeFixtureArchive(archivePath);

    const inspected = await inspectNlsy79Archive(archivePath);
    expect(inspected.release).toBe('1979-2022');
    expect(inspected.manifest.entryCount).toBe(4);
    await expect(async () => {
      for await (const line of readMetadataEntryLines(
        archivePath,
        inspected.manifest.requiredEntries.respondentData,
      )) {
        throw new Error(`Unexpected respondent row: ${line}`);
      }
    }).rejects.toThrow('Respondent-data entries cannot be opened');

    const store = new CatalogueStore(join(directory, 'catalogue.sqlite'));
    try {
      const manifest = inspected.manifest as ArchiveManifest;
      const source = store.registerSource({
        id: 'source_fixture',
        release: inspected.release,
        archivePath,
        filename: inspected.filename,
        sizeBytes: inspected.sizeBytes,
        sha256: '1'.repeat(64),
        manifest,
        adapterVersion: 'test',
      });
      const job = store.createJob(source.id);
      store.prepareSource(source.id, job.id);
      const rnums = await store.importRnums(
        source.id,
        job.id,
        parseRnumLines(readMetadataEntryLines(archivePath, manifest.requiredEntries.rnum)),
      );
      const sdf = await store.importSdf(
        source.id,
        job.id,
        parseSdfLines(readMetadataEntryLines(archivePath, manifest.requiredEntries.sdf)),
        rnums.processed,
      );
      const cdb = await store.importCodebook(
        source.id,
        job.id,
        parseCodebookLines(readMetadataEntryLines(archivePath, manifest.requiredEntries.cdb)),
        rnums.processed,
      );
      expect({ rnums, sdf, cdb }).toEqual({
        rnums: { processed: 2, unmatched: 0 },
        sdf: { processed: 2, unmatched: 0 },
        cdb: { processed: 2, unmatched: 0 },
      });
      expect(store.getJob(job.id)).toMatchObject({
        stage: 'codebook',
        processedItems: 2,
        totalItems: 2,
      });
      const report = store.validateSource(source.id);
      expect(report.metrics).toMatchObject({ variableCount: 2, sdfCount: 2, codebookCount: 2 });
      expect(report.passed).toBe(false);

      const hierarchyNodes: HierarchyNodeRecord[] = [
        {
          nodeId: 'root_health',
          parentId: null,
          title: 'Health',
          expectedCount: 1,
          nodeType: 'root',
          depth: 0,
          provenance: 'source',
          membershipProvenance: 'investigator-descendant-union',
        },
        {
          nodeId: 'leaf_birth_control',
          parentId: 'root_health',
          title: 'Birth control',
          expectedCount: 1,
          nodeType: 'leaf',
          depth: 1,
          provenance: 'source',
          membershipProvenance: 'investigator-direct',
        },
      ];
      const memberships: HierarchyMembershipRecord[] = [
        { nodeId: 'root_health', rnum: 'R07746.00', provenance: 'investigator-descendant-union' },
        { nodeId: 'leaf_birth_control', rnum: 'R07746.00', provenance: 'investigator-direct' },
      ];
      await store.importHierarchyNodes(source.id, job.id, records(hierarchyNodes), 2);
      await store.importHierarchyMemberships(source.id, job.id, records(memberships), 2);
      store.rebuildSearchIndexes(source.id, job.id);
      const syntheticReport: CatalogueValidationReport = {
        passed: true,
        generatedAt: new Date().toISOString(),
        checks: [],
        metrics: {
          variableCount: 2,
          sdfCount: 2,
          codebookCount: 2,
          hierarchyNodeCount: 2,
          hierarchyRootCount: 1,
          maximumHierarchyDepth: 1,
          hierarchyMembershipCount: 2,
          uniqueHierarchyRnumCount: 1,
        },
      };
      store.publish(source.id, job.id, syntheticReport);
      expect(store.listHierarchyRoots()).toMatchObject([
        { nodeId: 'root_health', title: 'Health', provenance: 'source', path: ['Health'] },
      ]);
      expect(store.listHierarchyChildren('root_health')).toMatchObject([
        { nodeId: 'leaf_birth_control', title: 'Birth control', path: ['Health', 'Birth control'] },
      ]);
      expect(store.search('pill', 10)).toMatchObject({
        groups: [{ node: { nodeId: 'leaf_birth_control' }, variables: [{ rnum: 'R07746.00' }] }],
      });
      expect(store.search('pill', 10, 1982, 1982).returnedVariableCount).toBe(1);
      expect(store.search('pill', 10, 2000, 2022).returnedVariableCount).toBe(0);
      expect(store.getVariable('R07746.00')).toMatchObject({
        rnum: 'R07746.00',
        description: 'CONTRACEPTION METHOD - PILL',
        hierarchy: [{ nodeId: 'leaf_birth_control', provenance: 'source' }],
      });
    } finally {
      store.close();
    }
  });
});

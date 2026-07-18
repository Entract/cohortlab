import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CatalogueStore } from '@cohortlab/catalogue';
import { registerAndIngestNlsy79 } from '@cohortlab/nlsy79';

const archivePath = process.env.NLSY79_ARCHIVE;
const describeReal = archivePath ? describe : describe.skip;

describeReal('real NLSY79 archive ingestion', () => {
  it('publishes a validated metadata catalogue without materialising respondent rows', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'cohortlab-real-ingestion-'));
    const store = new CatalogueStore(join(directory, 'catalogue.sqlite'));
    try {
      const result = await registerAndIngestNlsy79({
        archivePath: archivePath as string,
        hierarchyDirectory: resolve('data/metadata/nlsy79/investigator'),
        store,
      });
      expect(result.status.source?.state).toBe('ready');
      expect(result.status.source?.validation).toMatchObject({
        passed: true,
        metrics: {
          variableCount: 178_014,
          hierarchyNodeCount: 768,
          hierarchyMembershipCount: 349_989,
          uniqueHierarchyRnumCount: 79_032,
        },
      });
      expect(result.status.source?.manifest.requiredEntries.respondentData).toMatch(/\.(csv|dat)$/i);
    } finally {
      store.close();
      rmSync(directory, { recursive: true, force: true });
    }
  }, 15 * 60_000);
});

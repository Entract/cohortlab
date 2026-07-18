import { dialog } from 'electron';
import type { CatalogueStatus } from '@cohortlab/catalogue';
import { CatalogueStore } from '@cohortlab/catalogue';
import { registerAndIngestNlsy79 } from '@cohortlab/nlsy79';

export class DatasetService {
  constructor(
    private readonly store: CatalogueStore,
    private readonly hierarchyDirectory: string,
  ) {}

  status(): CatalogueStatus {
    return this.store.getStatus();
  }

  async chooseAndIngest(): Promise<{
    cancelled: boolean;
    status: CatalogueStatus;
    reused: boolean;
  }> {
    const selection = await dialog.showOpenDialog({
      title: 'Select the official NLSY79 archive',
      buttonLabel: 'Register and index metadata',
      properties: ['openFile'],
      filters: [{ name: 'ZIP archives', extensions: ['zip'] }],
    });
    const archivePath = selection.filePaths[0];
    if (selection.canceled || !archivePath) {
      return { cancelled: true, status: this.store.getStatus(), reused: false };
    }

    const result = await registerAndIngestNlsy79({
      archivePath,
      hierarchyDirectory: this.hierarchyDirectory,
      store: this.store,
    });
    return { cancelled: false, status: result.status, reused: result.reused };
  }
}

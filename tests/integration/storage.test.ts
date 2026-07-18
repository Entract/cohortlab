import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { CohortLabStore } from '@cohortlab/storage';

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

describe('CohortLabStore', () => {
  it('migrates a new database and persists projects and conversation messages', () => {
    const directory = mkdtempSync(join(tmpdir(), 'cohortlab-store-'));
    temporaryDirectories.push(directory);
    const databasePath = join(directory, 'workspace.sqlite');

    const firstSession = new CohortLabStore(databasePath);
    const project = firstSession.ensureDefaultProject();
    const message = firstSession.appendUserMessage({
      projectId: project.id,
      content: '  Study expected and realised family size.  ',
    });
    expect(message.content).toBe('Study expected and realised family size.');
    firstSession.close();

    const secondSession = new CohortLabStore(databasePath);
    try {
      expect(secondSession.listProjects()).toEqual([{ ...project, updatedAt: message.createdAt }]);
      expect(secondSession.listMessages(project.id).map(({ role, content }) => ({ role, content }))).toEqual([
        {
          role: 'assistant',
          content: expect.stringContaining('research conversation'),
        },
        {
          role: 'user',
          content: 'Study expected and realised family size.',
        },
      ]);
    } finally {
      secondSession.close();
    }
  });

  it('rejects messages for unknown projects', () => {
    const store = new CohortLabStore(':memory:');
    expect(() =>
      store.appendUserMessage({ projectId: 'missing', content: 'This should fail.' }),
    ).toThrow('Project not found: missing');
    store.close();
  });
});

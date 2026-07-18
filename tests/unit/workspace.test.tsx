// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  CatalogueHierarchyNode,
  CohortLabApi,
  ConversationMessage,
  DatasetStatus,
  Project,
} from '@cohortlab/contracts';
import { App } from '../../apps/desktop/src/renderer/src/App';

afterEach(cleanup);

const timestamp = '2026-07-19T09:00:00.000Z';

const project: Project = {
  id: 'project_1',
  title: 'Contraception and fertility',
  description: 'Explore method choice and completed fertility.',
  pinned: false,
  createdAt: timestamp,
  updatedAt: timestamp,
};

const welcome: ConversationMessage = {
  id: 'message_1',
  projectId: project.id,
  role: 'assistant',
  content: 'Start with a research question.',
  status: 'complete',
  createdAt: timestamp,
};

const hierarchyRoot: CatalogueHierarchyNode = {
  nodeId: '142624',
  parentId: null,
  title: 'Sexual Activity, Pregnancy & Fertility',
  expectedCount: 2500,
  nodeType: 'root',
  depth: 0,
  provenance: 'source',
  membershipProvenance: 'investigator-descendant-union',
  path: ['Sexual Activity, Pregnancy & Fertility'],
};

const readyDatasetStatus: DatasetStatus = {
  source: {
    id: 'source_1',
    dataset: 'NLSY79',
    release: '1979-2022',
    archivePath: 'C:\\data\\nlsy79_all_1979-2022.zip',
    filename: 'nlsy79_all_1979-2022.zip',
    sizeBytes: 450_000_000,
    sha256: '1'.repeat(64),
    manifest: {
      entryCount: 4,
      compressedSize: 450_000_000,
      uncompressedSize: 7_000_000_000,
      entries: [],
      requiredEntries: {
        rnum: 'source.NLSY79',
        sdf: 'source.sdf',
        cdb: 'source.cdb',
        respondentData: 'source.csv',
      },
      optionalEntries: [],
    },
    adapterVersion: 'test',
    registeredAt: timestamp,
    state: 'ready',
    validation: null,
  },
  job: null,
};

function createApi(): CohortLabApi {
  return {
    projects: {
      list: vi.fn().mockResolvedValue({ ok: true, traceId: 'trace_list', data: [project] }),
      create: vi.fn(),
      open: vi.fn().mockResolvedValue({ ok: true, traceId: 'trace_open', data: project }),
    },
    conversation: {
      list: vi.fn().mockResolvedValue({ ok: true, traceId: 'trace_messages', data: [welcome] }),
      append: vi.fn().mockImplementation(async ({ projectId, content }) => ({
        ok: true,
        traceId: 'trace_append',
        data: {
          id: 'message_2',
          projectId,
          role: 'user',
          content,
          status: 'complete',
          createdAt: timestamp,
        },
      })),
    },
    datasets: {
      status: vi.fn().mockResolvedValue({
        ok: true,
        traceId: 'trace_dataset_status',
        data: { source: null, job: null },
      }),
      chooseAndIngest: vi.fn(),
    },
    catalogue: {
      roots: vi.fn(),
      children: vi.fn(),
      nodeVariables: vi.fn(),
      search: vi.fn(),
      variable: vi.fn(),
    },
  };
}

describe('project conversation workspace', () => {
  it('loads persisted state and appends a user message through the preload API', async () => {
    const api = createApi();
    render(<App api={api} />);

    expect(await screen.findByRole('heading', { name: project.title })).toBeTruthy();
    expect(screen.getByText(welcome.content)).toBeTruthy();
    expect(screen.getByText(project.description)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Discuss a question, hypothesis, or next step'), {
      target: { value: 'Compare contraceptive method groups.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save message' }));

    await waitFor(() => {
      expect(api.conversation.append).toHaveBeenCalledWith({
        projectId: project.id,
        content: 'Compare contraceptive method groups.',
      });
    });
    expect(await screen.findByText('Compare contraceptive method groups.')).toBeTruthy();
  });

  it('opens the validated official hierarchy in the catalogue workspace', async () => {
    const api = createApi();
    api.datasets.status = vi.fn().mockResolvedValue({
      ok: true,
      traceId: 'trace_ready_dataset',
      data: readyDatasetStatus,
    });
    api.catalogue.roots = vi.fn().mockResolvedValue({
      ok: true,
      traceId: 'trace_roots',
      data: [hierarchyRoot],
    });
    render(<App api={api} />);

    fireEvent.click(screen.getByRole('button', { name: /Catalogue/ }));
    expect(await screen.findByRole('heading', { name: 'Browse NLSY79' })).toBeTruthy();
    expect(await screen.findByText(hierarchyRoot.title)).toBeTruthy();
    expect(screen.getByText('768 source nodes · 12 roots · no inferred replacement')).toBeTruthy();
  });
});

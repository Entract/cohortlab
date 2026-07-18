// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { CohortLabApi, ConversationMessage, Project } from '@cohortlab/contracts';
import { App } from '../../apps/desktop/src/renderer/src/App';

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
});

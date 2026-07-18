import { describe, expect, it } from 'vitest';
import {
  appendUserMessageInputSchema,
  createProjectInputSchema,
  projectSchema,
} from '@cohortlab/contracts';

describe('workspace contracts', () => {
  it('normalises project creation input and supplies a description', () => {
    expect(createProjectInputSchema.parse({ title: '  Fertility study  ' })).toEqual({
      title: 'Fertility study',
      description: '',
    });
  });

  it('rejects empty conversation messages', () => {
    const result = appendUserMessageInputSchema.safeParse({
      projectId: 'project_1',
      content: '   ',
    });
    expect(result.success).toBe(false);
  });

  it('requires complete persisted project records', () => {
    const result = projectSchema.safeParse({ id: 'project_1', title: 'Incomplete' });
    expect(result.success).toBe(false);
  });
});

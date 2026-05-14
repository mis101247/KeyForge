import { describe, expect, it } from 'vitest';
import type { Strategy } from '@/lib/types';
import { DEFAULT_LOOP_STEPS, DEFAULT_STRATEGY_PARAMETERS } from '@/lib/strategies/defaults';
import { computeDiff } from '@/lib/utils/diff';

function strategy(overrides: Partial<Strategy> = {}): Strategy {
  return {
    id: 'strategy-1',
    name: 'Diff Strategy',
    version: '1.0.0',
    domain: 'generic',
    loop_steps: DEFAULT_LOOP_STEPS,
    parameters: DEFAULT_STRATEGY_PARAMETERS,
    metadata: {
      author: 'tester',
      description: 'Diff test',
      tags: ['diff'],
      created_at: '2026-05-13T00:00:00.000Z',
      updated_at: '2026-05-13T00:00:00.000Z',
    },
    is_archived: false,
    ...overrides,
  };
}

describe('computeDiff', () => {
  it('returns empty collections for identical strategies', () => {
    const diff = computeDiff(strategy(), strategy());
    expect(diff.added).toEqual([]);
    expect(diff.removed).toEqual([]);
    expect(diff.changed).toEqual({});
  });

  it('tracks top-level name changes', () => {
    const diff = computeDiff(strategy(), strategy({ name: 'New Name' }));
    expect(diff.changed.name).toEqual({ from: 'Diff Strategy', to: 'New Name' });
  });

  it('tracks added loop steps', () => {
    const oldStrategy = strategy({ loop_steps: DEFAULT_LOOP_STEPS.slice(0, 6) });
    const diff = computeDiff(oldStrategy, strategy());
    expect(diff.added).toContain('loop_steps[adapt]');
  });

  it('tracks removed loop steps', () => {
    const newStrategy = strategy({ loop_steps: DEFAULT_LOOP_STEPS.slice(0, 6) });
    const diff = computeDiff(strategy(), newStrategy);
    expect(diff.removed).toContain('loop_steps[adapt]');
  });

  it('tracks nested step timeout changes', () => {
    const changedSteps = DEFAULT_LOOP_STEPS.map((step) =>
      step.name === 'generate' ? { ...step, timeout_ms: 12345 } : step,
    );
    const diff = computeDiff(strategy(), strategy({ loop_steps: changedSteps }));
    expect(diff.changed['loop_steps[generate].timeout_ms']).toEqual({
      from: 10000,
      to: 12345,
    });
  });
});

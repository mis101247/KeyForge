import { describe, expect, it } from 'vitest';
import type { Strategy } from '@/lib/types';
import { DEFAULT_LOOP_STEPS, DEFAULT_STRATEGY_PARAMETERS } from '@/lib/strategies/defaults';
import { validateStrategy } from '@/lib/strategies/validator';

function makeStrategy(overrides: Partial<Strategy> = {}): Strategy {
  return {
    id: 'test-strategy',
    name: 'AMDDA Baseline v1',
    version: '1.0.0',
    domain: 'generic',
    is_archived: false,
    loop_steps: DEFAULT_LOOP_STEPS,
    parameters: DEFAULT_STRATEGY_PARAMETERS,
    metadata: {
      author: 'system',
      description: 'Baseline AMDDA with all 7 steps enabled',
      tags: ['amdda', 'baseline'],
      created_at: '2026-05-13T00:00:00.000Z',
      updated_at: '2026-05-13T00:00:00.000Z',
    },
    ...overrides,
  };
}

describe('validateStrategy', () => {
  it('passes a valid AMDDA strategy', () => {
    expect(validateStrategy(makeStrategy()).valid).toBe(true);
  });

  it('fails when name is missing', () => {
    const strategy = makeStrategy();
    const { name: _name, ...withoutName } = strategy;
    const result = validateStrategy(withoutName);
    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.path === 'name')).toBe(true);
  });

  it('fails when a step name is invalid', () => {
    const strategy = makeStrategy({
      loop_steps: [{ ...DEFAULT_LOOP_STEPS[0], name: 'think' as Strategy['loop_steps'][number]['name'] }],
    });
    const result = validateStrategy(strategy);
    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.path.includes('loop_steps'))).toBe(true);
  });

  it('fails when semver is invalid', () => {
    const result = validateStrategy(makeStrategy({ version: 'v1.0' }));
    expect(result.valid).toBe(false);
  });

  it('fails with an extra top-level field', () => {
    const result = validateStrategy({ ...makeStrategy(), extra: true });
    expect(result.valid).toBe(false);
  });

  it('passes with step conditions', () => {
    const result = validateStrategy(
      makeStrategy({
        loop_steps: [
          {
            ...DEFAULT_LOOP_STEPS[0],
            conditions: { skip_if: 'already_observed', repeat_if: 'missing_context' },
          },
        ],
      }),
    );
    expect(result.valid).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import type { ExperimentConfig, Scenario, Strategy } from '@/lib/types';
import { ExperimentRunner } from '@/lib/experiments/runner';
import { DEFAULT_LOOP_STEPS, DEFAULT_STRATEGY_PARAMETERS } from '@/lib/strategies/defaults';

const strategy: Strategy = {
  id: 'strategy-1',
  name: 'AMDDA Baseline',
  version: '1.0.0',
  domain: 'generic',
  loop_steps: DEFAULT_LOOP_STEPS,
  parameters: DEFAULT_STRATEGY_PARAMETERS,
  metadata: {
    author: 'system',
    description: 'Runner test strategy',
    tags: ['test'],
    created_at: '2026-05-13T00:00:00.000Z',
    updated_at: '2026-05-13T00:00:00.000Z',
  },
  is_archived: false,
};

const scenario: Scenario = {
  id: 'scenario-1',
  name: 'Easy Scenario',
  domain: 'generic',
  description: 'Simple scenario',
  inputs: [
    { key: 'task', value: 'answer plainly', type: 'string' },
    { key: 'priority', value: 1, type: 'number' },
  ],
  expected_outputs: [{ key: 'answer', value: 'expected-answer', matcher: 'contains' }],
  difficulty: 'easy',
  tags: ['test'],
  created_at: '2026-05-13T00:00:00.000Z',
};

const config: ExperimentConfig = {
  max_iterations: 3,
  timeout_ms: 5000,
  seed: 7,
  dry_run: true,
  verbose_trace: true,
};

describe('ExperimentRunner', () => {
  it('produces identical traces with the same seed', async () => {
    const first = await new ExperimentRunner(strategy, scenario, config).run();
    const second = await new ExperimentRunner(strategy, scenario, config).run();
    expect(JSON.stringify(first.trace)).toBe(JSON.stringify(second.trace));
  });

  it('skips disabled steps', async () => {
    const custom = {
      ...strategy,
      loop_steps: strategy.loop_steps.map((step) =>
        step.name === 'score' ? { ...step, enabled: false } : step,
      ),
    };
    const result = await new ExperimentRunner(custom, scenario, { ...config, max_iterations: 1 }).run();
    expect(result.trace.some((entry) => entry.step === 'score')).toBe(false);
  });

  it('does not early stop at threshold 1.0', async () => {
    const custom = { ...strategy, parameters: { ...strategy.parameters, early_stop_threshold: 1.0 } };
    const result = await new ExperimentRunner(custom, scenario, { ...config, max_iterations: 2 }).run();
    expect(new Set(result.trace.map((entry) => entry.iteration)).size).toBe(2);
  });

  it('runs one full enabled-step loop when max_iterations is 1', async () => {
    const result = await new ExperimentRunner(strategy, scenario, { ...config, max_iterations: 1 }).run();
    const enabledCount = strategy.loop_steps.filter((step) => step.enabled).length;
    expect(result.trace).toHaveLength(enabledCount);
  });

  it('completes without error for baseline strategy and easy scenario', async () => {
    const result = await new ExperimentRunner(strategy, scenario, config).run();
    expect(result.trace.length).toBeGreaterThan(0);
    expect(result.trace.every((entry) => entry.error === undefined)).toBe(true);
  });
});

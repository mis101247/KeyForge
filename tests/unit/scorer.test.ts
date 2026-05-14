import { describe, expect, it } from 'vitest';
import type { ExperimentConfig, Scenario, StepTrace } from '@/lib/types';
import {
  containsMatcher,
  exactMatcher,
  rangeMatcher,
  regexMatcher,
} from '@/lib/evaluation/matchers';
import { computeMetrics } from '@/lib/evaluation/scorer';

const scenario: Scenario = {
  id: 'scenario',
  name: 'Metric Scenario',
  domain: 'generic',
  description: 'Metrics test',
  inputs: [{ key: 'prompt', value: 'hello', type: 'string' }],
  expected_outputs: [{ key: 'greeting', value: 'hello', matcher: 'contains' }],
  difficulty: 'easy',
  tags: ['test'],
  created_at: '2026-05-13T00:00:00.000Z',
};

const config: ExperimentConfig = {
  max_iterations: 3,
  timeout_ms: 1000,
  dry_run: true,
  verbose_trace: true,
};

const trace: StepTrace[] = [
  {
    step: 'execute',
    iteration: 1,
    started_at: '2026-05-13T00:00:00.000Z',
    duration_ms: 50,
    input: {},
    output: 'hello world',
  },
  {
    step: 'evaluate',
    iteration: 1,
    started_at: '2026-05-13T00:00:01.000Z',
    duration_ms: 40,
    input: {},
    output: { quality_score: 0.5 },
  },
];

describe('matchers', () => {
  it('exactMatcher returns 1.0 for a match', () => {
    expect(exactMatcher({ a: 1 }, { a: 1 })).toBe(1);
  });

  it('exactMatcher returns 0.0 for a mismatch', () => {
    expect(exactMatcher({ a: 1 }, { a: 2 })).toBe(0);
  });

  it('containsMatcher detects a substring', () => {
    expect(containsMatcher('hello world', 'hello')).toBe(1);
  });

  it('rangeMatcher gives full and partial credit', () => {
    expect(rangeMatcher(10, 9, 1)).toBe(1);
    expect(rangeMatcher(15, 9, 4)).toBe(0.5);
  });

  it('regexMatcher handles match and no-match cases', () => {
    expect(regexMatcher('owner-alice', 'owner-[a-z]+')).toBe(1);
    expect(regexMatcher('owner-123', 'owner-[a-z]+')).toBe(0);
  });
});

describe('computeMetrics', () => {
  it('returns all metric keys', () => {
    const metrics = computeMetrics(trace, scenario, config);
    expect(metrics).toHaveProperty('decision_quality_score');
    expect(metrics).toHaveProperty('adaptation_rate');
    expect(metrics).toHaveProperty('step_efficiency');
    expect(metrics).toHaveProperty('benchmark_coverage');
    expect(metrics).toHaveProperty('convergence_speed');
  });

  it('keeps normalized metrics in range', () => {
    const metrics = computeMetrics(trace, scenario, config);
    for (const key of [
      'decision_quality_score',
      'adaptation_rate',
      'step_efficiency',
      'benchmark_coverage',
      'convergence_speed',
    ] as const) {
      expect(metrics[key]).toBeGreaterThanOrEqual(0);
      expect(metrics[key]).toBeLessThanOrEqual(1);
    }
  });

  it('returns zeroed metrics for an empty trace', () => {
    const metrics = computeMetrics([], scenario, config);
    expect(metrics.steps_executed).toBe(0);
    expect(metrics.decision_quality_score).toBe(0);
    expect(metrics.raw_scores).toEqual({});
  });
});

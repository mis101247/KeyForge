import type { LoopStep } from '@/lib/types';

export const DEFAULT_LOOP_STEPS: LoopStep[] = [
  {
    name: 'observe',
    enabled: true,
    timeout_ms: 5000,
    retries: 1,
    parameters: { depth: 'shallow', sources: ['context'] },
  },
  {
    name: 'decompose',
    enabled: true,
    timeout_ms: 8000,
    retries: 2,
    parameters: { max_subtasks: 5 },
  },
  {
    name: 'generate',
    enabled: true,
    timeout_ms: 10000,
    retries: 2,
    parameters: { candidates: 3, temperature: 0.7 },
  },
  {
    name: 'score',
    enabled: true,
    timeout_ms: 5000,
    retries: 1,
    parameters: { scorer: 'weighted_sum', weights: { feasibility: 0.4, quality: 0.6 } },
  },
  {
    name: 'execute',
    enabled: true,
    timeout_ms: 30000,
    retries: 3,
    parameters: { mode: 'sequential' },
  },
  {
    name: 'evaluate',
    enabled: true,
    timeout_ms: 5000,
    retries: 1,
    parameters: { threshold: 0.75 },
  },
  {
    name: 'adapt',
    enabled: true,
    timeout_ms: 5000,
    retries: 1,
    parameters: { strategy: 'greedy', learning_rate: 0.1 },
  },
];

export const DEFAULT_STRATEGY_PARAMETERS: Record<string, unknown> = {
  max_loops: 5,
  early_stop_threshold: 0.9,
};

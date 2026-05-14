import { describe, expect, it } from 'vitest';
import {
  CodexCliStepExecutor,
  type CodexCliRunRequest,
} from '@/lib/experiments/codex-cli-step-executor';
import type { ExecutionContext, RunnerState } from '@/lib/experiments/step-executors';
import type { ExperimentConfig, Scenario, Strategy } from '@/lib/types';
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
    description: 'Codex executor test strategy',
    tags: ['test'],
    created_at: '2026-05-13T00:00:00.000Z',
    updated_at: '2026-05-13T00:00:00.000Z',
  },
  is_archived: false,
};

const scenario: Scenario = {
  id: 'scenario-1',
  name: 'CLI Scenario',
  domain: 'generic',
  description: 'Simple scenario',
  inputs: [{ key: 'task', value: 'summarize', type: 'string' }],
  expected_outputs: [{ key: 'answer', value: 'summary', matcher: 'contains' }],
  difficulty: 'easy',
  tags: ['test'],
  created_at: '2026-05-13T00:00:00.000Z',
};

const config: ExperimentConfig = {
  max_iterations: 1,
  timeout_ms: 5000,
  seed: 1,
  dry_run: true,
  verbose_trace: true,
};

function makeState(): RunnerState {
  return {
    iteration: 1,
    quality_score: 0,
    observations: [],
    candidates: [],
    selected: undefined,
    subtasks: [],
    parameters: {},
  };
}

function makeContext(): ExecutionContext {
  return {
    scenario,
    strategy,
    config,
    rng: () => 0.5,
  };
}

describe('CodexCliStepExecutor', () => {
  it('runs codex exec with stdin prompt and configured args', async () => {
    let seen: CodexCliRunRequest | undefined;
    const executor = new CodexCliStepExecutor({
      cwd: '/repo',
      model: 'gpt-test',
      sandbox: 'read-only',
      approvalPolicy: 'never',
      commandRunner: async (request) => {
        seen = request;
        return {
          stdout: JSON.stringify({ output: { ok: true }, tokens_used: 12 }),
          stderr: '',
          exitCode: 0,
        };
      },
    });

    const result = await executor.execute(DEFAULT_LOOP_STEPS[0], makeState(), makeContext());

    expect(result.output).toEqual({ ok: true });
    expect(result.tokens_used).toBe(12);
    expect(seen?.command).toBe('codex');
    expect(seen?.args).toEqual([
      'exec',
      '--model',
      'gpt-test',
      '--sandbox',
      'read-only',
      '--ask-for-approval',
      'never',
      '-',
    ]);
    expect(seen?.cwd).toBe('/repo');
    expect(seen?.input).toContain('Return JSON only');
  });

  it('applies state_patch from a JSON response', async () => {
    const state = makeState();
    const executor = new CodexCliStepExecutor({
      commandRunner: async () => ({
        stdout: JSON.stringify({
          output: 'evaluated',
          state_patch: { quality_score: 0.8, subtasks: ['one'] },
        }),
        stderr: '',
        exitCode: 0,
      }),
    });

    const result = await executor.execute(DEFAULT_LOOP_STEPS[1], state, makeContext());

    expect(result.output).toBe('evaluated');
    expect(state.quality_score).toBe(0.8);
    expect(state.subtasks).toEqual(['one']);
  });

  it('uses plain stdout as output when response is not JSON', async () => {
    const executor = new CodexCliStepExecutor({
      commandRunner: async () => ({ stdout: 'plain final answer', stderr: '', exitCode: 0 }),
    });

    const result = await executor.execute(DEFAULT_LOOP_STEPS[0], makeState(), makeContext());

    expect(result.output).toBe('plain final answer');
  });

  it('returns an error result when codex exits nonzero', async () => {
    const executor = new CodexCliStepExecutor({
      commandRunner: async () => ({ stdout: 'partial', stderr: 'failed', exitCode: 1 }),
    });

    const result = await executor.execute(DEFAULT_LOOP_STEPS[0], makeState(), makeContext());

    expect(result.error).toBe('failed');
    expect(result.output).toEqual({ stdout: 'partial', stderr: 'failed' });
  });
});


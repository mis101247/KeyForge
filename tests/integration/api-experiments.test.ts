import { beforeEach, describe, expect, it } from 'vitest';
import type { Experiment, ExperimentResult, Scenario, Strategy } from '@/lib/types';
import { DEFAULT_LOOP_STEPS, DEFAULT_STRATEGY_PARAMETERS } from '@/lib/strategies/defaults';
import { prisma } from '@/lib/storage/client';
import { POST as CREATE_STRATEGY } from '@/app/api/strategies/route';
import { POST as CREATE_SCENARIO } from '@/app/api/scenarios/route';
import { DELETE as DELETE_EXPERIMENT } from '@/app/api/experiments/[id]/route';
import { POST as CREATE_EXPERIMENT } from '@/app/api/experiments/route';
import { POST as RUN_EXPERIMENT } from '@/app/api/experiments/[id]/run/route';
import { GET as GET_RESULTS } from '@/app/api/experiments/[id]/results/route';
import { GET as GET_RESULT } from '@/app/api/results/[id]/route';

function request(url: string, body?: unknown): Request {
  return new Request(url, {
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    headers: body ? { 'content-type': 'application/json' } : undefined,
  });
}

async function json(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

function strategyBody(): Strategy {
  return {
    id: 'strategy-body',
    name: 'Experiment Strategy',
    version: '1.0.0',
    domain: 'generic',
    loop_steps: DEFAULT_LOOP_STEPS,
    parameters: DEFAULT_STRATEGY_PARAMETERS,
    metadata: {
      author: 'tester',
      description: 'Experiment strategy',
      tags: ['test'],
      created_at: '2026-05-13T00:00:00.000Z',
      updated_at: '2026-05-13T00:00:00.000Z',
    },
    is_archived: false,
  };
}

const scenarioBody: Scenario = {
  id: 'scenario-body',
  name: 'Experiment Scenario',
  domain: 'generic',
  description: 'Experiment scenario',
  inputs: [{ key: 'task', value: 'say hello', type: 'string' }],
  expected_outputs: [{ key: 'greeting', value: 'hello', matcher: 'contains' }],
  difficulty: 'easy',
  tags: ['test'],
  created_at: '2026-05-13T00:00:00.000Z',
};

async function createFixtures(): Promise<{ strategy: Strategy; scenario: Scenario; experiment: Experiment }> {
  const strategyResponse = await CREATE_STRATEGY(request('http://localhost/api/strategies', strategyBody()));
  const strategy = (await json(strategyResponse)).data as Strategy;
  const scenarioResponse = await CREATE_SCENARIO(request('http://localhost/api/scenarios', scenarioBody));
  const scenario = (await json(scenarioResponse)).data as Scenario;
  const experimentResponse = await CREATE_EXPERIMENT(
    request('http://localhost/api/experiments', {
      strategy_id: strategy.id,
      scenario_id: scenario.id,
      config: { max_iterations: 1, timeout_ms: 5000, seed: 3, dry_run: true, verbose_trace: true },
    }),
  );
  const experiment = (await json(experimentResponse)).data as Experiment;
  return { strategy, scenario, experiment };
}

beforeEach(async () => {
  await prisma.strategyVersion.deleteMany();
  await prisma.experimentResult.deleteMany();
  await prisma.experiment.deleteMany();
  await prisma.scenario.deleteMany();
  await prisma.strategy.deleteMany();
});

describe('experiments API', () => {
  it('creates an experiment', async () => {
    const { experiment } = await createFixtures();
    expect(experiment.id).toBeTruthy();
    expect(experiment.status).toBe('pending');
  });

  it('runs an experiment and returns metrics', async () => {
    const { experiment } = await createFixtures();
    const response = await RUN_EXPERIMENT(request(`http://localhost/api/experiments/${experiment.id}/run`), {
      params: { id: experiment.id },
    });
    const payload = await json(response);
    const result = (payload.data as { result: ExperimentResult }).result;
    expect(response.status).toBe(200);
    expect(result.metrics).toHaveProperty('decision_quality_score');
    expect(result.metrics).toHaveProperty('adaptation_rate');
    expect(result.metrics).toHaveProperty('step_efficiency');
    expect(result.metrics).toHaveProperty('benchmark_coverage');
    expect(result.metrics).toHaveProperty('convergence_speed');
  });

  it('lists results for an experiment', async () => {
    const { experiment } = await createFixtures();
    await RUN_EXPERIMENT(request(`http://localhost/api/experiments/${experiment.id}/run`), {
      params: { id: experiment.id },
    });
    const response = await GET_RESULTS(request(`http://localhost/api/experiments/${experiment.id}/results`), {
      params: { id: experiment.id },
    });
    const payload = await json(response);
    expect(response.status).toBe(200);
    expect((payload.data as ExperimentResult[]).length).toBeGreaterThanOrEqual(1);
  });

  it('gets a single result', async () => {
    const { experiment } = await createFixtures();
    const run = await RUN_EXPERIMENT(request(`http://localhost/api/experiments/${experiment.id}/run`), {
      params: { id: experiment.id },
    });
    const result = ((await json(run)).data as { result: ExperimentResult }).result;
    const response = await GET_RESULT(request(`http://localhost/api/results/${result.id}`), {
      params: { id: result.id },
    });
    const payload = await json(response);
    expect(response.status).toBe(200);
    expect(typeof (payload.data as ExperimentResult).passed).toBe('boolean');
  });

  it('deletes an experiment', async () => {
    const { experiment } = await createFixtures();
    const response = await DELETE_EXPERIMENT(request(`http://localhost/api/experiments/${experiment.id}`), {
      params: { id: experiment.id },
    });
    expect(response.status).toBe(200);
  });

  it('returns 404 when running a missing experiment', async () => {
    const response = await RUN_EXPERIMENT(request('http://localhost/api/experiments/missing/run'), {
      params: { id: 'missing' },
    });
    expect(response.status).toBe(404);
  });
});

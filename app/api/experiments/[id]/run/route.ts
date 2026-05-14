import { ExperimentRunner } from '@/lib/experiments/runner';
import {
  CodexCliStepExecutor,
  codexCliOptionsFromConfig,
} from '@/lib/experiments/codex-cli-step-executor';
import { computeMetrics } from '@/lib/evaluation/scorer';
import { createResult } from '@/lib/storage/results';
import { findScenarioById } from '@/lib/storage/scenarios';
import { findStrategyById } from '@/lib/storage/strategies';
import { findExperimentById, updateExperiment } from '@/lib/storage/experiments';
import { notFound, ok, serverError } from '@/lib/utils/api-response';
import { nowISO } from '@/lib/utils/date';

interface RouteContext {
  params: { id: string };
}

function shouldUseCodexCli(config: { scenario_overrides?: Record<string, unknown> }): boolean {
  return config.scenario_overrides?.executor === 'codex-cli';
}

export async function POST(_request: Request, context: RouteContext): Promise<Response> {
  const experiment = await findExperimentById(context.params.id);
  if (!experiment) {
    return notFound('Experiment not found');
  }

  try {
    await updateExperiment(experiment.id, { status: 'running', started_at: nowISO(), error: '' });
    const [strategy, scenario] = await Promise.all([
      findStrategyById(experiment.strategy_id),
      findScenarioById(experiment.scenario_id),
    ]);
    if (!strategy || !scenario) {
      throw new Error('Experiment references missing strategy or scenario');
    }
    const executor = shouldUseCodexCli(experiment.config)
      ? new CodexCliStepExecutor(codexCliOptionsFromConfig(experiment.config))
      : undefined;
    const runnerResult = await new ExperimentRunner(strategy, scenario, experiment.config, executor).run();
    const metrics = computeMetrics(runnerResult.trace, scenario, experiment.config);
    const result = await createResult({
      experiment_id: experiment.id,
      metrics,
      trace: runnerResult.trace,
      duration_ms: runnerResult.duration_ms,
      created_at: nowISO(),
      passed: metrics.benchmark_coverage >= 0.5,
    });
    const completed = await updateExperiment(experiment.id, {
      status: 'completed',
      completed_at: nowISO(),
    });
    return ok({ experiment: completed, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Experiment run failed';
    await updateExperiment(experiment.id, {
      status: 'failed',
      completed_at: nowISO(),
      error: message,
    });
    return serverError(message);
  }
}

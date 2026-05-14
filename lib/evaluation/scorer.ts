import type { EvaluationMetrics, ExperimentConfig, Scenario, StepTrace } from '@/lib/types';
import { applyMatcher } from './matchers';

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function qualityFromEvaluate(entry: StepTrace): number {
  if (
    typeof entry.output === 'object' &&
    entry.output !== null &&
    'quality_score' in entry.output &&
    typeof entry.output.quality_score === 'number'
  ) {
    return entry.output.quality_score;
  }
  return 0;
}

function zeroMetrics(): EvaluationMetrics {
  return {
    decision_quality_score: 0,
    adaptation_rate: 0,
    step_efficiency: 0,
    benchmark_coverage: 0,
    convergence_speed: 0,
    total_iterations: 0,
    steps_executed: 0,
    raw_scores: {},
  };
}

export function computeMetrics(
  trace: StepTrace[],
  scenario: Scenario,
  config: ExperimentConfig,
): EvaluationMetrics {
  if (trace.length === 0 || scenario.expected_outputs.length === 0) {
    return zeroMetrics();
  }

  const lastExecute = [...trace].reverse().find((entry) => entry.step === 'execute');
  const rawScores = Object.fromEntries(
    scenario.expected_outputs.map((spec) => [
      spec.key,
      lastExecute ? applyMatcher(lastExecute.output, spec) : 0,
    ]),
  );
  const scores = Object.values(rawScores);
  const decisionQuality = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const benchmarkCoverage = scores.filter((score) => score >= 1).length / scores.length;

  const evaluateEntries = trace.filter((entry) => entry.step === 'evaluate');
  const firstQuality = evaluateEntries[0] ? qualityFromEvaluate(evaluateEntries[0]) : 0;
  const lastQuality = evaluateEntries.length > 0
    ? qualityFromEvaluate(evaluateEntries[evaluateEntries.length - 1])
    : decisionQuality;
  const totalIterations = new Set(trace.map((entry) => entry.iteration)).size;
  const adaptationRate = clamp(
    (lastQuality - firstQuality) / Math.max(1, totalIterations - 1),
  );

  const avgMsPerStep = trace.reduce((sum, entry) => sum + entry.duration_ms, 0) / trace.length;
  const stepEfficiency = clamp(1 - avgMsPerStep / 200);
  const maxIterations = Math.max(1, config.max_iterations);
  const convergenceEntry = evaluateEntries.find((entry) => qualityFromEvaluate(entry) >= 0.9);
  const convergenceIteration = convergenceEntry?.iteration ?? maxIterations;

  return {
    decision_quality_score: clamp(decisionQuality),
    adaptation_rate: adaptationRate,
    step_efficiency: stepEfficiency,
    benchmark_coverage: clamp(benchmarkCoverage),
    convergence_speed: clamp(1 - convergenceIteration / maxIterations),
    total_iterations: totalIterations,
    steps_executed: trace.length,
    raw_scores: rawScores,
  };
}

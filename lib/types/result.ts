import type { LoopStepName } from './strategy';

export interface StepTrace {
  step: LoopStepName;
  iteration: number;
  started_at: string;
  duration_ms: number;
  input: unknown;
  output: unknown;
  tokens_used?: number;
  error?: string;
}

export interface EvaluationMetrics {
  decision_quality_score: number;
  adaptation_rate: number;
  step_efficiency: number;
  benchmark_coverage: number;
  convergence_speed: number;
  total_iterations: number;
  steps_executed: number;
  raw_scores: Record<string, number>;
}

export interface ExperimentResult {
  id: string;
  experiment_id: string;
  metrics: EvaluationMetrics;
  trace: StepTrace[];
  duration_ms: number;
  created_at: string;
  passed: boolean;
}

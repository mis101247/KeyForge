export type ExperimentStatus =
  | 'pending'
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface ExperimentConfig {
  max_iterations: number;
  timeout_ms: number;
  seed?: number;
  dry_run: boolean;
  verbose_trace: boolean;
  scenario_overrides?: Record<string, unknown>;
}

export interface Experiment {
  id: string;
  strategy_id: string;
  scenario_id: string;
  config: ExperimentConfig;
  status: ExperimentStatus;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  error?: string;
}

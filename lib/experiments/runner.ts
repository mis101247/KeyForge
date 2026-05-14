import { createRequire } from 'node:module';
import type { ExperimentConfig, Scenario, StepTrace, Strategy } from '@/lib/types';
import {
  type ExecutionContext,
  type RunnerState,
  SimulationStepExecutor,
  type StepExecutor,
} from './step-executors';

export interface RunnerResult {
  trace: StepTrace[];
  duration_ms: number;
}

type SeedRandomFactory = (seed: string) => () => number;

const requireModule = createRequire(import.meta.url);

function fallbackSeededRng(seed: string): () => number {
  let state = seed.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function createRng(seed: number): () => number {
  try {
    const seedrandom = requireModule('seedrandom') as SeedRandomFactory;
    return seedrandom(seed.toString());
  } catch {
    return fallbackSeededRng(seed.toString());
  }
}

function numericParameter(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function traceTime(iteration: number, stepIndex: number): string {
  const offsetMs = iteration * 10_000 + stepIndex * 100;
  return new Date(Date.UTC(2026, 4, 13, 0, 0, 0, offsetMs)).toISOString();
}

export class ExperimentRunner {
  private readonly executor: StepExecutor;

  constructor(
    private readonly strategy: Strategy,
    private readonly scenario: Scenario,
    private readonly config: ExperimentConfig,
    executor?: StepExecutor,
  ) {
    this.executor = executor ?? new SimulationStepExecutor();
  }

  async run(): Promise<RunnerResult> {
    const rng = createRng(this.config.seed ?? 42);
    const maxIterations = Math.min(Math.max(1, this.config.max_iterations), 20);
    const threshold = numericParameter(this.strategy.parameters.early_stop_threshold, 0.9);
    const trace: StepTrace[] = [];
    const state: RunnerState = {
      iteration: 0,
      quality_score: 0,
      observations: [],
      candidates: [],
      selected: undefined,
      subtasks: [],
      parameters: { ...this.strategy.parameters },
    };
    const ctx: ExecutionContext = {
      scenario: this.scenario,
      strategy: this.strategy,
      config: this.config,
      rng,
    };

    let durationTotal = 0;
    for (let iteration = 0; iteration < maxIterations; iteration += 1) {
      state.iteration = iteration + 1;
      const enabledSteps = this.strategy.loop_steps.filter((step) => step.enabled);
      for (let stepIndex = 0; stepIndex < enabledSteps.length; stepIndex += 1) {
        const step = enabledSteps[stepIndex];
        const input = { ...state };
        const result = await this.executor.execute(step, state, ctx);
        const duration_ms = 20 + Math.floor(rng() * 80);
        durationTotal += duration_ms;
        trace.push({
          step: step.name,
          iteration: state.iteration,
          started_at: traceTime(state.iteration, stepIndex),
          duration_ms,
          input,
          output: result.output,
          tokens_used: result.tokens_used,
          error: result.error,
        });
        if (step.name === 'evaluate' && threshold < 1 && state.quality_score >= threshold) {
          return { trace, duration_ms: durationTotal };
        }
      }
    }

    return { trace, duration_ms: durationTotal };
  }
}

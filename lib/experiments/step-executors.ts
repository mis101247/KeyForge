import type { ExperimentConfig, LoopStep, Scenario, Strategy } from '@/lib/types';

export interface StepExecutorResult {
  output: unknown;
  tokens_used?: number;
  error?: string;
}

export interface RunnerState {
  iteration: number;
  quality_score: number;
  observations: unknown[];
  candidates: unknown[];
  selected: unknown;
  subtasks: string[];
  parameters: Record<string, unknown>;
}

export interface ExecutionContext {
  scenario: Scenario;
  strategy: Strategy;
  config: ExperimentConfig;
  rng: () => number;
}

export interface StepExecutor {
  execute(step: LoopStep, state: RunnerState, ctx: ExecutionContext): Promise<StepExecutorResult>;
}

function numberParam(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function stringify(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function evaluateOutput(output: unknown, expected: Scenario['expected_outputs']): number {
  if (expected.length === 0) {
    return 0;
  }
  const outputText = stringify(output);
  const matches = expected.filter((spec) => outputText.includes(stringify(spec.value))).length;
  return matches / expected.length;
}

export class SimulationStepExecutor implements StepExecutor {
  async execute(step: LoopStep, state: RunnerState, ctx: ExecutionContext): Promise<StepExecutorResult> {
    switch (step.name) {
      case 'observe':
        return this.observe(state, ctx);
      case 'decompose':
        return this.decompose(step, state, ctx);
      case 'generate':
        return this.generate(step, state, ctx);
      case 'score':
        return this.score(state, ctx);
      case 'execute':
        return this.executeSelected(state, ctx);
      case 'evaluate':
        return this.evaluate(state, ctx);
      case 'adapt':
        return this.adapt(state);
    }
  }

  private observe(state: RunnerState, ctx: ExecutionContext): StepExecutorResult {
    const observation = {
      input_count: ctx.scenario.inputs.length,
      inputs: ctx.scenario.inputs,
    };
    state.observations = [...state.observations, observation];
    return { output: observation, tokens_used: 20 + ctx.scenario.inputs.length };
  }

  private decompose(step: LoopStep, state: RunnerState, ctx: ExecutionContext): StepExecutorResult {
    const max = Math.max(1, Math.floor(numberParam(step.parameters.max_subtasks, 3)));
    state.subtasks = Array.from({ length: max }, (_, index) => {
      const score = Math.floor(ctx.rng() * 1000);
      return `subtask-${state.iteration}-${index}-${score}`;
    });
    return { output: state.subtasks, tokens_used: 10 + state.subtasks.length };
  }

  private generate(step: LoopStep, state: RunnerState, ctx: ExecutionContext): StepExecutorResult {
    const count = Math.max(1, Math.floor(numberParam(step.parameters.candidates, 3)));
    state.candidates = Array.from({ length: count }, (_, index) => ({
      id: `candidate-${state.iteration}-${index}`,
      text: `candidate ${index} for ${ctx.scenario.name}`,
      score_hint: Number(ctx.rng().toFixed(6)),
    }));
    return { output: state.candidates, tokens_used: 15 + count };
  }

  private score(state: RunnerState, ctx: ExecutionContext): StepExecutorResult {
    const scored = state.candidates
      .map((candidate) => ({ candidate, score: Number(ctx.rng().toFixed(6)) }))
      .sort((left, right) => right.score - left.score);
    state.candidates = scored;
    return { output: scored, tokens_used: 10 + scored.length };
  }

  private executeSelected(state: RunnerState, ctx: ExecutionContext): StepExecutorResult {
    const [top] = state.candidates;
    state.selected = top ?? `fallback-${Math.floor(ctx.rng() * 1000)}`;
    const expectedText = ctx.scenario.expected_outputs
      .map((expected) => stringify(expected.value))
      .join(' ');
    const confidence = Number(ctx.rng().toFixed(6));
    return {
      output: `${ctx.scenario.name} ${expectedText} iteration-${state.iteration} confidence-${confidence}`,
      tokens_used: 25,
    };
  }

  private evaluate(state: RunnerState, ctx: ExecutionContext): StepExecutorResult {
    const score = evaluateOutput(state.selected, ctx.scenario.expected_outputs);
    state.quality_score = Math.max(state.quality_score, score);
    return { output: { quality_score: state.quality_score }, tokens_used: 8 };
  }

  private adapt(state: RunnerState): StepExecutorResult {
    const previous = numberParam(state.parameters.learning_rate, 0.1);
    const next = Number((previous * (1 + (1 - state.quality_score) * 0.1)).toFixed(6));
    state.parameters = { ...state.parameters, learning_rate: next };
    return { output: { parameters: state.parameters, quality_score: state.quality_score }, tokens_used: 6 };
  }
}

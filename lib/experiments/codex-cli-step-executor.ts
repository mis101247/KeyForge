import { spawn } from 'node:child_process';
import type { ExperimentConfig, LoopStep, Scenario, Strategy } from '@/lib/types';
import type { ExecutionContext, RunnerState, StepExecutor, StepExecutorResult } from './step-executors';

export type CodexCliSandbox = 'read-only' | 'workspace-write' | 'danger-full-access';
export type CodexCliApprovalPolicy = 'untrusted' | 'on-request' | 'never';

export interface CodexCliStepExecutorOptions {
  codexPath?: string;
  cwd?: string;
  model?: string;
  sandbox?: CodexCliSandbox;
  approvalPolicy?: CodexCliApprovalPolicy;
  extraArgs?: string[];
  commandRunner?: CodexCliCommandRunner;
}

export interface CodexCliRunRequest {
  command: string;
  args: string[];
  input: string;
  cwd?: string;
  timeout_ms: number;
}

export interface CodexCliRunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export type CodexCliCommandRunner = (request: CodexCliRunRequest) => Promise<CodexCliRunResult>;

interface CodexStepPayload {
  output?: unknown;
  state_patch?: Partial<RunnerState>;
  tokens_used?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function parsePayload(stdout: string): CodexStepPayload {
  const trimmed = stdout.trim();
  if (trimmed.length === 0) {
    return { output: '' };
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  try {
    const parsed: unknown = JSON.parse(candidate);
    return isRecord(parsed) ? parsed : { output: parsed };
  } catch {
    return { output: trimmed };
  }
}

function applyStatePatch(state: RunnerState, patch: Partial<RunnerState> | undefined): void {
  if (!isRecord(patch)) {
    return;
  }
  if (Array.isArray(patch.observations)) {
    state.observations = patch.observations;
  }
  if (Array.isArray(patch.candidates)) {
    state.candidates = patch.candidates;
  }
  if ('selected' in patch) {
    state.selected = patch.selected;
  }
  if (Array.isArray(patch.subtasks) && patch.subtasks.every((item) => typeof item === 'string')) {
    state.subtasks = patch.subtasks;
  }
  if (isRecord(patch.parameters)) {
    state.parameters = patch.parameters;
  }
  const qualityScore = numberValue(patch.quality_score);
  if (qualityScore !== undefined) {
    state.quality_score = qualityScore;
  }
}

function buildPrompt(step: LoopStep, state: RunnerState, ctx: ExecutionContext): string {
  const payload = {
    step,
    state,
    strategy: ctx.strategy,
    scenario: ctx.scenario,
    config: ctx.config,
  };
  return [
    'You are executing one Agent Strategy Lab AMDDA step through Codex CLI.',
    'Return JSON only, with this shape:',
    '{"output": <step output>, "state_patch": <partial RunnerState>, "tokens_used": <number>}.',
    'Only include state_patch fields that should change.',
    '',
    JSON.stringify(payload, null, 2),
  ].join('\n');
}

function buildArgs(options: CodexCliStepExecutorOptions): string[] {
  const args = ['exec'];
  const model = stringValue(options.model);
  if (model) {
    args.push('--model', model);
  }
  if (options.sandbox) {
    args.push('--sandbox', options.sandbox);
  }
  if (options.approvalPolicy) {
    args.push('--ask-for-approval', options.approvalPolicy);
  }
  args.push(...(options.extraArgs ?? []));
  args.push('-');
  return args;
}

function defaultCommandRunner(request: CodexCliRunRequest): Promise<CodexCliRunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(request.command, request.args, {
      cwd: request.cwd,
      env: process.env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const stdout: string[] = [];
    const stderr: string[] = [];
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
    }, request.timeout_ms);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => stdout.push(chunk));
    child.stderr.on('data', (chunk: string) => stderr.push(chunk));
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (exitCode) => {
      clearTimeout(timer);
      resolve({
        stdout: stdout.join(''),
        stderr: stderr.join(''),
        exitCode: exitCode ?? 1,
      });
    });
    child.stdin.end(request.input);
  });
}

export class CodexCliStepExecutor implements StepExecutor {
  private readonly command: string;
  private readonly args: string[];
  private readonly cwd?: string;
  private readonly commandRunner: CodexCliCommandRunner;

  constructor(options: CodexCliStepExecutorOptions = {}) {
    this.command = options.codexPath ?? 'codex';
    this.args = buildArgs(options);
    this.cwd = options.cwd;
    this.commandRunner = options.commandRunner ?? defaultCommandRunner;
  }

  async execute(step: LoopStep, state: RunnerState, ctx: ExecutionContext): Promise<StepExecutorResult> {
    const result = await this.commandRunner({
      command: this.command,
      args: this.args,
      input: buildPrompt(step, state, ctx),
      cwd: this.cwd,
      timeout_ms: Math.min(step.timeout_ms, ctx.config.timeout_ms),
    });

    if (result.exitCode !== 0) {
      const message = result.stderr.trim() || `codex exec exited with code ${result.exitCode}`;
      return { output: { stdout: result.stdout.trim(), stderr: result.stderr.trim() }, error: message };
    }

    const payload = parsePayload(result.stdout);
    applyStatePatch(state, payload.state_patch);
    return {
      output: payload.output ?? result.stdout.trim(),
      tokens_used: numberValue(payload.tokens_used),
    };
  }
}

export function codexCliOptionsFromConfig(config: ExperimentConfig): CodexCliStepExecutorOptions {
  const overrides = config.scenario_overrides;
  const codex = isRecord(overrides?.codex_cli) ? overrides.codex_cli : {};
  return {
    cwd: stringValue(codex.cwd),
    model: stringValue(codex.model),
    sandbox: codex.sandbox === 'read-only' || codex.sandbox === 'workspace-write' || codex.sandbox === 'danger-full-access'
      ? codex.sandbox
      : 'workspace-write',
    approvalPolicy: codex.approval_policy === 'untrusted' || codex.approval_policy === 'on-request' || codex.approval_policy === 'never'
      ? codex.approval_policy
      : 'never',
  };
}


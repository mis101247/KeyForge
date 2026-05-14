# Agent Strategy Lab — Technical Specification

## Strategy JSON Schema (Draft-07)

File: `lib/strategies/schema.json`

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "https://agent-strategy-lab/schemas/strategy/v1.json",
  "title": "Strategy",
  "description": "A reusable, domain-agnostic decision algorithm definition for AI agents",
  "type": "object",
  "required": ["id", "name", "version", "domain", "loop_steps", "parameters", "metadata"],
  "additionalProperties": false,
  "properties": {
    "id":      { "type": "string" },
    "name":    { "type": "string", "minLength": 3, "maxLength": 100 },
    "version": { "type": "string", "pattern": "^[0-9]+\\.[0-9]+\\.[0-9]+$" },
    "domain":  { "type": "string", "enum": ["reasoning","planning","retrieval","coding","negotiation","classification","generic"] },
    "is_archived": { "type": "boolean" },
    "parent_version_id": { "type": "string" },
    "loop_steps": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": ["name", "enabled", "timeout_ms", "retries", "parameters"],
        "additionalProperties": false,
        "properties": {
          "name":       { "type": "string", "enum": ["observe","decompose","generate","score","execute","evaluate","adapt"] },
          "enabled":    { "type": "boolean" },
          "timeout_ms": { "type": "integer", "minimum": 100, "maximum": 300000 },
          "retries":    { "type": "integer", "minimum": 0, "maximum": 10 },
          "parameters": { "type": "object" },
          "conditions": {
            "type": "object",
            "properties": {
              "skip_if":   { "type": "string" },
              "repeat_if": { "type": "string" }
            }
          }
        }
      }
    },
    "parameters": { "type": "object" },
    "metadata": {
      "type": "object",
      "required": ["author", "description", "tags", "created_at", "updated_at"],
      "additionalProperties": false,
      "properties": {
        "author":      { "type": "string" },
        "description": { "type": "string", "maxLength": 2000 },
        "tags":        { "type": "array", "items": { "type": "string" } },
        "created_at":  { "type": "string", "format": "date-time" },
        "updated_at":  { "type": "string", "format": "date-time" },
        "source_url":  { "type": "string", "format": "uri" },
        "license":     { "type": "string" }
      }
    }
  }
}
```

## Canonical Strategy Example (AMDDA Baseline)

```json
{
  "id": "cjld2cjxh0000qzrmn831i7rn",
  "name": "AMDDA Baseline v1",
  "version": "1.0.0",
  "domain": "generic",
  "is_archived": false,
  "loop_steps": [
    { "name": "observe",   "enabled": true, "timeout_ms": 5000,  "retries": 1, "parameters": { "depth": "shallow", "sources": ["context"] } },
    { "name": "decompose", "enabled": true, "timeout_ms": 8000,  "retries": 2, "parameters": { "max_subtasks": 5 } },
    { "name": "generate",  "enabled": true, "timeout_ms": 10000, "retries": 2, "parameters": { "candidates": 3, "temperature": 0.7 } },
    { "name": "score",     "enabled": true, "timeout_ms": 5000,  "retries": 1, "parameters": { "scorer": "weighted_sum", "weights": { "feasibility": 0.4, "quality": 0.6 } } },
    { "name": "execute",   "enabled": true, "timeout_ms": 30000, "retries": 3, "parameters": { "mode": "sequential" } },
    { "name": "evaluate",  "enabled": true, "timeout_ms": 5000,  "retries": 1, "parameters": { "threshold": 0.75 } },
    { "name": "adapt",     "enabled": true, "timeout_ms": 5000,  "retries": 1, "parameters": { "strategy": "greedy", "learning_rate": 0.1 } }
  ],
  "parameters": { "max_loops": 5, "early_stop_threshold": 0.9 },
  "metadata": {
    "author": "system",
    "description": "Baseline AMDDA with all 7 steps enabled",
    "tags": ["amdda", "baseline", "generic"],
    "created_at": "2026-05-13T00:00:00Z",
    "updated_at": "2026-05-13T00:00:00Z"
  }
}
```

## TypeScript Type Definitions

### `lib/types/strategy.ts`
```typescript
export type DomainTag =
  | 'reasoning' | 'planning' | 'retrieval' | 'coding'
  | 'negotiation' | 'classification' | 'generic';

export type LoopStepName =
  | 'observe' | 'decompose' | 'generate' | 'score'
  | 'execute' | 'evaluate' | 'adapt';

export interface LoopStep {
  name: LoopStepName;
  enabled: boolean;
  timeout_ms: number;
  retries: number;
  parameters: Record<string, unknown>;
  conditions?: {
    skip_if?: string;
    repeat_if?: string;
  };
}

export interface StrategyMetadata {
  author: string;
  description: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  source_url?: string;
  license?: string;
}

export interface Strategy {
  id: string;
  name: string;
  version: string;
  domain: DomainTag;
  loop_steps: LoopStep[];
  parameters: Record<string, unknown>;
  metadata: StrategyMetadata;
  is_archived: boolean;
  parent_version_id?: string;
}
```

### `lib/types/scenario.ts`
```typescript
export interface ScenarioInput {
  key: string;
  value: unknown;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
}

export interface ScenarioExpectedOutput {
  key: string;
  value: unknown;
  matcher: 'exact' | 'contains' | 'range' | 'regex' | 'custom';
  tolerance?: number;
}

export interface Scenario {
  id: string;
  name: string;
  domain: DomainTag;
  description: string;
  inputs: ScenarioInput[];
  expected_outputs: ScenarioExpectedOutput[];
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
  created_at: string;
}
```

### `lib/types/experiment.ts`
```typescript
export type ExperimentStatus =
  | 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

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
```

### `lib/types/result.ts`
```typescript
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
```

### `lib/types/version.ts`
```typescript
export interface StrategyDiff {
  added: string[];
  removed: string[];
  changed: Record<string, { from: unknown; to: unknown }>;
  summary: string;
}

export interface StrategyVersion {
  id: string;
  strategy_id: string;
  version: string;
  snapshot: Strategy;
  diff: StrategyDiff | null;
  message: string;
  created_at: string;
  created_by: string;
}
```

## Prisma Schema

File: `prisma/schema.prisma`

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Strategy {
  id                String            @id
  name              String
  version           String
  domain            String
  loop_steps        String
  parameters        String
  metadata          String
  is_archived       Boolean           @default(false)
  parent_version_id String?
  created_at        DateTime          @default(now())
  updated_at        DateTime          @updatedAt
  experiments       Experiment[]
  versions          StrategyVersion[]
}

model Scenario {
  id               String       @id
  name             String
  domain           String
  description      String
  inputs           String
  expected_outputs String
  difficulty       String       @default("medium")
  tags             String
  created_at       DateTime     @default(now())
  experiments      Experiment[]
}

model Experiment {
  id           String             @id
  strategy_id  String
  scenario_id  String
  config       String
  status       String             @default("pending")
  created_at   DateTime           @default(now())
  started_at   DateTime?
  completed_at DateTime?
  error        String?
  strategy     Strategy           @relation(fields: [strategy_id], references: [id])
  scenario     Scenario           @relation(fields: [scenario_id], references: [id])
  results      ExperimentResult[]
}

model ExperimentResult {
  id            String     @id
  experiment_id String
  metrics       String
  trace         String
  duration_ms   Int
  passed        Boolean    @default(false)
  created_at    DateTime   @default(now())
  experiment    Experiment @relation(fields: [experiment_id], references: [id])
}

model StrategyVersion {
  id          String   @id
  strategy_id String
  version     String
  snapshot    String
  diff        String?
  message     String   @default("")
  created_at  DateTime @default(now())
  created_by  String   @default("system")
  strategy    Strategy @relation(fields: [strategy_id], references: [id])
}
```

## Evaluation Metrics Specification

### Decision Quality Score (DQS)
```
dqs = sum(matcher_score(output_i, expected_i)) / total_outputs
```
- `exact` matcher: 1.0 if equal, 0.0 otherwise
- `contains` matcher: 1.0 if output contains expected, 0.0 otherwise
- `range` matcher: 1.0 if within tolerance, partial credit (1 - delta/tolerance) otherwise
- `regex` matcher: 1.0 if regex matches, 0.0 otherwise

### Adaptation Rate
```
adaptation_rate = clamp((dqs_final - dqs_initial) / max(1, iterations - 1), 0, 1)
```

### Step Efficiency (normalized, higher = better)
```
baseline_ms_per_step = 200
step_efficiency = clamp(1 - (avg_ms_per_step / baseline_ms_per_step), 0, 1)
```

### Benchmark Coverage
```
benchmark_coverage = count(matched_outputs) / count(expected_outputs)
```

### Convergence Speed (normalized, higher = better)
```
convergence_iteration = first i where dqs_i >= 0.9 (else max_iterations)
convergence_speed = 1 - (convergence_iteration / max_iterations)
```

## Experiment Runner Contract

```typescript
// lib/experiments/runner.ts

interface RunnerResult {
  trace: StepTrace[];
  duration_ms: number;
}

class ExperimentRunner {
  constructor(strategy: Strategy, scenario: Scenario, config: ExperimentConfig);
  async run(): Promise<RunnerResult>;
}
```

### Step Executor Interface (pluggable)
```typescript
interface StepExecutor {
  execute(
    step: LoopStep,
    state: RunnerState,
    context: ExecutionContext
  ): Promise<StepExecutorResult>;
}

interface RunnerState {
  iteration: number;
  quality_score: number;
  observations: unknown[];
  candidates: unknown[];
  selected: unknown;
  subtasks: unknown[];
}
```

### Determinism Contract
- When `config.seed` is set, all PRNG calls use `seedrandom(seed.toString())`
- Same `strategy` + `scenario` + `config.seed` → identical `trace` output
- Step executors must be pure functions of `(step, state, seed_offset)`

## Agent Export Format

### TypeScript Module (`?format=typescript`)
```typescript
// Generated by Agent Strategy Lab
// Strategy: {name} v{version}
// DO NOT EDIT — regenerate from Agent Strategy Lab

export const STRATEGY_ID = "{id}";
export const STRATEGY_VERSION = "{version}";
export const STRATEGY_DOMAIN = "{domain}";

export interface AgentResult {
  strategyId: string;
  context: Record<string, unknown>;
  config: typeof strategyConfig;
}

export const strategyConfig = { /* full strategy JSON */ } as const;

export async function execute(
  context: Record<string, unknown>
): Promise<AgentResult> {
  return { strategyId: STRATEGY_ID, context, config: strategyConfig };
}
```

### JSON Bundle (`?format=json`)
The raw Strategy JSON plus a `$schema` field pointing to the canonical schema URL.

## API Response Envelope

```typescript
// Success
{ "data": T }
{ "data": T[], "pagination": { "total": number, "page": number, "limit": number } }

// Error
{ "error": string, "code": string }
```

### Error Codes
- `NOT_FOUND` — resource does not exist
- `VALIDATION_ERROR` — input failed schema validation
- `CONFLICT` — duplicate name/version
- `INTERNAL_ERROR` — unexpected server error

## Environment Variables

```
DATABASE_URL="file:./prisma/dev.db"
STRATEGY_MAX_VERSIONS=50
```

## Package Dependencies

### Runtime
```json
{
  "next": "14.2.35",
  "react": "^19.0.0",
  "react-dom": "^19.0.0",
  "@prisma/client": "^5.0.0",
  "ajv": "^8.17.1",
  "ajv-formats": "^3.0.1",
  "@paralleldrive/cuid2": "^2.2.2",
  "diff": "^5.2.0",
  "recharts": "^2.12.0",
  "seedrandom": "^3.0.5",
  "zod": "^3.24.0"
}
```

### Dev
```json
{
  "prisma": "^5.0.0",
  "typescript": "^5.4.0",
  "@types/node": "^20.0.0",
  "@types/react": "^19.0.0",
  "@types/diff": "^5.2.0",
  "@types/seedrandom": "^3.0.8",
  "vitest": "^1.6.0",
  "@vitest/coverage-v8": "^1.6.0",
  "tailwindcss": "^3.4.0",
  "autoprefixer": "^10.4.0",
  "postcss": "^8.4.0"
}
```

## npm Scripts

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "db:migrate": "prisma migrate dev",
    "db:push": "prisma db push",
    "db:seed": "npx ts-node --compiler-options '{\"module\":\"CommonJS\"}' prisma/seed.ts",
    "db:studio": "prisma studio",
    "type-check": "tsc --noEmit"
  }
}
```

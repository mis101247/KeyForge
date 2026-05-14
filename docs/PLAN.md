# Agent Strategy Lab — Architecture Plan

## Problem Definition

AI agents lack a structured way to research, define, test, and improve their own decision-making algorithms. Most agent strategies are ad-hoc, untestable, and non-reusable across domains. There is no systematic platform to treat agent algorithms as first-class artifacts: something that can be versioned, benchmarked, evaluated, and exported.

## Product Goal

Agent Strategy Lab is a web platform where AI can research, design, test, evaluate, and iteratively improve reusable decision algorithms. The output is a library of exportable, domain-agnostic strategy modules that can be plugged into any AI agent.

## User Workflow

1. Browse or create a **Strategy** (algorithm definition)
2. Configure the strategy's loop steps and parameters
3. Select a **Scenario** (benchmark input/output specification)
4. Launch an **Experiment** (run the strategy against the scenario)
5. View **Results** (metrics, step trace, charts)
6. Iterate: edit strategy → re-run experiment → compare versions
7. Export the final strategy as a TypeScript module or JSON bundle

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Next.js App (Web UI)                 │
│  ┌──────────────┐  ┌──────────────┐  ┌────────────────┐ │
│  │  Strategies  │  │  Experiments │  │    Results     │ │
│  │     UI       │  │     UI       │  │     UI         │ │
│  └──────┬───────┘  └──────┬───────┘  └───────┬────────┘ │
│         │                 │                   │          │
│  ┌──────▼─────────────────▼───────────────────▼────────┐ │
│  │                 API Routes (app/api/)                │ │
│  └──────┬─────────────────┬───────────────────┬────────┘ │
│         │                 │                   │          │
│  ┌──────▼──────┐  ┌───────▼──────┐  ┌────────▼───────┐  │
│  │  lib/       │  │  lib/        │  │  lib/          │  │
│  │  storage/   │  │  experiments/│  │  evaluation/   │  │
│  └──────┬──────┘  └───────┬──────┘  └────────┬───────┘  │
│         │                 │                   │          │
│  ┌──────▼──────┐  ┌───────▼──────┐  ┌────────▼───────┐  │
│  │  Prisma /   │  │  Strategy    │  │  Scoring +     │  │
│  │  SQLite DB  │  │  Runner      │  │  Metrics       │  │
│  └─────────────┘  └──────────────┘  └────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

## Core Data Models

### Strategy
```typescript
interface Strategy {
  id: string;                           // CUID
  name: string;
  version: string;                      // semver "1.0.0"
  domain: DomainTag;                    // 'generic' | 'reasoning' | 'planning' | ...
  loop_steps: LoopStep[];               // 7 AMDDA steps, each configurable
  parameters: Record<string, unknown>;  // global strategy-level config
  metadata: StrategyMetadata;           // author, description, tags, timestamps
  is_archived: boolean;
  parent_version_id?: string;
}
```

### LoopStep
```typescript
interface LoopStep {
  name: 'observe'|'decompose'|'generate'|'score'|'execute'|'evaluate'|'adapt';
  enabled: boolean;
  timeout_ms: number;
  retries: number;
  parameters: Record<string, unknown>;
  conditions?: { skip_if?: string; repeat_if?: string };
}
```

### Scenario
```typescript
interface Scenario {
  id: string;
  name: string;
  domain: DomainTag;
  description: string;
  inputs: ScenarioInput[];
  expected_outputs: ScenarioExpectedOutput[];
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
}
```

### Experiment
```typescript
interface Experiment {
  id: string;
  strategy_id: string;
  scenario_id: string;
  config: ExperimentConfig;  // max_iterations, timeout_ms, seed, dry_run
  status: 'pending'|'running'|'completed'|'failed'|'cancelled';
  created_at: string;
  started_at?: string;
  completed_at?: string;
  error?: string;
}
```

### ExperimentResult
```typescript
interface ExperimentResult {
  id: string;
  experiment_id: string;
  metrics: EvaluationMetrics;
  trace: StepTrace[];
  duration_ms: number;
  passed: boolean;
}
```

### StrategyVersion
```typescript
interface StrategyVersion {
  id: string;
  strategy_id: string;
  version: string;
  snapshot: Strategy;          // full Strategy at this point in time
  diff: StrategyDiff | null;   // null for initial version
  message: string;
  created_at: string;
  created_by: string;
}
```

## Algorithm Abstraction

The AMDDA (Adaptive Multi-Domain Decision Algorithm) loop:

```
Observe → Decompose → Generate Options → Score → Execute → Evaluate → Adapt
```

Each step is:
- independently configurable via `parameters`
- independently enable/disable-able
- independently timeout/retry configurable
- pluggable: default simulation executor can be replaced with LLM executor

The `ExperimentRunner` class iterates the loop up to `max_iterations` times. It uses an `early_stop_threshold` to halt early when quality is sufficient.

## Experiment Engine Design

- **Deterministic**: same seed + same strategy = identical trace
- **Synchronous for MVP**: runs inline in API route; cap at 20 iterations / 30s
- **Pluggable executors**: `StepExecutor` interface; default is simulation
- **State machine**: runner maintains `state` object that flows between steps
- **Trace recording**: every step execution recorded in `StepTrace[]`

## Evaluation Metrics

| Metric | Formula | Range |
|--------|---------|-------|
| decision_quality_score | weighted avg of output matcher scores | 0.0–1.0 |
| adaptation_rate | (dqs_final - dqs_initial) / (iterations - 1) | 0.0–1.0 |
| step_efficiency | total_ms / steps_executed | lower=better (normalized) |
| benchmark_coverage | matched_outputs / total_expected | 0.0–1.0 |
| convergence_speed | first iteration where dqs ≥ 0.9 (normalized) | 0.0–1.0 |

## API Design

All routes return `{ data: T }` on success, `{ error: string, code: string }` on error.

### Strategies
- `GET /api/strategies` — list (pagination + domain filter)
- `POST /api/strategies` — create
- `GET /api/strategies/:id` — get single
- `PATCH /api/strategies/:id` — update (auto-creates version snapshot)
- `DELETE /api/strategies/:id` — soft-delete (is_archived=true)
- `GET /api/strategies/:id/versions` — list versions
- `POST /api/strategies/:id/versions` — manual snapshot
- `GET /api/strategies/:id/versions/:vid` — single version
- `GET /api/strategies/:id/export?format=typescript|json` — export agent module

### Experiments
- `GET /api/experiments` — list
- `POST /api/experiments` — create
- `GET /api/experiments/:id` — get + results
- `DELETE /api/experiments/:id` — delete (cascades results)
- `POST /api/experiments/:id/run` — trigger execution (synchronous)
- `GET /api/experiments/:id/results` — list results

### Scenarios
- `GET /api/scenarios` — list
- `POST /api/scenarios` — create
- `GET /api/scenarios/:id` — get
- `PATCH /api/scenarios/:id` — update
- `DELETE /api/scenarios/:id` — delete

### Results
- `GET /api/results/:id` — get single result

## File Structure

```
/
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.ts
├── postcss.config.js
├── vitest.config.ts
├── .env.local
├── .env.example
├── .gitignore
├── AGENTS.md
│
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
│
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   ├── strategies/
│   │   ├── page.tsx
│   │   ├── new/page.tsx
│   │   └── [id]/
│   │       ├── page.tsx
│   │       ├── edit/page.tsx
│   │       └── versions/page.tsx
│   ├── experiments/
│   │   ├── page.tsx
│   │   ├── new/page.tsx
│   │   └── [id]/page.tsx
│   ├── scenarios/
│   │   ├── page.tsx
│   │   └── [id]/page.tsx
│   └── api/
│       ├── strategies/route.ts
│       ├── strategies/[id]/route.ts
│       ├── strategies/[id]/versions/route.ts
│       ├── strategies/[id]/versions/[vid]/route.ts
│       ├── strategies/[id]/export/route.ts
│       ├── experiments/route.ts
│       ├── experiments/[id]/route.ts
│       ├── experiments/[id]/run/route.ts
│       ├── experiments/[id]/results/route.ts
│       ├── scenarios/route.ts
│       ├── scenarios/[id]/route.ts
│       └── results/[id]/route.ts
│
├── components/
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   ├── input.tsx
│   │   ├── select.tsx
│   │   ├── textarea.tsx
│   │   ├── dialog.tsx
│   │   ├── table.tsx
│   │   └── toast.tsx
│   ├── layout/
│   │   ├── navbar.tsx
│   │   ├── sidebar.tsx
│   │   └── page-header.tsx
│   ├── strategy/
│   │   ├── strategy-card.tsx
│   │   ├── strategy-editor.tsx
│   │   ├── loop-step-config.tsx
│   │   └── strategy-export-dialog.tsx
│   ├── experiment/
│   │   ├── experiment-launcher.tsx
│   │   ├── experiment-card.tsx
│   │   └── experiment-status-badge.tsx
│   ├── results/
│   │   ├── metrics-overview.tsx
│   │   ├── step-trace-table.tsx
│   │   ├── quality-score-chart.tsx
│   │   └── benchmark-radar.tsx
│   └── versions/
│       ├── version-timeline.tsx
│       └── diff-viewer.tsx
│
├── lib/
│   ├── types/
│   │   ├── strategy.ts
│   │   ├── scenario.ts
│   │   ├── experiment.ts
│   │   ├── result.ts
│   │   ├── version.ts
│   │   └── index.ts
│   ├── strategies/
│   │   ├── schema.json
│   │   ├── validator.ts
│   │   ├── defaults.ts
│   │   └── semver.ts
│   ├── experiments/
│   │   ├── runner.ts
│   │   └── step-executors.ts
│   ├── evaluation/
│   │   ├── scorer.ts
│   │   ├── matchers.ts
│   │   └── benchmarks.ts
│   ├── storage/
│   │   ├── client.ts
│   │   ├── strategies.ts
│   │   ├── experiments.ts
│   │   ├── results.ts
│   │   └── scenarios.ts
│   ├── agents/
│   │   ├── adapter.ts
│   │   └── templates/
│   │       ├── typescript-module.ts
│   │       └── json-bundle.ts
│   └── utils/
│       ├── cuid.ts
│       ├── date.ts
│       ├── diff.ts
│       └── api-response.ts
│
├── tests/
│   ├── unit/
│   │   ├── validator.test.ts
│   │   ├── runner.test.ts
│   │   ├── scorer.test.ts
│   │   ├── diff.test.ts
│   │   └── adapter.test.ts
│   ├── integration/
│   │   ├── api-strategies.test.ts
│   │   ├── api-experiments.test.ts
│   │   └── api-results.test.ts
│   └── e2e/
│       └── golden-path.test.ts
│
└── docs/
    ├── PLAN.md
    ├── SPEC.md
    └── CODEX_TASKS.md
```

## Implementation Phases

### Phase 1: Foundation (Tasks 01–05)
Scaffold, types, database, storage, validation.

### Phase 2: Core Engine (Tasks 06–07)
Experiment runner, evaluation scorer.

### Phase 3: API Layer (Tasks 08–11)
All REST API routes, versioning, export.

### Phase 4: UI (Tasks 12–16)
Web interface for all features.

### Phase 5: Testing (Tasks 17–18)
Integration tests, E2E tests, seed data.

## Testing Strategy

- **Unit tests**: validator, runner, scorer, diff, adapter (Vitest)
- **Integration tests**: all API routes with in-memory SQLite test DB
- **E2E**: golden path — create strategy → run experiment → view results → export
- **Schema sync test**: validates TypeScript types match JSON Schema

## Risks

1. **Sync runner blocks event loop** → cap at 20 iterations / 30s; `async` interface for upgrade path
2. **SQLite JSON blob type safety** → deserialize only in repositories; runtime Zod parse at boundary
3. **Version snapshot storage growth** → prune to 50 versions per strategy
4. **Simulation not realistic** → pluggable StepExecutor; note in UI that results are simulated
5. **Schema/type drift** → schema-sync unit test runs in CI

## Future Extensions

- LLM-backed step executors (OpenAI, Claude API)
- Async experiment queue (Bull, pg-boss)
- Strategy comparison dashboard (A/B experiments)
- Agent marketplace (publish/import strategies)
- Multi-domain benchmark suites
- Strategy auto-improvement loop (Claude generates new hypotheses)

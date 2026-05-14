# Agent Strategy Lab

Agent Strategy Lab is a local web platform for designing, testing, comparing, and exporting AI agent decision strategies.

Instead of treating an agent workflow as an invisible prompt habit, this project turns it into a structured artifact: a `Strategy` that can be benchmarked against `Scenarios`, executed as `Experiments`, scored with metrics, versioned, and exported for runtimes such as Codex CLI.

## What This Is

Most AI agents do not fail only because the model is weak. They often fail because their operating strategy is vague:

- Did the agent inspect the repo before editing?
- Did it decompose the task?
- Did it compare implementation options?
- Did it run validation?
- Did it adapt after failure?

Agent Strategy Lab helps you test those workflows.

```text
LLM = reasoning engine
Agent = system that uses the engine to do work
Strategy = the agent's operating method
Scenario = benchmark task
Experiment = one strategy run against one scenario
Result = metrics + trace of what happened
```

## Product Flow

```mermaid
flowchart LR
  A["Create Strategy"] --> B["Create Scenario"]
  B --> C["Launch Experiment"]
  C --> D["Run AMDDA Loop"]
  D --> E["Score Result"]
  E --> F["Compare / Iterate"]
  F --> G["Export Strategy"]
```

The main workflow:

1. Create a `Strategy`, for example a coding workflow for Codex CLI.
2. Create a `Scenario`, for example "implement a focused repository change".
3. Launch an `Experiment` using that strategy and scenario.
4. Run the strategy through the simulator or Codex CLI executor.
5. Inspect metrics and step trace.
6. Improve the strategy and compare versions.
7. Export the final strategy as JSON or TypeScript.

## Strategy Model

The default strategy shape is based on the AMDDA loop:

```mermaid
flowchart LR
  O["Observe"] --> D["Decompose"]
  D --> G["Generate"]
  G --> S["Score"]
  S --> X["Execute"]
  X --> E["Evaluate"]
  E --> A["Adapt"]
  A --> O
```

Each step can be configured independently:

- enabled / disabled
- timeout
- retries
- parameters
- optional skip / repeat conditions

That makes agent behavior testable instead of implicit.

## System Architecture

```mermaid
flowchart TB
  UI["Next.js Web UI"] --> API["API Routes"]
  API --> Storage["Storage Repositories"]
  Storage --> DB["SQLite via Prisma"]
  API --> Runner["Experiment Runner"]
  Runner --> Sim["SimulationStepExecutor"]
  Runner --> Codex["CodexCliStepExecutor"]
  Runner --> Eval["Evaluation Scorer"]
  Eval --> Result["ExperimentResult"]
```

Important boundaries:

- JSON blob serialization lives only in `lib/storage/*.ts`.
- Strategy validation uses `lib/strategies/validator.ts`.
- Runner, step executors, and scoring are separate modules.
- Codex CLI is optional and enabled per experiment config.

## Core Concepts

| Concept | Meaning |
| --- | --- |
| `Strategy` | A reusable agent decision workflow |
| `Scenario` | A benchmark task with inputs and expected outputs |
| `Experiment` | A run of one strategy against one scenario |
| `ExperimentResult` | Metrics, trace, duration, pass/fail |
| `StrategyVersion` | Snapshot and diff of a strategy revision |
| `StepExecutor` | Runtime that executes each loop step |

## Quick Start

```bash
npm install
cp .env.example .env.local
npx prisma migrate dev
npm run db:seed
npm run dev
```

Open:

```text
http://localhost:3000
```

If port `3000` is busy, Next.js will pick the next available port, for example `3001`.

## Example: Codex CLI Coding Strategy

This repo includes a concrete example in `examples/`:

```text
examples/codex-cli-coding-strategy.json
examples/codex-cli-coding-scenario.json
examples/codex-cli-experiment-config.json
```

The example strategy tells an agent to:

1. Inspect project instructions and relevant files.
2. Break the user request into focused implementation steps.
3. Generate a conservative implementation plan.
4. Score options by correctness, scope control, testability, and maintainability.
5. Execute small focused edits.
6. Run validation such as `npx tsc --noEmit`.
7. Adapt if validation fails.

### Load The Example

Start the dev server, then post the example strategy:

```bash
curl -X POST http://localhost:3000/api/strategies \
  -H "content-type: application/json" \
  --data-binary @examples/codex-cli-coding-strategy.json
```

Post the example scenario:

```bash
curl -X POST http://localhost:3000/api/scenarios \
  -H "content-type: application/json" \
  --data-binary @examples/codex-cli-coding-scenario.json
```

Create an experiment using the returned `strategy.id` and `scenario.id`:

```bash
curl -X POST http://localhost:3000/api/experiments \
  -H "content-type: application/json" \
  -d '{
    "strategy_id": "YOUR_STRATEGY_ID",
    "scenario_id": "YOUR_SCENARIO_ID",
    "config": {
      "max_iterations": 1,
      "timeout_ms": 180000,
      "seed": 42,
      "dry_run": false,
      "verbose_trace": true,
      "scenario_overrides": {
        "executor": "codex-cli",
        "codex_cli": {
          "cwd": "/path/to/your/repo",
          "model": "gpt-5.2",
          "sandbox": "workspace-write",
          "approval_policy": "never"
        }
      }
    }
  }'
```

Then run the experiment from the UI or API:

```bash
curl -X POST http://localhost:3000/api/experiments/YOUR_EXPERIMENT_ID/run
```

## Codex CLI Integration

Codex CLI is connected through `CodexCliStepExecutor`.

```mermaid
sequenceDiagram
  participant Runner as ExperimentRunner
  participant Exec as CodexCliStepExecutor
  participant CLI as codex exec
  participant Repo as Target Repo

  Runner->>Exec: execute(step, state, context)
  Exec->>CLI: codex exec -
  CLI->>Repo: inspect / edit / validate
  CLI-->>Exec: JSON output + state_patch
  Exec-->>Runner: StepExecutorResult
  Runner->>Runner: append StepTrace
```

The executor sends each step as stdin to:

```bash
codex exec -
```

It asks Codex to return JSON:

```json
{
  "output": "step output",
  "state_patch": {
    "quality_score": 0.8
  },
  "tokens_used": 123
}
```

If Codex returns plain text instead of JSON, the text is stored as step output, but runner state is not patched.

## UI Routes

| Route | Purpose |
| --- | --- |
| `/strategies` | Browse strategies |
| `/strategies/new` | Create a strategy |
| `/scenarios` | Browse benchmark scenarios |
| `/scenarios/new` | Create a scenario |
| `/experiments` | Browse experiment runs |
| `/experiments/new?strategyId=...` | Launch an experiment |

## API Routes

| Route | Purpose |
| --- | --- |
| `GET /api/strategies` | List strategies |
| `POST /api/strategies` | Create strategy |
| `GET /api/strategies/:id/export?format=json` | Export JSON |
| `GET /api/strategies/:id/export?format=typescript` | Export TypeScript |
| `GET /api/scenarios` | List scenarios |
| `POST /api/scenarios` | Create scenario |
| `POST /api/experiments` | Create experiment |
| `POST /api/experiments/:id/run` | Run experiment |
| `GET /api/experiments/:id/results` | Read results |

## Metrics

Experiment results include:

- `decision_quality_score`
- `adaptation_rate`
- `step_efficiency`
- `benchmark_coverage`
- `convergence_speed`
- `total_iterations`
- `steps_executed`

These metrics are not meant to judge the base model alone. They are meant to compare agent workflows under repeatable scenarios.

## Development

```bash
npx tsc --noEmit
npm test
npm run build
npm run db:studio
```

## Current Status

Implemented: core models, Prisma/SQLite persistence, validation, experiment runner, scoring, version history, export, scenario UI, Codex CLI executor, and ready-to-post examples.

Next useful improvements: parse `codex exec --json` JSONL events, add full API/E2E coverage, and build richer benchmark scenario suites.

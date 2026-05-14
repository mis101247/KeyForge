# Agent Strategy Lab — Codex Implementation Tasks

Read PLAN.md and SPEC.md before starting any task.
Complete tasks in order. Do not skip ahead.
Mark each task [DONE] when complete.

---

## Task 01 — Scaffold Next.js 14 Project

### Goal
Create the Next.js 14 project with TypeScript, Tailwind CSS, and Vitest. This is the foundation all other tasks depend on.

### Files to Create or Modify
- `package.json`
- `tsconfig.json`
- `next.config.js`
- `tailwind.config.ts`
- `postcss.config.js`
- `vitest.config.ts`
- `app/layout.tsx`
- `app/page.tsx`
- `app/globals.css`
- `.env.example`
- `.gitignore`

### Implementation Requirements
1. Use `npx create-next-app@14` with flags: `--typescript --tailwind --app --no-src-dir --import-alias "@/*"` OR manually scaffold equivalent structure
2. Add `vitest` and `@vitest/coverage-v8` as dev dependencies
3. Add `vitest.config.ts` that resolves `@/*` paths from project root
4. `app/page.tsx` should render a simple "Agent Strategy Lab" heading (placeholder)
5. `.env.example` should contain: `DATABASE_URL="file:./prisma/dev.db"` and `STRATEGY_MAX_VERSIONS=50`
6. Add `type-check` script: `tsc --noEmit`
7. Add `test` script: `vitest run`

### Acceptance Criteria
- `npx tsc --noEmit` exits 0
- `npm run build` succeeds
- `app/layout.tsx` and `app/page.tsx` exist

### Test Command
```bash
npx tsc --noEmit && npm run build
```

### Notes
Do not install Prisma, AJV, or Recharts in this task — those come in later tasks.

---

## Task 02 — Define TypeScript Types + Strategy JSON Schema

### Goal
Create all TypeScript interfaces and the canonical Strategy JSON Schema. These types are the contract for the entire system.

### Files to Create or Modify
- `lib/types/strategy.ts`
- `lib/types/scenario.ts`
- `lib/types/experiment.ts`
- `lib/types/result.ts`
- `lib/types/version.ts`
- `lib/types/index.ts`
- `lib/strategies/schema.json`

### Implementation Requirements
1. Implement all interfaces exactly as specified in `docs/SPEC.md` under "TypeScript Type Definitions"
2. `lib/types/index.ts` must re-export everything from all 5 type files
3. `lib/strategies/schema.json` must match the JSON Schema in `docs/SPEC.md` under "Strategy JSON Schema"
4. All types must be exported (not default exports)
5. No circular dependencies between type files
6. `LoopStepName` and `DomainTag` must be defined as union types (not enums)

### Acceptance Criteria
- `npx tsc --noEmit` exits 0
- `lib/types/index.ts` exports: `Strategy`, `LoopStep`, `LoopStepName`, `DomainTag`, `StrategyMetadata`, `Scenario`, `ScenarioInput`, `ScenarioExpectedOutput`, `Experiment`, `ExperimentConfig`, `ExperimentStatus`, `ExperimentResult`, `StepTrace`, `EvaluationMetrics`, `StrategyVersion`, `StrategyDiff`
- `lib/strategies/schema.json` is valid JSON

### Test Command
```bash
npx tsc --noEmit
node -e "JSON.parse(require('fs').readFileSync('lib/strategies/schema.json','utf8')); console.log('schema valid')"
```

### Notes
Do not implement validation logic yet — that is Task 05.

---

## Task 03 — Set Up Prisma + SQLite Schema

### Goal
Configure Prisma with SQLite and create the database migration. This is the persistence layer foundation.

### Files to Create or Modify
- `prisma/schema.prisma`
- `.env.local`
- `package.json` (add prisma scripts and prisma seed config)

### Implementation Requirements
1. Install: `npm install @prisma/client` and `npm install -D prisma`
2. `prisma/schema.prisma` must match the schema in `docs/SPEC.md` under "Prisma Schema" exactly (5 models: Strategy, Scenario, Experiment, ExperimentResult, StrategyVersion)
3. `.env.local` must contain `DATABASE_URL="file:./prisma/dev.db"`
4. Run `npx prisma migrate dev --name init` to create initial migration
5. Add scripts to `package.json`:
   - `"db:migrate": "prisma migrate dev"`
   - `"db:push": "prisma db push"`
   - `"db:studio": "prisma studio"`
   - `"db:seed": "npx ts-node --compiler-options '{\"module\":\"CommonJS\"}' prisma/seed.ts"`
6. Add to `package.json`: `"prisma": { "seed": "npx ts-node --compiler-options '{\"module\":\"CommonJS\"}' prisma/seed.ts" }`
7. Create a minimal `prisma/seed.ts` that just logs "Seed complete" (full seed data comes in Task 18)

### Acceptance Criteria
- `npx prisma validate` exits 0
- `prisma/migrations/` directory exists with at least one migration file
- `prisma/dev.db` is created after migration
- `npx tsc --noEmit` still exits 0

### Test Command
```bash
npx prisma validate && npx prisma db push --force-reset
```

### Notes
SQLite file path is relative to `prisma/` directory in `schema.prisma`. Use `"file:./dev.db"` in the env var.

---

## Task 04 — Implement Storage Layer (Repositories) [DONE]

### Goal
Implement typed repository modules for all 5 Prisma models. These are the only places where JSON serialization/deserialization occurs.

### Files to Create or Modify
- `lib/storage/client.ts`
- `lib/storage/strategies.ts`
- `lib/storage/experiments.ts`
- `lib/storage/results.ts`
- `lib/storage/scenarios.ts`

### Implementation Requirements

#### `lib/storage/client.ts`
- Export a `prisma` singleton using the `globalThis` pattern to avoid multiple Prisma Client instances in development (hot reload)

#### Each repository must:
- Import all TypeScript types from `lib/types`
- Serialize all JSON blob fields with `JSON.stringify()` before writing
- Deserialize all JSON blob fields with `JSON.parse()` + type assertions after reading
- Handle `null` → `undefined` for optional fields

#### `lib/storage/strategies.ts` must export:
- `listStrategies(opts?: { domain?: DomainTag; archived?: boolean; page?: number; limit?: number }): Promise<{ items: Strategy[]; total: number }>`
- `findStrategyById(id: string): Promise<Strategy | null>`
- `createStrategy(data: Omit<Strategy, 'id'>): Promise<Strategy>`
- `updateStrategy(id: string, data: Partial<Strategy>): Promise<Strategy>`
- `archiveStrategy(id: string): Promise<Strategy>`
- `listStrategyVersions(strategyId: string): Promise<StrategyVersion[]>`
- `createStrategyVersion(data: Omit<StrategyVersion, 'id'>): Promise<StrategyVersion>`
- `findStrategyVersionById(id: string): Promise<StrategyVersion | null>`
- `pruneStrategyVersions(strategyId: string, maxVersions: number): Promise<void>`

#### `lib/storage/experiments.ts` must export:
- `listExperiments(opts?: { strategy_id?: string; status?: ExperimentStatus; page?: number; limit?: number }): Promise<{ items: Experiment[]; total: number }>`
- `findExperimentById(id: string): Promise<Experiment | null>`
- `createExperiment(data: Omit<Experiment, 'id'>): Promise<Experiment>`
- `updateExperiment(id: string, data: Partial<Experiment>): Promise<Experiment>`
- `deleteExperiment(id: string): Promise<void>`

#### `lib/storage/results.ts` must export:
- `findResultById(id: string): Promise<ExperimentResult | null>`
- `listResultsByExperiment(experimentId: string): Promise<ExperimentResult[]>`
- `createResult(data: Omit<ExperimentResult, 'id'>): Promise<ExperimentResult>`
- `deleteResultsByExperiment(experimentId: string): Promise<void>`

#### `lib/storage/scenarios.ts` must export:
- `listScenarios(opts?: { domain?: DomainTag; difficulty?: string }): Promise<Scenario[]>`
- `findScenarioById(id: string): Promise<Scenario | null>`
- `createScenario(data: Omit<Scenario, 'id'>): Promise<Scenario>`
- `updateScenario(id: string, data: Partial<Scenario>): Promise<Scenario>`
- `deleteScenario(id: string): Promise<void>`

### Acceptance Criteria
- `npx tsc --noEmit` exits 0
- All JSON blob fields are serialized/deserialized in the repository layer

### Test Command
```bash
npx tsc --noEmit
```

### Notes
Import the cuid2 generator from `@paralleldrive/cuid2` — install it in this task: `npm install @paralleldrive/cuid2`. Use `createId()` to generate IDs in `create*` methods.

---

## Task 05 — Implement Strategy Validation [DONE]

### Goal
Build AJV-based validation for Strategy objects plus semver helpers. This guards all API inputs.

### Files to Create or Modify
- `lib/strategies/validator.ts`
- `lib/strategies/defaults.ts`
- `lib/strategies/semver.ts`
- `lib/utils/cuid.ts`
- `lib/utils/date.ts`
- `tests/unit/validator.test.ts`

### Implementation Requirements

#### Install dependencies
`npm install ajv ajv-formats`

#### `lib/strategies/validator.ts`
```typescript
export interface ValidationResult {
  valid: boolean;
  errors: Array<{ path: string; message: string }>;
}
export function validateStrategy(json: unknown): ValidationResult
```
- Use AJV with `allErrors: true` and `strict: false`
- Load `lib/strategies/schema.json` at module init
- Add `ajv-formats` for `date-time` and `uri` format validation

#### `lib/strategies/defaults.ts`
- Export `DEFAULT_LOOP_STEPS: LoopStep[]` — all 7 steps with sensible defaults (see SPEC.md canonical example)
- Export `DEFAULT_STRATEGY_PARAMETERS: Record<string, unknown>` — `{ max_loops: 5, early_stop_threshold: 0.9 }`

#### `lib/strategies/semver.ts`
```typescript
export function bumpVersion(current: string, type: 'patch' | 'minor' | 'major'): string
export function isValidSemver(version: string): boolean
export function compareVersions(a: string, b: string): -1 | 0 | 1
```

#### `lib/utils/cuid.ts`
- Re-export `createId` from `@paralleldrive/cuid2` as `generateId`

#### `lib/utils/date.ts`
- Export `nowISO(): string` — returns `new Date().toISOString()`

#### `tests/unit/validator.test.ts`
Write 6 tests using Vitest:
1. Valid AMDDA strategy passes validation
2. Missing required `name` field fails with path="name"
3. Invalid step name (e.g. "think") fails with path containing "loop_steps"
4. Bad semver "v1.0" fails
5. Extra top-level field fails (`additionalProperties` error)
6. Valid strategy with `conditions` field passes

### Acceptance Criteria
- `npm test tests/unit/validator.test.ts` passes all 6 tests
- `npx tsc --noEmit` exits 0

### Test Command
```bash
npx tsc --noEmit && npm test tests/unit/validator.test.ts
```

### Notes
The AJV schema must be loaded from the JSON file (not re-typed inline) to prevent schema/type drift.

---

## Task 06 — Build Deterministic Experiment Runner [DONE]

### Goal
Implement the core experiment runner and step executors. Must be deterministic with a seed.

### Files to Create or Modify
- `lib/experiments/runner.ts`
- `lib/experiments/step-executors.ts`
- `lib/utils/cuid.ts` (if not already done in Task 05)
- `tests/unit/runner.test.ts`

### Implementation Requirements

#### Install dependencies
`npm install seedrandom && npm install -D @types/seedrandom`

#### `lib/experiments/step-executors.ts`
Define and export:
```typescript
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
```

Implement `SimulationStepExecutor` class that handles all 7 step names:
- `observe`: appends scenario inputs to `state.observations`, returns observation summary
- `decompose`: splits task into `max_subtasks` (from step params) subtasks using `ctx.rng()`
- `generate`: creates `candidates` (from step params) candidate strings using `ctx.rng()`
- `score`: ranks candidates by a deterministic score derived from `ctx.rng()`
- `execute`: selects top candidate, simulates execution (returns selected + some output derived from rng)
- `evaluate`: compares output to scenario expected_outputs, sets quality_score in state (use simple matching)
- `adapt`: adjusts `state.parameters` learning_rate/threshold using quality_score delta

#### `lib/experiments/runner.ts`
```typescript
export class ExperimentRunner {
  constructor(strategy: Strategy, scenario: Scenario, config: ExperimentConfig)
  async run(): Promise<{ trace: StepTrace[]; duration_ms: number }>
}
```
- Create seeded RNG using `seedrandom` (use `config.seed ?? 42`)
- Iterate up to `config.max_iterations` (cap at 20)
- For each enabled step in `strategy.loop_steps`, call `SimulationStepExecutor.execute()`
- Record each call as a `StepTrace` entry
- Check `strategy.parameters.early_stop_threshold` after each `evaluate` step; stop if `state.quality_score >= threshold`
- Total elapsed time in `duration_ms`

#### `tests/unit/runner.test.ts`
Write 5 tests:
1. Same seed produces identical traces (run twice, compare trace JSON)
2. Disabled steps are skipped (set one step enabled=false, verify not in trace)
3. `early_stop_threshold: 1.0` does NOT trigger early stop; runs full `max_iterations`
4. `max_iterations: 1` produces trace with exactly `enabled_steps_count` entries
5. Runner completes without error for AMDDA baseline strategy + easy scenario

### Acceptance Criteria
- All 5 tests pass
- `npx tsc --noEmit` exits 0

### Test Command
```bash
npx tsc --noEmit && npm test tests/unit/runner.test.ts
```

### Notes
For MVP, the runner is purely deterministic TypeScript simulation — no LLM API calls. The quality_score from `evaluate` step should be computed as: `matched_outputs / total_expected_outputs` where matching is done by checking if the candidate output contains the expected value as a substring.

---

## Task 07 — Build Evaluation/Scoring Engine [DONE]

### Goal
Implement the scoring functions that turn a StepTrace into EvaluationMetrics.

### Files to Create or Modify
- `lib/evaluation/matchers.ts`
- `lib/evaluation/scorer.ts`
- `lib/evaluation/benchmarks.ts`
- `tests/unit/scorer.test.ts`

### Implementation Requirements

#### `lib/evaluation/matchers.ts`
```typescript
export function exactMatcher(output: unknown, expected: unknown): number
export function containsMatcher(output: unknown, expected: unknown): number
export function rangeMatcher(output: unknown, expected: unknown, tolerance: number): number
export function regexMatcher(output: unknown, pattern: unknown): number
export function applyMatcher(output: unknown, spec: ScenarioExpectedOutput): number
```
- `exactMatcher`: returns 1.0 if `JSON.stringify(output) === JSON.stringify(expected)`, else 0.0
- `containsMatcher`: returns 1.0 if `String(output).includes(String(expected))`, else 0.0
- `rangeMatcher`: returns 1.0 if `|output - expected| <= tolerance`, else `clamp(1 - delta/tolerance, 0, 1)`
- `regexMatcher`: returns 1.0 if `new RegExp(String(pattern)).test(String(output))`, else 0.0
- `applyMatcher`: dispatches to the correct matcher based on `spec.matcher`

#### `lib/evaluation/scorer.ts`
```typescript
export function computeMetrics(
  trace: StepTrace[],
  scenario: Scenario,
  config: ExperimentConfig
): EvaluationMetrics
```
Compute all 5 metrics per the formulas in `docs/SPEC.md` under "Evaluation Metrics Specification":
- `decision_quality_score`: extract output from last `execute` step trace; match against `scenario.expected_outputs`
- `adaptation_rate`: compare quality score of first evaluate step vs last evaluate step
- `step_efficiency`: `clamp(1 - (avg_ms_per_step / 200), 0, 1)` where 200ms is baseline
- `benchmark_coverage`: `matched_outputs / total_expected_outputs`
- `convergence_speed`: find first iteration where an evaluate step shows quality >= 0.9
- Also populate `total_iterations`, `steps_executed`, `raw_scores`

#### `lib/evaluation/benchmarks.ts`
Export 3 pre-built Scenario objects (not persisted, just test fixtures):
- `EASY_SCENARIO`: domain=generic, 2 inputs, 1 expected output (exact matcher)
- `MEDIUM_SCENARIO`: domain=reasoning, 3 inputs, 3 expected outputs (mixed matchers)
- `HARD_SCENARIO`: domain=planning, 5 inputs, 5 expected outputs (range + regex matchers)

#### `tests/unit/scorer.test.ts`
Write 8 tests:
1. `exactMatcher`: match returns 1.0
2. `exactMatcher`: mismatch returns 0.0
3. `containsMatcher`: "hello world" contains "hello" → 1.0
4. `rangeMatcher`: within tolerance → 1.0; outside → partial credit
5. `regexMatcher`: valid regex match → 1.0; no match → 0.0
6. `computeMetrics` returns object with all 5 metric keys
7. All returned metric values are in range [0, 1] (except total_iterations, steps_executed)
8. `computeMetrics` on empty trace returns zeroed metrics without throwing

### Acceptance Criteria
- All 8 tests pass
- `npx tsc --noEmit` exits 0

### Test Command
```bash
npx tsc --noEmit && npm test tests/unit/scorer.test.ts
```

---

## Task 08 — Build Strategies API Routes [DONE]

### Goal
Implement the full CRUD API for strategies including pagination and soft-delete.

### Files to Create or Modify
- `lib/utils/api-response.ts`
- `app/api/strategies/route.ts`
- `app/api/strategies/[id]/route.ts`
- `tests/integration/api-strategies.test.ts`

### Implementation Requirements

#### `lib/utils/api-response.ts`
```typescript
export function ok<T>(data: T, status = 200): NextResponse
export function okList<T>(items: T[], total: number, page: number, limit: number): NextResponse
export function notFound(message?: string): NextResponse
export function badRequest(message: string, code?: string): NextResponse
export function serverError(message?: string): NextResponse
```

#### `app/api/strategies/route.ts`
- `GET`: list strategies with query params `domain`, `archived` (default false), `page` (default 1), `limit` (default 20)
- `POST`: create strategy; validate body with `validateStrategy`; generate ID with `generateId()`; auto-set `metadata.created_at` and `metadata.updated_at`; auto-create initial StrategyVersion snapshot with `message: "Initial version"`

#### `app/api/strategies/[id]/route.ts`
- `GET`: return single strategy or 404
- `PATCH`: partial update; re-validate merged result with `validateStrategy`; auto-create StrategyVersion snapshot with diff; auto-prune versions to `STRATEGY_MAX_VERSIONS` (read from env, default 50)
- `DELETE`: soft-delete (set `is_archived: true`)

#### `tests/integration/api-strategies.test.ts`
Use Vitest + `fetch` against Next.js test server (or use the `app/api` route handlers directly as functions). Write tests:
1. `POST /api/strategies` with valid body → 201, body has `data.id`
2. `GET /api/strategies` → 200, `data` is array
3. `GET /api/strategies/:id` after create → 200, matches created strategy
4. `PATCH /api/strategies/:id` → 200, updated fields reflected
5. `DELETE /api/strategies/:id` → 200, `GET` returns `is_archived: true`
6. `POST /api/strategies` with missing `name` → 400 with `code: "VALIDATION_ERROR"`
7. `GET /api/strategies/nonexistent` → 404

### Acceptance Criteria
- All 7 integration tests pass
- `npx tsc --noEmit` exits 0

### Test Command
```bash
npx tsc --noEmit && npm test tests/integration/api-strategies.test.ts
```

### Notes
For integration tests in Next.js App Router, call the route handler functions directly (import the `GET`, `POST`, etc. functions and call them with a mock `Request`). This avoids needing a running server.

---

## Task 09 — Build Experiments + Results API Routes [DONE]

### Goal
Implement experiment and result API routes including the run trigger that executes the experiment synchronously.

### Files to Create or Modify
- `app/api/experiments/route.ts`
- `app/api/experiments/[id]/route.ts`
- `app/api/experiments/[id]/run/route.ts`
- `app/api/experiments/[id]/results/route.ts`
- `app/api/scenarios/route.ts`
- `app/api/scenarios/[id]/route.ts`
- `app/api/results/[id]/route.ts`
- `tests/integration/api-experiments.test.ts`

### Implementation Requirements

#### `app/api/experiments/route.ts`
- `GET`: list with `strategy_id`, `status`, `page`, `limit` query params
- `POST`: create experiment; validate that `strategy_id` and `scenario_id` exist; status defaults to "pending"

#### `app/api/experiments/[id]/route.ts`
- `GET`: return experiment or 404
- `DELETE`: delete experiment and cascade-delete its results

#### `app/api/experiments/[id]/run/route.ts`
- `POST`: synchronous run
  1. Set experiment status to "running", set `started_at`
  2. Fetch strategy and scenario from storage
  3. Instantiate `ExperimentRunner` and call `.run()`
  4. Call `computeMetrics(trace, scenario, config)` → EvaluationMetrics
  5. Determine `passed`: `metrics.benchmark_coverage >= 0.5`
  6. Create ExperimentResult via `createResult()`
  7. Update experiment status to "completed", set `completed_at`
  8. Return `{ data: { experiment, result } }`
  9. On any error: set experiment status to "failed", set `error` field, return 500

#### `app/api/experiments/[id]/results/route.ts`
- `GET`: return all results for experiment

#### Scenarios routes (simple CRUD matching strategies pattern)

#### `app/api/results/[id]/route.ts`
- `GET`: return single result

#### `tests/integration/api-experiments.test.ts`
1. `POST /api/experiments` with valid body → 201
2. `POST /api/experiments/:id/run` → 200, result has `metrics` with all 5 keys
3. `GET /api/experiments/:id/results` → 200, array with at least 1 result
4. `GET /api/results/:id` → 200, has `passed` field
5. `DELETE /api/experiments/:id` → 200; `GET` returns 404
6. `POST /api/experiments/:id/run` when experiment not found → 404

### Acceptance Criteria
- All 6 integration tests pass
- `npx tsc --noEmit` exits 0

### Test Command
```bash
npx tsc --noEmit && npm test tests/integration/api-experiments.test.ts
```

---

## Task 10 — Build Strategy Version History [DONE]

### Goal
Implement version diffing, auto-snapshots on PATCH, and version retrieval endpoints.

### Files to Create or Modify
- `lib/utils/diff.ts`
- `app/api/strategies/[id]/versions/route.ts`
- `app/api/strategies/[id]/versions/[vid]/route.ts`
- `tests/unit/diff.test.ts`

### Implementation Requirements

#### Install dependencies
`npm install diff && npm install -D @types/diff`

#### `lib/utils/diff.ts`
```typescript
export function computeDiff(oldStrategy: Strategy, newStrategy: Strategy): StrategyDiff
```
- Compare top-level keys: if a key exists in new but not old → `added`; if in old but not new → `removed`; if value changed → `changed` with `{ from, to }`
- For `loop_steps`, detect added/removed/changed step configs by step `name`
- Generate a human-readable `summary` string (e.g. "Changed: loop_steps[generate].parameters.candidates")

#### Verify auto-snapshot in `lib/storage/strategies.ts` `updateStrategy`:
- When `updateStrategy` is called, it should call `computeDiff`, then call `createStrategyVersion` with the snapshot and diff
- Then call `pruneStrategyVersions` with `STRATEGY_MAX_VERSIONS`

#### `app/api/strategies/[id]/versions/route.ts`
- `GET`: return array of versions for strategy (sorted newest first)
- `POST`: manually create a version snapshot (body: `{ message: string }`)

#### `app/api/strategies/[id]/versions/[vid]/route.ts`
- `GET`: return single version by version ID

#### `tests/unit/diff.test.ts`
Write 5 tests:
1. Identical strategies produce diff with all empty arrays/objects
2. Changing `name` appears in `changed` with correct from/to
3. Adding a step appears in `added`
4. Removing a step appears in `removed`
5. Changing a step's `timeout_ms` appears in `changed` with nested path

### Acceptance Criteria
- All 5 diff tests pass
- Two sequential PATCHes to a strategy create 2 StrategyVersion records (test via integration test)
- `npx tsc --noEmit` exits 0

### Test Command
```bash
npx tsc --noEmit && npm test tests/unit/diff.test.ts
```

---

## Task 11 — Build Export + Agent Adapter [DONE]

### Goal
Implement the strategy export system that produces TypeScript modules and JSON bundles.

### Files to Create or Modify
- `lib/agents/adapter.ts`
- `lib/agents/templates/typescript-module.ts`
- `lib/agents/templates/json-bundle.ts`
- `app/api/strategies/[id]/export/route.ts`
- `tests/unit/adapter.test.ts`

### Implementation Requirements

#### `lib/agents/templates/typescript-module.ts`
Export `renderTypescriptModule(strategy: Strategy): string` — returns a TypeScript source string matching the format in `docs/SPEC.md` under "Agent Export Format → TypeScript Module"

#### `lib/agents/templates/json-bundle.ts`
Export `renderJsonBundle(strategy: Strategy): string` — returns the strategy JSON with `$schema` field added

#### `lib/agents/adapter.ts`
```typescript
export type ExportFormat = 'typescript' | 'json';
export function strategyToAgentModule(strategy: Strategy, format: ExportFormat): string
```

#### `app/api/strategies/[id]/export/route.ts`
- `GET` with query param `format` (default: "json")
- Returns file download with appropriate headers:
  - TypeScript: `Content-Type: text/plain`, `Content-Disposition: attachment; filename=strategy-{id}.ts`
  - JSON: `Content-Type: application/json`, `Content-Disposition: attachment; filename=strategy-{id}.json`

#### `tests/unit/adapter.test.ts`
Write 5 tests:
1. TypeScript output contains `STRATEGY_ID` constant
2. TypeScript output contains `execute` function
3. TypeScript output contains the strategy version
4. JSON output contains `$schema` field
5. JSON output parses as valid JSON with correct `id` field

### Acceptance Criteria
- All 5 tests pass
- `npx tsc --noEmit` exits 0

### Test Command
```bash
npx tsc --noEmit && npm test tests/unit/adapter.test.ts
```

---

## Task 12 — UI: Strategy List Page

### Goal
Build the strategy list page with navigation shell.

### Files to Create or Modify
- `components/layout/navbar.tsx`
- `components/layout/sidebar.tsx`
- `components/layout/page-header.tsx`
- `components/ui/badge.tsx`
- `components/ui/card.tsx`
- `components/ui/button.tsx`
- `components/strategy/strategy-card.tsx`
- `app/layout.tsx` (update to include sidebar/navbar)
- `app/strategies/page.tsx`

### Implementation Requirements
1. `navbar.tsx`: top bar with "Agent Strategy Lab" logo/title
2. `sidebar.tsx`: left nav with links to Strategies, Experiments, Scenarios
3. `app/strategies/page.tsx`: Server Component that fetches `/api/strategies` and renders list
4. `strategy-card.tsx`: shows name, version badge, domain badge, archived status, link to detail
5. Empty state when no strategies exist: "No strategies yet. Create your first strategy."
6. "New Strategy" button linking to `/strategies/new`
7. `badge.tsx`: accepts `variant` prop (`default`, `outline`, `secondary`)
8. `button.tsx`: accepts `variant` (`default`, `outline`, `ghost`) and `size` (`sm`, `md`, `lg`)

### Acceptance Criteria
- `npm run build` exits 0
- Page renders strategy list from API
- Empty state is handled

### Test Command
```bash
npm run build
```

---

## Task 13 — UI: Strategy Editor

### Goal
Build the strategy creation and editing forms.

### Files to Create or Modify
- `components/ui/input.tsx`
- `components/ui/textarea.tsx`
- `components/ui/select.tsx`
- `components/strategy/strategy-editor.tsx`
- `components/strategy/loop-step-config.tsx`
- `app/strategies/new/page.tsx`
- `app/strategies/[id]/page.tsx`
- `app/strategies/[id]/edit/page.tsx`

### Implementation Requirements
1. `strategy-editor.tsx`: two-tab UI (Visual | JSON)
   - Visual tab: form fields for name, domain (select), description, tags (comma-separated input), global parameters (JSON textarea)
   - JSON tab: full JSON textarea with the current strategy JSON; validate on change
   - Save button calls PATCH (edit) or POST (new)
   - Show validation errors inline
2. `loop-step-config.tsx`: shows each of 7 steps as an expandable card with:
   - enabled toggle
   - timeout_ms number input
   - retries number input
   - parameters JSON textarea
3. `app/strategies/new/page.tsx`: renders editor with defaults
4. `app/strategies/[id]/edit/page.tsx`: fetches strategy, pre-populates editor
5. `app/strategies/[id]/page.tsx`: shows strategy detail (name, version, domain, steps summary, links to edit/versions/experiments)

### Acceptance Criteria
- `npm run build` exits 0
- Creating a strategy via UI redirects to detail page

### Test Command
```bash
npm run build
```

---

## Task 14 — UI: Experiment Launcher

### Goal
Build the experiment launcher with scenario picker and real-time status polling.

### Files to Create or Modify
- `components/ui/dialog.tsx`
- `components/experiment/experiment-launcher.tsx`
- `components/experiment/experiment-card.tsx`
- `components/experiment/experiment-status-badge.tsx`
- `app/experiments/page.tsx`
- `app/experiments/new/page.tsx`

### Implementation Requirements
1. `experiment-launcher.tsx`: Client Component with:
   - Strategy display (read from URL param or prop)
   - Scenario picker (dropdown fetching `/api/scenarios`)
   - Config fields: max_iterations (1–20), timeout_ms, seed (optional), dry_run checkbox
   - Submit: POST to `/api/experiments`, then POST to `/api/experiments/:id/run`
   - After run POST: poll `GET /api/experiments/:id` every 1000ms until status is "completed" or "failed"
   - Show loading spinner during run
   - Redirect to `/experiments/:id` on completion
2. `experiment-card.tsx`: shows strategy name, scenario name, status badge, created time
3. `experiment-status-badge.tsx`: color-coded badge (pending=grey, running=blue, completed=green, failed=red)
4. `app/experiments/page.tsx`: list of experiments
5. `app/experiments/new/page.tsx`: renders launcher

### Acceptance Criteria
- `npm run build` exits 0
- Submitting experiment triggers run and shows loading state

### Test Command
```bash
npm run build
```

---

## Task 15 — UI: Results Viewer

### Goal
Build the results dashboard with charts and step trace table.

### Files to Create or Modify
- `components/results/metrics-overview.tsx`
- `components/results/step-trace-table.tsx`
- `components/results/quality-score-chart.tsx`
- `components/results/benchmark-radar.tsx`
- `components/ui/table.tsx`
- `app/experiments/[id]/page.tsx`

### Implementation Requirements

#### Install dependencies
`npm install recharts`

1. `metrics-overview.tsx`: 5 metric tiles showing: Decision Quality, Adaptation Rate, Step Efficiency, Benchmark Coverage, Convergence Speed. Each as percentage or score. Color green if >0.7, yellow if 0.4–0.7, red if <0.4.
2. `quality-score-chart.tsx`: Recharts `LineChart` — x-axis: iteration number, y-axis: quality score (0–1). Extract quality scores from trace (evaluate steps).
3. `benchmark-radar.tsx`: Recharts `RadarChart` — all 5 normalized metrics on radar axes.
4. `step-trace-table.tsx`: table with columns: Step, Iteration, Duration (ms), Status (error or success). Sortable by duration.
5. `app/experiments/[id]/page.tsx`: fetches experiment + results; renders all 4 components above; shows "Simulation results" note; "Export Strategy" button.

### Acceptance Criteria
- `npm run build` exits 0
- All charts render (verify with `npm run dev` in browser)

### Test Command
```bash
npm run build
```

---

## Task 16 — UI: Version History + Diff Viewer + Export Dialog

### Goal
Build the version history timeline, JSON diff viewer, and strategy export dialog.

### Files to Create or Modify
- `components/versions/version-timeline.tsx`
- `components/versions/diff-viewer.tsx`
- `components/strategy/strategy-export-dialog.tsx`
- `app/strategies/[id]/versions/page.tsx`

### Implementation Requirements
1. `version-timeline.tsx`: vertical timeline list showing version number, message, date. Clicking a version shows its diff.
2. `diff-viewer.tsx`: side-by-side display of `snapshot` JSON. Highlight added lines green, removed lines red, changed lines yellow. Use the `diff` library from `StrategyDiff.summary` to annotate.
3. `strategy-export-dialog.tsx`: modal dialog with format selector (TypeScript / JSON) and download button. Calls `GET /api/strategies/:id/export?format=...` and triggers browser download.
4. `app/strategies/[id]/versions/page.tsx`: shows timeline + diff viewer for selected version.

### Acceptance Criteria
- `npm run build` exits 0
- Export dialog triggers file download

### Test Command
```bash
npm run build
```

---

## Task 17 — Integration Tests (Full API Coverage)

### Goal
Write full integration test suites for all API routes using in-memory SQLite.

### Files to Create or Modify
- `tests/integration/api-strategies.test.ts` (extend from Task 08)
- `tests/integration/api-experiments.test.ts` (extend from Task 09)
- `tests/integration/api-results.test.ts`
- `vitest.config.ts` (configure test environment)

### Implementation Requirements
1. Configure Vitest with `@vitest/coverage-v8` for coverage reports
2. Use a test database: set `DATABASE_URL="file::memory:?cache=shared"` in test environment via `vitest.config.ts`
3. Each test file should call `prisma.$executeRaw` or run migrations in `beforeAll`; clean tables in `beforeEach`

#### `tests/integration/api-results.test.ts`
1. Create strategy + scenario + experiment + run → `GET /api/results/:id` returns result with all metric keys
2. `GET /api/results/nonexistent` → 404

#### Extend `api-strategies.test.ts`
Add:
3. After two PATCHes, `GET /api/strategies/:id/versions` returns 3 versions (initial + 2 patches)
4. `GET /api/strategies/:id/export?format=json` → 200, Content-Disposition header present
5. `GET /api/strategies/:id/export?format=typescript` → 200, body contains "STRATEGY_ID"

#### Extend `api-experiments.test.ts`
Add:
3. Running experiment with easy scenario sets `passed: true` on result
4. `GET /api/scenarios` → 200, array

### Acceptance Criteria
- `npm test` passes ALL tests (unit + integration) with 0 failures
- `npx tsc --noEmit` exits 0

### Test Command
```bash
npx tsc --noEmit && npm test
```

---

## Task 18 — E2E Golden Path + Seed Data

### Goal
Implement full seed data and the golden path E2E test.

### Files to Create or Modify
- `prisma/seed.ts`
- `tests/e2e/golden-path.test.ts`

### Implementation Requirements

#### `prisma/seed.ts`
Create via storage repositories:
1. Three scenarios:
   - `EASY_SCENARIO`: domain=generic, difficulty=easy, 2 inputs, 1 exact-matcher output
   - `MEDIUM_SCENARIO`: domain=reasoning, difficulty=medium, 3 inputs, 2 outputs (exact + contains)
   - `HARD_SCENARIO`: domain=planning, difficulty=hard, 5 inputs, 3 outputs (range + regex + exact)
2. Two strategies:
   - AMDDA Baseline: all 7 steps enabled, domain=generic, version=1.0.0
   - AMDDA Fast: 5 steps (skip evaluate+adapt), domain=reasoning, version=1.0.0

Log IDs after creation. Log "Seed complete."

#### `tests/e2e/golden-path.test.ts`
One test: "golden path: create strategy → run experiment → view results → export"

Steps:
1. POST `/api/strategies` with AMDDA Baseline definition → assert 201, capture `strategyId`
2. POST `/api/scenarios` with EASY_SCENARIO → assert 201, capture `scenarioId`
3. POST `/api/experiments` with strategyId + scenarioId + config → assert 201, capture `experimentId`
4. POST `/api/experiments/:experimentId/run` → assert 200, capture `resultId`
5. GET `/api/experiments/:experimentId/results` → assert 200, result array length >= 1
6. GET `/api/results/:resultId` → assert metrics has all 5 keys, `passed` is boolean
7. GET `/api/strategies/:strategyId/export?format=json` → assert 200, response body has `id === strategyId`

### Acceptance Criteria
- `npm run db:seed` exits 0 without errors
- Golden path test passes end-to-end
- `npm test` passes everything

### Test Command
```bash
npm run db:seed && npx tsc --noEmit && npm test
```

---

## Task Completion Status

- [DONE] Task 01 — Scaffold Next.js 14 Project
- [DONE] Task 02 — Define TypeScript Types + Strategy JSON Schema
- [DONE] Task 03 — Set Up Prisma + SQLite Schema
- [DONE] Task 04 — Implement Storage Layer
- [DONE] Task 05 — Implement Strategy Validation
- [DONE] Task 06 — Build Deterministic Experiment Runner
- [DONE] Task 07 — Build Evaluation/Scoring Engine
- [DONE] Task 08 — Build Strategies API Routes
- [DONE] Task 09 — Build Experiments + Results API Routes
- [DONE] Task 10 — Build Strategy Version History
- [DONE] Task 11 — Build Export + Agent Adapter
- [DONE] Task 12 — UI: Strategy List Page
- [DONE] Task 13 — UI: Strategy Editor
- [DONE] Task 14 — UI: Experiment Launcher
- [DONE] Task 15 — UI: Results Viewer
- [DONE] Task 16 — UI: Version History + Diff Viewer + Export Dialog
- [ ] Task 17 — Integration Tests
- [ ] Task 18 — E2E Golden Path + Seed Data

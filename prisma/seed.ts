import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const strategyId = "strategy_amdda_baseline_v1";
const scenarioId = "scenario_planning_trip_v1";
const experimentId = "experiment_amdda_trip_v1";
const resultId = "result_amdda_trip_v1";
const versionId = "version_amdda_baseline_v1";

const createdAt = "2026-05-13T00:00:00.000Z";

const loopSteps = [
  {
    name: "observe",
    enabled: true,
    timeout_ms: 5000,
    retries: 1,
    parameters: { depth: "shallow", sources: ["context"] },
  },
  {
    name: "decompose",
    enabled: true,
    timeout_ms: 8000,
    retries: 2,
    parameters: { max_subtasks: 5 },
  },
  {
    name: "generate",
    enabled: true,
    timeout_ms: 10000,
    retries: 2,
    parameters: { candidates: 3, temperature: 0.7 },
  },
  {
    name: "score",
    enabled: true,
    timeout_ms: 5000,
    retries: 1,
    parameters: {
      scorer: "weighted_sum",
      weights: { feasibility: 0.4, quality: 0.6 },
    },
  },
  {
    name: "execute",
    enabled: true,
    timeout_ms: 30000,
    retries: 3,
    parameters: { mode: "sequential" },
  },
  {
    name: "evaluate",
    enabled: true,
    timeout_ms: 5000,
    retries: 1,
    parameters: { threshold: 0.75 },
  },
  {
    name: "adapt",
    enabled: true,
    timeout_ms: 5000,
    retries: 1,
    parameters: { strategy: "greedy", learning_rate: 0.1 },
  },
];

const strategyParameters = {
  max_loops: 5,
  early_stop_threshold: 0.9,
};

const strategyMetadata = {
  author: "system",
  description: "Baseline AMDDA with all 7 steps enabled",
  tags: ["amdda", "baseline", "generic"],
  created_at: createdAt,
  updated_at: createdAt,
};

const strategySnapshot = {
  id: strategyId,
  name: "AMDDA Baseline v1",
  version: "1.0.0",
  domain: "generic",
  loop_steps: loopSteps,
  parameters: strategyParameters,
  metadata: strategyMetadata,
  is_archived: false,
};

async function main(): Promise<void> {
  await prisma.experimentResult.deleteMany();
  await prisma.experiment.deleteMany();
  await prisma.strategyVersion.deleteMany();
  await prisma.scenario.deleteMany();
  await prisma.strategy.deleteMany();

  await prisma.strategy.create({
    data: {
      id: strategyId,
      name: "AMDDA Baseline v1",
      version: "1.0.0",
      domain: "generic",
      loop_steps: JSON.stringify(loopSteps),
      parameters: JSON.stringify(strategyParameters),
      metadata: JSON.stringify(strategyMetadata),
      is_archived: false,
      created_at: new Date(createdAt),
      updated_at: new Date(createdAt),
    },
  });

  await prisma.scenario.create({
    data: {
      id: scenarioId,
      name: "Plan a focused work session",
      domain: "planning",
      description: "Create a short plan that prioritizes tasks and handles time constraints.",
      inputs: JSON.stringify([
        {
          key: "goal",
          type: "string",
          value: "Complete a high-priority implementation task in one afternoon.",
        },
        {
          key: "available_hours",
          type: "number",
          value: 4,
        },
      ]),
      expected_outputs: JSON.stringify([
        {
          key: "plan",
          matcher: "contains",
          value: "prioritize",
        },
        {
          key: "timebox",
          matcher: "range",
          value: 4,
          tolerance: 1,
        },
      ]),
      difficulty: "easy",
      tags: JSON.stringify(["planning", "baseline"]),
      created_at: new Date(createdAt),
    },
  });

  await prisma.experiment.create({
    data: {
      id: experimentId,
      strategy_id: strategyId,
      scenario_id: scenarioId,
      config: JSON.stringify({
        max_iterations: 3,
        timeout_ms: 30000,
        seed: 42,
        dry_run: true,
        verbose_trace: true,
      }),
      status: "completed",
      created_at: new Date(createdAt),
      started_at: new Date(createdAt),
      completed_at: new Date("2026-05-13T00:00:03.000Z"),
    },
  });

  await prisma.experimentResult.create({
    data: {
      id: resultId,
      experiment_id: experimentId,
      metrics: JSON.stringify({
        decision_quality_score: 0.92,
        adaptation_rate: 0.08,
        step_efficiency: 0.81,
        benchmark_coverage: 1,
        convergence_speed: 0.67,
        total_iterations: 2,
        steps_executed: 14,
        raw_scores: { plan: 1, timebox: 0.84 },
      }),
      trace: JSON.stringify([
        {
          step: "observe",
          iteration: 1,
          started_at: createdAt,
          duration_ms: 120,
          input: { scenario_id: scenarioId },
          output: { observed: true },
        },
        {
          step: "evaluate",
          iteration: 2,
          started_at: "2026-05-13T00:00:02.000Z",
          duration_ms: 95,
          input: { candidate: "prioritized timeboxed plan" },
          output: { decision_quality_score: 0.92 },
        },
      ]),
      duration_ms: 3000,
      passed: true,
      created_at: new Date("2026-05-13T00:00:03.000Z"),
    },
  });

  await prisma.strategyVersion.create({
    data: {
      id: versionId,
      strategy_id: strategyId,
      version: "1.0.0",
      snapshot: JSON.stringify(strategySnapshot),
      diff: null,
      message: "Initial AMDDA baseline seed",
      created_at: new Date(createdAt),
      created_by: "system",
    },
  });

  console.log("Seed complete");
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

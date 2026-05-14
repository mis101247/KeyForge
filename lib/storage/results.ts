import type { EvaluationMetrics, ExperimentResult, StepTrace } from '@/lib/types';
import { generateId } from '@/lib/utils/cuid';
import { prisma } from './client';

type ResultRow = Awaited<ReturnType<typeof prisma.experimentResult.findFirst>>;

function parseJson<T>(value: string): T {
  return JSON.parse(value) as T;
}

function toResult(row: NonNullable<ResultRow>): ExperimentResult {
  return {
    id: row.id,
    experiment_id: row.experiment_id,
    metrics: parseJson<EvaluationMetrics>(row.metrics),
    trace: parseJson<StepTrace[]>(row.trace),
    duration_ms: row.duration_ms,
    created_at: row.created_at.toISOString(),
    passed: row.passed,
  };
}

export async function findResultById(id: string): Promise<ExperimentResult | null> {
  const row = await prisma.experimentResult.findUnique({ where: { id } });
  return row ? toResult(row) : null;
}

export async function listResultsByExperiment(experimentId: string): Promise<ExperimentResult[]> {
  const rows = await prisma.experimentResult.findMany({
    where: { experiment_id: experimentId },
    orderBy: { created_at: 'desc' },
  });
  return rows.map(toResult);
}

export async function createResult(
  data: Omit<ExperimentResult, 'id'>,
): Promise<ExperimentResult> {
  const row = await prisma.experimentResult.create({
    data: {
      id: generateId(),
      experiment_id: data.experiment_id,
      metrics: JSON.stringify(data.metrics),
      trace: JSON.stringify(data.trace),
      duration_ms: data.duration_ms,
      created_at: new Date(data.created_at),
      passed: data.passed,
    },
  });
  return toResult(row);
}

export async function deleteResultsByExperiment(experimentId: string): Promise<void> {
  await prisma.experimentResult.deleteMany({ where: { experiment_id: experimentId } });
}

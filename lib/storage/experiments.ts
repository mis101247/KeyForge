import type { Experiment, ExperimentConfig, ExperimentStatus } from '@/lib/types';
import { generateId } from '@/lib/utils/cuid';
import { prisma } from './client';

type ExperimentRow = Awaited<ReturnType<typeof prisma.experiment.findFirst>>;

function parseJson<T>(value: string): T {
  return JSON.parse(value) as T;
}

function toExperiment(row: NonNullable<ExperimentRow>): Experiment {
  return {
    id: row.id,
    strategy_id: row.strategy_id,
    scenario_id: row.scenario_id,
    config: parseJson<ExperimentConfig>(row.config),
    status: row.status as ExperimentStatus,
    created_at: row.created_at.toISOString(),
    started_at: row.started_at?.toISOString(),
    completed_at: row.completed_at?.toISOString(),
    error: row.error ?? undefined,
  };
}

export async function listExperiments(opts: {
  strategy_id?: string;
  status?: ExperimentStatus;
  page?: number;
  limit?: number;
} = {}): Promise<{ items: Experiment[]; total: number }> {
  const page = opts.page ?? 1;
  const limit = opts.limit ?? 20;
  const where = {
    ...(opts.strategy_id ? { strategy_id: opts.strategy_id } : {}),
    ...(opts.status ? { status: opts.status } : {}),
  };
  const [items, total] = await prisma.$transaction([
    prisma.experiment.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.experiment.count({ where }),
  ]);
  return { items: items.map(toExperiment), total };
}

export async function findExperimentById(id: string): Promise<Experiment | null> {
  const row = await prisma.experiment.findUnique({ where: { id } });
  return row ? toExperiment(row) : null;
}

export async function createExperiment(data: Omit<Experiment, 'id'>): Promise<Experiment> {
  const row = await prisma.experiment.create({
    data: {
      id: generateId(),
      strategy_id: data.strategy_id,
      scenario_id: data.scenario_id,
      config: JSON.stringify(data.config),
      status: data.status,
      created_at: new Date(data.created_at),
      started_at: data.started_at ? new Date(data.started_at) : undefined,
      completed_at: data.completed_at ? new Date(data.completed_at) : undefined,
      error: data.error,
    },
  });
  return toExperiment(row);
}

export async function updateExperiment(
  id: string,
  data: Partial<Experiment>,
): Promise<Experiment> {
  const row = await prisma.experiment.update({
    where: { id },
    data: {
      ...(data.strategy_id !== undefined ? { strategy_id: data.strategy_id } : {}),
      ...(data.scenario_id !== undefined ? { scenario_id: data.scenario_id } : {}),
      ...(data.config !== undefined ? { config: JSON.stringify(data.config) } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.created_at !== undefined ? { created_at: new Date(data.created_at) } : {}),
      ...(data.started_at !== undefined ? { started_at: new Date(data.started_at) } : {}),
      ...(data.completed_at !== undefined ? { completed_at: new Date(data.completed_at) } : {}),
      ...(data.error !== undefined ? { error: data.error } : {}),
    },
  });
  return toExperiment(row);
}

export async function deleteExperiment(id: string): Promise<void> {
  await prisma.$transaction([
    prisma.experimentResult.deleteMany({ where: { experiment_id: id } }),
    prisma.experiment.delete({ where: { id } }),
  ]);
}

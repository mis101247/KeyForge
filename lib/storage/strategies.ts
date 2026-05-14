import type {
  DomainTag,
  Strategy,
  StrategyDiff,
  StrategyMetadata,
  StrategyVersion,
} from '@/lib/types';
import { generateId } from '@/lib/utils/cuid';
import { nowISO } from '@/lib/utils/date';
import { computeDiff } from '@/lib/utils/diff';
import { prisma } from './client';

type StrategyRow = Awaited<ReturnType<typeof prisma.strategy.findFirst>>;
type StrategyVersionRow = Awaited<ReturnType<typeof prisma.strategyVersion.findFirst>>;

function parseJson<T>(value: string): T {
  return JSON.parse(value) as T;
}

function toStrategy(row: NonNullable<StrategyRow>): Strategy {
  return {
    id: row.id,
    name: row.name,
    version: row.version,
    domain: row.domain as DomainTag,
    loop_steps: parseJson(row.loop_steps),
    parameters: parseJson(row.parameters),
    metadata: parseJson<StrategyMetadata>(row.metadata),
    is_archived: row.is_archived,
    parent_version_id: row.parent_version_id ?? undefined,
  };
}

function toVersion(row: NonNullable<StrategyVersionRow>): StrategyVersion {
  return {
    id: row.id,
    strategy_id: row.strategy_id,
    version: row.version,
    snapshot: parseJson<Strategy>(row.snapshot),
    diff: row.diff ? parseJson<StrategyDiff>(row.diff) : null,
    message: row.message,
    created_at: row.created_at.toISOString(),
    created_by: row.created_by,
  };
}

export async function listStrategies(opts: {
  domain?: DomainTag;
  archived?: boolean;
  page?: number;
  limit?: number;
} = {}): Promise<{ items: Strategy[]; total: number }> {
  const page = opts.page ?? 1;
  const limit = opts.limit ?? 20;
  const where = {
    ...(opts.domain ? { domain: opts.domain } : {}),
    ...(opts.archived === undefined ? {} : { is_archived: opts.archived }),
  };
  const [items, total] = await prisma.$transaction([
    prisma.strategy.findMany({
      where,
      orderBy: { updated_at: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.strategy.count({ where }),
  ]);
  return { items: items.map(toStrategy), total };
}

export async function findStrategyById(id: string): Promise<Strategy | null> {
  const row = await prisma.strategy.findUnique({ where: { id } });
  return row ? toStrategy(row) : null;
}

export async function createStrategy(data: Omit<Strategy, 'id'>): Promise<Strategy> {
  const row = await prisma.strategy.create({
    data: {
      id: generateId(),
      name: data.name,
      version: data.version,
      domain: data.domain,
      loop_steps: JSON.stringify(data.loop_steps),
      parameters: JSON.stringify(data.parameters),
      metadata: JSON.stringify(data.metadata),
      is_archived: data.is_archived,
      parent_version_id: data.parent_version_id,
    },
  });
  return toStrategy(row);
}

export async function updateStrategy(id: string, data: Partial<Strategy>): Promise<Strategy> {
  const existing = await findStrategyById(id);
  if (!existing) {
    throw new Error(`Strategy not found: ${id}`);
  }
  const row = await prisma.strategy.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.version !== undefined ? { version: data.version } : {}),
      ...(data.domain !== undefined ? { domain: data.domain } : {}),
      ...(data.loop_steps !== undefined ? { loop_steps: JSON.stringify(data.loop_steps) } : {}),
      ...(data.parameters !== undefined ? { parameters: JSON.stringify(data.parameters) } : {}),
      ...(data.metadata !== undefined ? { metadata: JSON.stringify(data.metadata) } : {}),
      ...(data.is_archived !== undefined ? { is_archived: data.is_archived } : {}),
      ...(data.parent_version_id !== undefined ? { parent_version_id: data.parent_version_id } : {}),
    },
  });
  const updated = toStrategy(row);
  const diff = computeDiff(existing, updated);
  await createStrategyVersion({
    strategy_id: updated.id,
    version: updated.version,
    snapshot: updated,
    diff,
    message: 'Updated strategy',
    created_at: nowISO(),
    created_by: updated.metadata.author,
  });
  const maxVersions = Number.parseInt(process.env.STRATEGY_MAX_VERSIONS ?? '50', 10);
  await pruneStrategyVersions(updated.id, Number.isFinite(maxVersions) ? maxVersions : 50);
  return updated;
}

export async function archiveStrategy(id: string): Promise<Strategy> {
  return updateStrategy(id, { is_archived: true });
}

export async function listStrategyVersions(strategyId: string): Promise<StrategyVersion[]> {
  const rows = await prisma.strategyVersion.findMany({
    where: { strategy_id: strategyId },
    orderBy: { created_at: 'desc' },
  });
  return rows.map(toVersion);
}

export async function createStrategyVersion(
  data: Omit<StrategyVersion, 'id'>,
): Promise<StrategyVersion> {
  const row = await prisma.strategyVersion.create({
    data: {
      id: generateId(),
      strategy_id: data.strategy_id,
      version: data.version,
      snapshot: JSON.stringify(data.snapshot),
      diff: data.diff ? JSON.stringify(data.diff) : null,
      message: data.message,
      created_at: new Date(data.created_at),
      created_by: data.created_by,
    },
  });
  return toVersion(row);
}

export async function findStrategyVersionById(id: string): Promise<StrategyVersion | null> {
  const row = await prisma.strategyVersion.findUnique({ where: { id } });
  return row ? toVersion(row) : null;
}

export async function pruneStrategyVersions(
  strategyId: string,
  maxVersions: number,
): Promise<void> {
  const rows = await prisma.strategyVersion.findMany({
    where: { strategy_id: strategyId },
    orderBy: { created_at: 'desc' },
    skip: maxVersions,
    select: { id: true },
  });
  if (rows.length === 0) {
    return;
  }
  await prisma.strategyVersion.deleteMany({
    where: { id: { in: rows.map((row) => row.id) } },
  });
}

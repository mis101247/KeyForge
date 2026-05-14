import type {
  DomainTag,
  Scenario,
  ScenarioExpectedOutput,
  ScenarioInput,
} from '@/lib/types';
import { generateId } from '@/lib/utils/cuid';
import { prisma } from './client';

type ScenarioRow = Awaited<ReturnType<typeof prisma.scenario.findFirst>>;
type ScenarioDifficulty = Scenario['difficulty'];

function parseJson<T>(value: string): T {
  return JSON.parse(value) as T;
}

function toScenario(row: NonNullable<ScenarioRow>): Scenario {
  return {
    id: row.id,
    name: row.name,
    domain: row.domain as DomainTag,
    description: row.description,
    inputs: parseJson<ScenarioInput[]>(row.inputs),
    expected_outputs: parseJson<ScenarioExpectedOutput[]>(row.expected_outputs),
    difficulty: row.difficulty as ScenarioDifficulty,
    tags: parseJson<string[]>(row.tags),
    created_at: row.created_at.toISOString(),
  };
}

export async function listScenarios(opts: {
  domain?: DomainTag;
  difficulty?: string;
} = {}): Promise<Scenario[]> {
  const rows = await prisma.scenario.findMany({
    where: {
      ...(opts.domain ? { domain: opts.domain } : {}),
      ...(opts.difficulty ? { difficulty: opts.difficulty } : {}),
    },
    orderBy: { created_at: 'desc' },
  });
  return rows.map(toScenario);
}

export async function findScenarioById(id: string): Promise<Scenario | null> {
  const row = await prisma.scenario.findUnique({ where: { id } });
  return row ? toScenario(row) : null;
}

export async function createScenario(data: Omit<Scenario, 'id'>): Promise<Scenario> {
  const row = await prisma.scenario.create({
    data: {
      id: generateId(),
      name: data.name,
      domain: data.domain,
      description: data.description,
      inputs: JSON.stringify(data.inputs),
      expected_outputs: JSON.stringify(data.expected_outputs),
      difficulty: data.difficulty,
      tags: JSON.stringify(data.tags),
      created_at: new Date(data.created_at),
    },
  });
  return toScenario(row);
}

export async function updateScenario(id: string, data: Partial<Scenario>): Promise<Scenario> {
  const row = await prisma.scenario.update({
    where: { id },
    data: {
      ...(data.name !== undefined ? { name: data.name } : {}),
      ...(data.domain !== undefined ? { domain: data.domain } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.inputs !== undefined ? { inputs: JSON.stringify(data.inputs) } : {}),
      ...(data.expected_outputs !== undefined
        ? { expected_outputs: JSON.stringify(data.expected_outputs) }
        : {}),
      ...(data.difficulty !== undefined ? { difficulty: data.difficulty } : {}),
      ...(data.tags !== undefined ? { tags: JSON.stringify(data.tags) } : {}),
      ...(data.created_at !== undefined ? { created_at: new Date(data.created_at) } : {}),
    },
  });
  return toScenario(row);
}

export async function deleteScenario(id: string): Promise<void> {
  await prisma.scenario.delete({ where: { id } });
}

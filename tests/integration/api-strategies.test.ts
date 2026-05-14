import { beforeEach, describe, expect, it } from 'vitest';
import type { Strategy } from '@/lib/types';
import { DEFAULT_LOOP_STEPS, DEFAULT_STRATEGY_PARAMETERS } from '@/lib/strategies/defaults';
import { prisma } from '@/lib/storage/client';
import { DELETE, GET as GET_ONE, PATCH } from '@/app/api/strategies/[id]/route';
import { GET, POST } from '@/app/api/strategies/route';

function request(url: string, body?: unknown): Request {
  return new Request(url, {
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    headers: body ? { 'content-type': 'application/json' } : undefined,
  });
}

function strategyBody(overrides: Partial<Strategy> = {}): Strategy {
  return {
    id: 'body-id',
    name: 'Integration Strategy',
    version: '1.0.0',
    domain: 'generic',
    loop_steps: DEFAULT_LOOP_STEPS,
    parameters: DEFAULT_STRATEGY_PARAMETERS,
    metadata: {
      author: 'tester',
      description: 'Integration test strategy',
      tags: ['integration'],
      created_at: '2026-05-13T00:00:00.000Z',
      updated_at: '2026-05-13T00:00:00.000Z',
    },
    is_archived: false,
    ...overrides,
  };
}

async function json(response: Response): Promise<Record<string, unknown>> {
  return (await response.json()) as Record<string, unknown>;
}

async function create(): Promise<Strategy> {
  const response = await POST(request('http://localhost/api/strategies', strategyBody()));
  const payload = await json(response);
  return payload.data as Strategy;
}

beforeEach(async () => {
  await prisma.strategyVersion.deleteMany();
  await prisma.experimentResult.deleteMany();
  await prisma.experiment.deleteMany();
  await prisma.scenario.deleteMany();
  await prisma.strategy.deleteMany();
});

describe('strategies API', () => {
  it('creates a strategy', async () => {
    const response = await POST(request('http://localhost/api/strategies', strategyBody()));
    const payload = await json(response);
    expect(response.status).toBe(201);
    expect((payload.data as Strategy).id).toBeTruthy();
  });

  it('lists strategies', async () => {
    await create();
    const response = await GET(request('http://localhost/api/strategies'));
    const payload = await json(response);
    expect(response.status).toBe(200);
    expect(Array.isArray(payload.data)).toBe(true);
  });

  it('gets a strategy by id', async () => {
    const created = await create();
    const response = await GET_ONE(request(`http://localhost/api/strategies/${created.id}`), {
      params: { id: created.id },
    });
    const payload = await json(response);
    expect(response.status).toBe(200);
    expect((payload.data as Strategy).id).toBe(created.id);
  });

  it('patches a strategy', async () => {
    const created = await create();
    const response = await PATCH(
      request(`http://localhost/api/strategies/${created.id}`, { name: 'Updated Strategy' }),
      { params: { id: created.id } },
    );
    const payload = await json(response);
    expect(response.status).toBe(200);
    expect((payload.data as Strategy).name).toBe('Updated Strategy');
  });

  it('soft deletes a strategy', async () => {
    const created = await create();
    const response = await DELETE(request(`http://localhost/api/strategies/${created.id}`), {
      params: { id: created.id },
    });
    const payload = await json(response);
    expect(response.status).toBe(200);
    expect((payload.data as Strategy).is_archived).toBe(true);
  });

  it('rejects invalid create input', async () => {
    const { name: _name, ...invalid } = strategyBody();
    const response = await POST(request('http://localhost/api/strategies', invalid));
    const payload = await json(response);
    expect(response.status).toBe(400);
    expect(payload.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for a missing strategy', async () => {
    const response = await GET_ONE(request('http://localhost/api/strategies/nonexistent'), {
      params: { id: 'nonexistent' },
    });
    expect(response.status).toBe(404);
  });
});

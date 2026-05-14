import type { DomainTag, Scenario } from '@/lib/types';
import { createScenario, listScenarios } from '@/lib/storage/scenarios';
import { badRequest, ok, serverError } from '@/lib/utils/api-response';
import { nowISO } from '@/lib/utils/date';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const domain = url.searchParams.get('domain') as DomainTag | null;
    const difficulty = url.searchParams.get('difficulty');
    return ok(await listScenarios({ ...(domain ? { domain } : {}), ...(difficulty ? { difficulty } : {}) }));
  } catch {
    return serverError();
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    if (!isRecord(body)) {
      return badRequest('Request body must be an object');
    }
    const scenario = body as unknown as Scenario;
    if (typeof scenario.name !== 'string' || typeof scenario.domain !== 'string') {
      return badRequest('name and domain are required', 'VALIDATION_ERROR');
    }
    const { id: _id, ...createData } = { ...scenario, created_at: nowISO() };
    return ok(await createScenario(createData), 201);
  } catch {
    return serverError();
  }
}

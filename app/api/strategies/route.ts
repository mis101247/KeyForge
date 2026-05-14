import type { DomainTag, Strategy, StrategyMetadata } from '@/lib/types';
import { createStrategy, createStrategyVersion, listStrategies } from '@/lib/storage/strategies';
import { validateStrategy } from '@/lib/strategies/validator';
import { badRequest, ok, okList, serverError } from '@/lib/utils/api-response';
import { generateId } from '@/lib/utils/cuid';
import { nowISO } from '@/lib/utils/date';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parsePositiveInt(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function buildStrategyCandidate(body: unknown): Strategy | null {
  if (!isRecord(body)) {
    return null;
  }
  const now = nowISO();
  const metadata = isRecord(body.metadata) ? body.metadata : {};
  return {
    ...body,
    id: typeof body.id === 'string' ? body.id : generateId(),
    is_archived: typeof body.is_archived === 'boolean' ? body.is_archived : false,
    metadata: {
      ...metadata,
      created_at: now,
      updated_at: now,
    } as StrategyMetadata,
  } as Strategy;
}

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const page = parsePositiveInt(url.searchParams.get('page'), 1);
    const limit = parsePositiveInt(url.searchParams.get('limit'), 20);
    const archived = url.searchParams.get('archived') === 'true';
    const domain = url.searchParams.get('domain') as DomainTag | null;
    const { items, total } = await listStrategies({
      archived,
      page,
      limit,
      ...(domain ? { domain } : {}),
    });
    return okList(items, total, page, limit);
  } catch {
    return serverError();
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const candidate = buildStrategyCandidate(await request.json());
    if (!candidate) {
      return badRequest('Request body must be an object');
    }
    const validation = validateStrategy(candidate);
    if (!validation.valid) {
      return badRequest(
        validation.errors.map((error) => `${error.path}: ${error.message}`).join('; '),
        'VALIDATION_ERROR',
      );
    }
    const { id: _id, ...createData } = candidate;
    const strategy = await createStrategy(createData);
    await createStrategyVersion({
      strategy_id: strategy.id,
      version: strategy.version,
      snapshot: strategy,
      diff: null,
      message: 'Initial version',
      created_at: nowISO(),
      created_by: strategy.metadata.author,
    });
    return ok(strategy, 201);
  } catch {
    return serverError();
  }
}

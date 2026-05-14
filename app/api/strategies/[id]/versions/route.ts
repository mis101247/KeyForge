import {
  createStrategyVersion,
  findStrategyById,
  listStrategyVersions,
} from '@/lib/storage/strategies';
import { badRequest, notFound, ok, serverError } from '@/lib/utils/api-response';
import { nowISO } from '@/lib/utils/date';

interface RouteContext {
  params: { id: string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function GET(_request: Request, context: RouteContext): Promise<Response> {
  try {
    const strategy = await findStrategyById(context.params.id);
    if (!strategy) {
      return notFound('Strategy not found');
    }
    return ok(await listStrategyVersions(strategy.id));
  } catch {
    return serverError();
  }
}

export async function POST(request: Request, context: RouteContext): Promise<Response> {
  try {
    const strategy = await findStrategyById(context.params.id);
    if (!strategy) {
      return notFound('Strategy not found');
    }
    const body = await request.json();
    if (!isRecord(body) || typeof body.message !== 'string') {
      return badRequest('message is required', 'VALIDATION_ERROR');
    }
    const version = await createStrategyVersion({
      strategy_id: strategy.id,
      version: strategy.version,
      snapshot: strategy,
      diff: null,
      message: body.message,
      created_at: nowISO(),
      created_by: strategy.metadata.author,
    });
    return ok(version, 201);
  } catch {
    return serverError();
  }
}
